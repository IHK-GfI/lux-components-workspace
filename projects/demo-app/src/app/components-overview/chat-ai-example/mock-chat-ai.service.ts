import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { concat, concatMap, delay, map, Observable, of, throwError, timer } from 'rxjs';
import {
  ChatSourceDto,
  ChatSummaryDto,
  ChatTimelineDto,
  LuxChatAiService,
  LuxSseDto,
  TimelineItem,
  ToolCallStepDto,
  ToolResultStepDto,
  TurnDto,
  TurnStepDto
} from '@ihk-gfi/lux-components/lux-chat-ai';

type MockScenario =
  | 'greeting'
  | 'default'
  | 'help'
  | 'reasoning'
  | 'sources'
  | 'multi-tool'
  | 'long'
  | 'tool-error'
  | 'compaction'
  | 'compaction-failed'
  | 'stream-error'
  | 'connection-lost';

type StepPlan =
  | { kind: 'reasoning'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'tool'; name: string; args: unknown; durationMs: number; sources?: ChatSourceDto[]; error?: { code: string; message: string } }
  | { kind: 'compaction'; summary: string; coveredMessages: number };

interface TimedEvent {
  delayMs: number;
  sse: LuxSseDto;
}

interface MockChat {
  summary: ChatSummaryDto;
  items: TurnDto[];
}

interface MaterializedTurn {
  steps: TurnStepDto[];
  sources: ChatSourceDto[];
  // Events between `turn_started` and `done`.
  events: TimedEvent[];
}

/**
 * Mock of the chat backend. Everything is kept in memory and no HTTP request is sent.
 *
 * The scenario of an answer is chosen by keywords in the user message:
 *
 * - "hilfe"                       -> list of all keywords
 * - "hallo", "hi", "guten ..."    -> short answer without steps
 * - "denk", "reasoning"           -> reasoning followed by the answer
 * - "quelle", "dokument", "tool"  -> tool call with sources and reference codes in the answer
 * - "mehrere", "multi"            -> several reasoning/tool steps
 * - "viel", "lang"                -> very long answer with many steps (scroll test)
 * - "toolfehler"                  -> tool result with status "error"
 * - "compaction-fehler"           -> compaction_failed event
 * - "compaction", "zusammenfass"  -> compaction of the chat history
 * - "streamfehler"                -> SSE error event in the middle of the answer
 * - "verbindung", "offline"       -> connection is lost in the middle of the answer
 *
 * All other messages receive a default answer.
 */
@Injectable({
  providedIn: 'root'
})
export class MockLuxChatAiService extends LuxChatAiService {
  private readonly mockChats = new Map<string, MockChat>();
  private readonly mockModel = 'mock-gpt-1';
  private readonly mockMaxContextTokens = 128_000;
  private mockChatCounter = 0;
  private mockEmptyTitleCounter = 0;

  constructor() {
    super();
    this.seedChats();
  }

  public override createNewChat(_url: string | undefined): Observable<ChatSummaryDto> {
    const now = new Date().toISOString();
    const summary: ChatSummaryDto = { chat_id: `mock-chat-${++this.mockChatCounter}`, title: null, created_at: now, updated_at: now };
    this.mockChats.set(summary.chat_id, { summary, items: [] });

    return of({ ...summary }).pipe(delay(300));
  }

  public override getChatById(
    _url: string | undefined,
    chatId: string,
    limit = 50,
    before?: string | null
  ): Observable<ChatTimelineDto> {
    const chat = this.mockChats.get(chatId);
    if (!chat) return this.notFound(chatId);

    const beforeSeq = before ? Number(before) : Number.POSITIVE_INFINITY;
    const candidates = chat.items.filter((item) => item.timeline_seq < beforeSeq);
    const page: TimelineItem[] = candidates.slice(-limit);
    const hasMore = candidates.length > page.length;

    return of<ChatTimelineDto>({
      chat_id: chat.summary.chat_id,
      title: chat.summary.title,
      created_at: chat.summary.created_at,
      updated_at: chat.summary.updated_at,
      items: structuredClone(page),
      has_more: hasMore,
      next_cursor: hasMore ? String(page[0].timeline_seq) : null
    }).pipe(delay(400));
  }

  public override listAllChats(_url: string | undefined, offset = 0, limit = 20): Observable<ChatSummaryDto[]> {
    const sorted = [...this.mockChats.values()]
      .map((chat) => ({ ...chat.summary }))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

    return of(sorted.slice(offset, offset + limit)).pipe(delay(300));
  }

  public override postChatMessageStream(
    _url: string | undefined,
    content: string,
    chatId: string,
    clientMessageId: string = crypto.randomUUID()
  ): Observable<LuxSseDto> {
    if (content.length < 1 || content.length > 10_000) {
      throw new RangeError('Chat message content must contain between 1 and 10,000 characters.');
    }

    const chat = this.mockChats.get(chatId);
    if (!chat) return this.notFound(chatId);

    // The same client_message_id is a retry: the already stored answer is not generated twice.
    const existing = chat.items.find((turn) => turn.input.message_id === clientMessageId);
    if (existing) {
      return this.toStream([
        {
          delayMs: 100,
          sse: this.sse('turn_started', { turn_id: existing.turn_id, timeline_seq: existing.timeline_seq, input: existing.input })
        },
        { delayMs: 100, sse: this.sse('done', { turn: structuredClone(existing) }) }
      ]);
    }

    const scenario = this.detectScenario(content);
    const turnId = crypto.randomUUID();
    const timelineSeq = (chat.items.at(-1)?.timeline_seq ?? 0) + 1;
    const input = { message_id: clientMessageId, content, created_at: new Date().toISOString() };
    const materialized = this.materialize(this.planSteps(scenario, content), turnId, scenario === 'compaction-failed');

    const events: TimedEvent[] = [
      { delayMs: 400, sse: this.sse('turn_started', { turn_id: turnId, timeline_seq: timelineSeq, input }) },
      ...this.contextUsageEvent(turnId, content.length)
    ];

    if (scenario === 'stream-error' || scenario === 'connection-lost') {
      // Aborted answers are discarded and not stored in the chat.
      const cutoff = Math.max(2, Math.ceil(materialized.events.length / 2));
      events.push(...materialized.events.slice(0, cutoff));

      if (scenario === 'stream-error') {
        events.push({
          delayMs: 500,
          sse: this.sse('error', {
            turn_id: turnId,
            code: 'LLM_UNAVAILABLE',
            message: 'Der Sprachdienst ist aktuell nicht erreichbar. Bitte versuchen Sie es später erneut.'
          })
        });
        return this.toStream(events);
      }

      return concat(this.toStream(events), throwError(() => new Error('Network connection lost')).pipe(delay(500)));
    }

    events.push(...materialized.events);

    const turn: TurnDto = {
      item_type: 'turn',
      turn_id: turnId,
      timeline_seq: timelineSeq,
      status: 'completed',
      input,
      steps: materialized.steps,
      sources: materialized.sources,
      usage: this.usage(content, materialized.steps),
      elicitation: null,
      created_at: input.created_at,
      updated_at: new Date().toISOString()
    };

    events.push(...this.contextUsageEvent(turnId, content.length + this.stepsLength(materialized.steps)));
    events.push({ delayMs: 200, sse: this.sse('done', { turn: structuredClone(turn) }) });

    chat.items.push(turn);
    chat.summary.updated_at = turn.updated_at;

    return this.toStream(events);
  }

  public override generateTitleForChat(_url: string | undefined, chatId: string): Observable<ChatSummaryDto> {
    const chat = this.mockChats.get(chatId);
    if (!chat) return this.notFound(chatId);

    const firstQuestion = chat.items[0]?.input.content.trim();
    if (firstQuestion) {
      chat.summary.title = firstQuestion.length > 40 ? `${firstQuestion.substring(0, 37)}...` : firstQuestion;
    } else {
      chat.summary.title = `Neuer Chat ${++this.mockEmptyTitleCounter}`;
    }
    chat.summary.updated_at = new Date().toISOString();

    return of({ ...chat.summary }).pipe(delay(600));
  }

  //============ Scenarios ============

  private detectScenario(content: string): MockScenario {
    const text = content.toLowerCase();

    if (/^\s*(hallo|hi|hey|guten (tag|morgen|abend)|moin)\b/.test(text)) return 'greeting';
    if (text.includes('hilfe') || text.includes('help')) return 'help';
    if (text.includes('compaction-fehler')) return 'compaction-failed';
    if (text.includes('compaction') || text.includes('zusammenfass')) return 'compaction';
    if (text.includes('streamfehler')) return 'stream-error';
    if (text.includes('verbindung') || text.includes('offline')) return 'connection-lost';
    if (text.includes('toolfehler')) return 'tool-error';
    if (text.includes('viel') || text.includes('lang')) return 'long';
    if (text.includes('mehrere') || text.includes('multi')) return 'multi-tool';
    if (text.includes('quelle') || text.includes('dokument') || text.includes('tool')) return 'sources';
    if (text.includes('denk') || text.includes('reasoning')) return 'reasoning';
    return 'default';
  }

  private planSteps(scenario: MockScenario, content: string): StepPlan[] {
    switch (scenario) {
      case 'greeting':
        return [
          {
            kind: 'text',
            text: 'Hallo! Schön, dass Sie da sind. Wie kann ich Ihnen helfen? Schreiben Sie "hilfe", um alle Beispiel-Szenarien zu sehen.'
          }
        ];

      case 'help':
        return [
          {
            kind: 'text',
            text:
              'Dieser Chat ist ein Mock. Je nach Stichwort in Ihrer Nachricht wird ein anderer Ablauf simuliert:\n\n' +
              '- "hallo": kurze Antwort ohne Zwischenschritte\n' +
              '- "denken": Reasoning und Antwort\n' +
              '- "quelle" oder "dokument": Tool-Aufruf mit Quellenverweisen\n' +
              '- "mehrere": mehrere Reasoning- und Tool-Schritte\n' +
              '- "viel": sehr lange Antwort mit vielen Schritten (Scroll-Test)\n' +
              '- "toolfehler": fehlgeschlagener Tool-Aufruf\n' +
              '- "compaction": Zusammenfassung des Chatverlaufs\n' +
              '- "compaction-fehler": fehlgeschlagene Zusammenfassung\n' +
              '- "streamfehler": Fehler-Event mitten in der Antwort\n' +
              '- "verbindung": Verbindungsabbruch mitten in der Antwort'
          }
        ];

      case 'reasoning':
        return [
          {
            kind: 'reasoning',
            text:
              'Die Frage verlangt eine abgewogene Antwort. Zuerst sammle ich die relevanten Aspekte, danach prüfe ich, welche davon für den Nutzer wichtig sind. ' +
              'Anschließend formuliere ich eine kurze und verständliche Zusammenfassung.'
          },
          {
            kind: 'text',
            text: `Ich habe über Ihre Frage ("${this.shorten(content)}") nachgedacht. Kurz gesagt: Es kommt auf den Kontext an, aber der pragmatische Weg ist, klein anzufangen und iterativ zu verbessern.`
          }
        ];

      case 'sources': {
        const sources = this.createSources();
        return [
          { kind: 'reasoning', text: 'Ich durchsuche die Wissensdatenbank nach passenden Dokumenten.' },
          { kind: 'tool', name: 'search_documents', args: { query: this.shorten(content), top_k: sources.length }, durationMs: 850, sources },
          {
            kind: 'text',
            text:
              `Ich habe ${sources.length} passende Dokumente gefunden.\n\n` +
              `Die Anmeldefrist und das Verfahren sind im Merkblatt beschrieben ${sources[0].reference_code}. ` +
              `Die Gebührenübersicht finden Sie in der Gebührenordnung ${sources[1].reference_code}. ` +
              `Ergänzende Hinweise stehen in den FAQ ${sources[2].reference_code}.`
          }
        ];
      }

      case 'multi-tool': {
        const sources = this.createSources().slice(0, 2);
        return [
          { kind: 'reasoning', text: 'Die Anfrage besteht aus mehreren Teilen. Ich bearbeite sie nacheinander.' },
          { kind: 'tool', name: 'get_current_date', args: {}, durationMs: 120 },
          { kind: 'reasoning', text: 'Das aktuelle Datum liegt vor. Jetzt suche ich nach den passenden Fristen.' },
          { kind: 'tool', name: 'search_documents', args: { query: 'Fristen', top_k: 2 }, durationMs: 700, sources },
          {
            kind: 'text',
            text: `Heute ist ${new Date().toLocaleDateString('de-DE')}. Die relevanten Fristen stehen im Merkblatt ${sources[0].reference_code} und in der Gebührenordnung ${sources[1].reference_code}.`
          }
        ];
      }

      case 'long':
        return this.planLongAnswer();

      case 'tool-error':
        return [
          { kind: 'reasoning', text: 'Ich versuche, die Daten über das externe System abzurufen.' },
          {
            kind: 'tool',
            name: 'fetch_external_data',
            args: { endpoint: '/status' },
            durationMs: 1500,
            error: { code: 'TOOL_TIMEOUT', message: 'Das externe System hat nicht rechtzeitig geantwortet.' }
          },
          {
            kind: 'text',
            text: 'Leider konnte ich die Daten nicht abrufen, weil das externe System nicht geantwortet hat. Bitte versuchen Sie es später erneut.'
          }
        ];

      case 'compaction':
        return [
          {
            kind: 'compaction',
            summary: 'Der Nutzer hat mehrere Fragen zu Fristen, Gebühren und Verfahren gestellt. Alle wurden beantwortet.',
            coveredMessages: 8
          },
          {
            kind: 'text',
            text: 'Ich habe den bisherigen Chatverlauf zusammengefasst, damit wir ohne Verlust von Kontext weiterarbeiten können. Womit möchten Sie fortfahren?'
          }
        ];

      case 'compaction-failed':
        return [
          { kind: 'text', text: 'Die Zusammenfassung des Chatverlaufs ist fehlgeschlagen, ich antworte aber trotzdem auf Ihre Nachricht.' }
        ];

      case 'stream-error':
      case 'connection-lost':
        return [
          { kind: 'reasoning', text: 'Ich beginne mit der Antwort.' },
          {
            kind: 'text',
            text: 'Diese Antwort wird mitten im Satz abgebrochen, weil ein Fehler simuliert wird, der hier nicht zu Ende geführt werden kann.'
          }
        ];

      default:
        return [
          {
            kind: 'text',
            text: `Vielen Dank für Ihre Nachricht: "${this.shorten(content)}".\n\nDas ist eine Mock-Antwort. Schreiben Sie "hilfe", um alle Szenarien zu sehen.`
          }
        ];
    }
  }

  // Long answer: many reasoning/tool steps and a long markdown text, so the content exceeds the screen.
  private planLongAnswer(): StepPlan[] {
    const sources = this.createSources();
    const plans: StepPlan[] = [];
    const topics = ['Anmeldung', 'Fristen', 'Gebühren', 'Prüfungsordnung', 'Zulassung', 'Nachteilsausgleich', 'Widerspruch', 'Zertifikate'];

    for (const [i, topic] of topics.entries()) {
      plans.push({
        kind: 'reasoning',
        text:
          `Schritt ${i + 1} von ${topics.length}: Ich analysiere das Thema "${topic}". Dazu prüfe ich zuerst, welche Dokumente relevant sein könnten, ` +
          `vergleiche die Ergebnisse mit den bisherigen Erkenntnissen und entscheide, welche Informationen in die Antwort aufgenommen werden. ` +
          `Außerdem achte ich auf widersprüchliche Angaben und aktuelle Änderungen der Regelungen.`
      });
      plans.push({
        kind: 'tool',
        name: i % 2 === 0 ? 'search_documents' : 'get_regulation',
        args: { query: topic, top_k: 3 },
        durationMs: 300 + i * 60,
        sources: i === 0 ? sources : undefined,
        error: i === 5 ? { code: 'TOOL_TIMEOUT', message: 'Zeitüberschreitung beim Abruf, Ergebnis wird aus dem Cache ergänzt.' } : undefined
      });
    }

    plans.push({ kind: 'reasoning', text: 'Alle Informationen liegen vor. Ich fasse sie jetzt strukturiert zusammen.' });

    let text = `# Gesamtübersicht\n\nHier ist die ausführliche Zusammenfassung ${sources[0].reference_code} ${sources[1].reference_code}.\n\n`;
    for (const [i, topic] of topics.entries()) {
      text += `## ${i + 1}. ${topic}\n\n`;
      text +=
        `Zum Thema ${topic} gibt es mehrere wichtige Punkte. Zunächst müssen die formalen Voraussetzungen erfüllt sein, ` +
        `danach folgt die Prüfung der eingereichten Unterlagen. Bei Rückfragen wird der Vorgang bis zur Klärung angehalten ${sources[i % 3].reference_code}.\n\n`;
      text += `- Erster Punkt zu ${topic}: Unterlagen vollständig einreichen\n- Zweiter Punkt: Fristen beachten\n- Dritter Punkt: Bestätigung abwarten\n\n`;
    }
    text += '## Fazit\n\nDiese Antwort ist absichtlich sehr lang, um das Scrollverhalten während des Streamings zu testen.';

    plans.push({ kind: 'text', text });
    return plans;
  }

  private createSources(): ChatSourceDto[] {
    const source = (id: string, code: string, title: string, filename: string, chunk: number, link: string | null): ChatSourceDto => ({
      source_id: id,
      title,
      content: `Auszug aus "${title}", Abschnitt ${chunk}.`,
      link,
      link_label: link ? title : null,
      filename,
      chunk_number: chunk,
      reference_code: `[${code}]`,
      adapter_name: 'mock-adapter',
      extra_metadata: { page: chunk }
    });

    return [
      source('src-1', 'DOC-A1B2C3D4', 'Merkblatt Anmeldung', 'merkblatt-anmeldung.pdf', 3, 'https://www.ihk.de'),
      source('src-2', 'DOC-E5F6A7B8', 'Gebührenordnung', 'gebuehrenordnung.pdf', 1, 'https://www.ihk.de/gebuehren'),
      // A source without a link is rendered with its filename.
      source('src-3', 'FAQ-C9D0E1F2', 'Häufige Fragen', 'faq.md', 12, null)
    ];
  }

  //============ Stream generation ============

  private materialize(plans: StepPlan[], turnId: string, compactionFails = false): MaterializedTurn {
    const steps: TurnStepDto[] = [];
    const events: TimedEvent[] = [];
    const sources = new Map<string, ChatSourceDto>();

    if (compactionFails) {
      events.push(
        { delayMs: 100, sse: this.sse('compaction_started', { turn_id: turnId }) },
        { delayMs: 800, sse: this.sse('compaction_failed', { turn_id: turnId, reason: 'SUMMARY_FAILED' }) }
      );
    }

    for (const plan of plans) {
      const stepIndex = steps.length;
      const stepId = crypto.randomUUID();

      switch (plan.kind) {
        case 'reasoning':
        case 'text': {
          const isText = plan.kind === 'text';
          steps.push(
            isText
              ? { step_type: 'text', step_id: stepId, step_index: stepIndex, text: plan.text }
              : { step_type: 'reasoning', step_id: stepId, step_index: stepIndex, summary: plan.text }
          );
          for (const delta of this.chunk(plan.text)) {
            events.push({
              delayMs: isText ? 30 : 40,
              sse: this.sse(isText ? 'content_delta' : 'reasoning_delta', {
                turn_id: turnId,
                step_id: stepId,
                step_index: stepIndex,
                delta
              })
            });
          }
          break;
        }

        case 'tool': {
          const toolCallId = crypto.randomUUID();
          const call = {
            step_type: 'tool_call',
            step_id: stepId,
            step_index: stepIndex,
            tool_call_id: toolCallId,
            tool_name: plan.name,
            args: plan.args
          } as ToolCallStepDto;
          const result: ToolResultStepDto = {
            step_type: 'tool_result',
            step_id: crypto.randomUUID(),
            step_index: stepIndex + 1,
            tool_call_id: toolCallId,
            status: plan.error ? 'error' : 'ok',
            origin: 'tool',
            duration_ms: plan.durationMs,
            source_ids: (plan.sources ?? []).map((s) => s.source_id),
            error: plan.error ?? null
          };
          steps.push(call, result);
          plan.sources?.forEach((s) => sources.set(s.source_id, s));

          events.push({ delayMs: 200, sse: this.sse('tool_call', { turn_id: turnId, ...call }) });
          events.push({
            delayMs: plan.durationMs,
            sse: this.sse('tool_result', { turn_id: turnId, ...result, sources: plan.sources ?? [] })
          });
          break;
        }

        case 'compaction': {
          const compaction = {
            step_type: 'compaction',
            step_id: stepId,
            step_index: stepIndex,
            compaction_id: crypto.randomUUID(),
            covered_messages: plan.coveredMessages,
            summary: plan.summary
          } as TurnStepDto;
          steps.push(compaction);
          events.push({ delayMs: 100, sse: this.sse('compaction_started', { turn_id: turnId }) });
          events.push({ delayMs: 1200, sse: this.sse('compaction', { turn_id: turnId, ...compaction }) });
          break;
        }
      }
    }

    return { steps, sources: [...sources.values()], events };
  }

  private toStream(events: TimedEvent[]): Observable<LuxSseDto> {
    return of(...events).pipe(concatMap((event) => timer(event.delayMs).pipe(map(() => event.sse))));
  }

  private sse<T>(type: LuxSseDto['type'], payload: T): LuxSseDto<T> {
    return { type, data: JSON.stringify(payload), payload };
  }

  private contextUsageEvent(turnId: string, length: number): TimedEvent[] {
    const tokens = 1200 + Math.ceil(length / 4);
    return [
      {
        delayMs: 50,
        sse: this.sse('context_usage', {
          turn_id: turnId,
          context_tokens: tokens,
          max_context_tokens: this.mockMaxContextTokens,
          utilization: tokens / this.mockMaxContextTokens,
          model: this.mockModel,
          measured_at: new Date().toISOString()
        })
      }
    ];
  }

  private chunk(text: string): string[] {
    return text.match(/\S+\s*|\s+/g) ?? [text];
  }

  private usage(input: string, steps: TurnStepDto[]): TurnDto['usage'] {
    const inputTokens = 1200 + Math.ceil(input.length / 4);
    const reasoning = steps.reduce((sum, s) => sum + (s.step_type === 'reasoning' ? Math.ceil(s.summary.length / 4) : 0), 0);
    return {
      total_input_tokens: inputTokens,
      total_output_tokens: Math.ceil(this.stepsLength(steps) / 4),
      last_input_tokens: inputTokens,
      peak_input_tokens: inputTokens,
      reasoning_tokens: reasoning,
      cached_input_tokens: 0
    };
  }

  private stepsLength(steps: TurnStepDto[]): number {
    return steps.reduce((sum, s) => sum + (s.step_type === 'text' ? s.text.length : s.step_type === 'reasoning' ? s.summary.length : 0), 0);
  }

  private shorten(text: string): string {
    const single = text.replace(/\s+/g, ' ').trim();
    return single.length > 80 ? `${single.substring(0, 77)}...` : single;
  }

  private notFound(chatId: string): Observable<never> {
    return throwError(
      () => new HttpErrorResponse({ status: 404, statusText: 'Not Found', error: { message: `Chat ${chatId} not found` } })
    ).pipe(delay(200));
  }

  //============ Seed data ============

  private seedChats(): void {
    const day = 24 * 60 * 60 * 1000;
    const seed = (id: string, title: string | null, ageMs: number, questions: { q: string; plans: StepPlan[] }[]) => {
      const created = new Date(Date.now() - ageMs);
      const items: TurnDto[] = questions.map((entry, i) => {
        const turnId = crypto.randomUUID();
        const materialized = this.materialize(entry.plans, turnId);
        const at = new Date(created.getTime() + i * 60_000).toISOString();
        return {
          item_type: 'turn',
          turn_id: turnId,
          timeline_seq: i + 1,
          status: 'completed',
          input: { message_id: crypto.randomUUID(), content: entry.q, created_at: at },
          steps: materialized.steps,
          sources: materialized.sources,
          usage: this.usage(entry.q, materialized.steps),
          elicitation: null,
          created_at: at,
          updated_at: at
        };
      });
      const updated = items.at(-1)?.updated_at ?? created.toISOString();
      this.mockChats.set(id, { summary: { chat_id: id, title, created_at: created.toISOString(), updated_at: updated }, items });
    };

    seed('mock-seed-1', 'Willkommen', day, [{ q: 'Hallo', plans: this.planSteps('greeting', 'Hallo') }]);
    seed('mock-seed-2', 'Anmeldefristen', 2 * day, [
      { q: 'Welche Quellen gibt es zur Anmeldung?', plans: this.planSteps('sources', 'Welche Quellen gibt es zur Anmeldung?') },
      { q: 'Und die Gebühren?', plans: this.planSteps('reasoning', 'Und die Gebühren?') }
    ]);
    // Chat without title.
    seed('mock-seed-3', null, 3 * day, [{ q: 'toolfehler bitte', plans: this.planSteps('tool-error', 'toolfehler bitte') }]);
  }
}
