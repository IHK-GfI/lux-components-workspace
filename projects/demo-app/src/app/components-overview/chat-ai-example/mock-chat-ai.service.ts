import { Injectable } from '@angular/core';
import {
  LuxChatAiCompactionResultDto,
  LuxChatAiContextUsageDto,
  LuxChatAiDataDto,
  LuxChatAiService,
  LuxChatAiSourceDto,
  LuxChatAiStreamEvent,
  LuxChatAiSummaryDto,
  LuxChatAiTurnDto,
  LuxChatAiUserDto
} from '@ihk-gfi/lux-components/lux-chat-ai';
import { concatMap, defer, finalize, Observable, of, tap, throwError, timer } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MockLuxChatAiService extends LuxChatAiService {
  private chatDto?: LuxChatAiDataDto;
  private readonly chatId = 'chat1';

  public override getCurrentUser(_url: string | undefined): Observable<LuxChatAiUserDto> {
    return of({
      user_id: 'user1',
      user_name: 'Demo User',
      email: 'demo@example.org',
      roles: ['user'],
      logged_in: true
    });
  }

  public override createNewChat(_url: string | undefined): Observable<LuxChatAiSummaryDto> {
    const now = new Date().toISOString();
    this.chatDto = {
      chat_id: this.chatId,
      title: null,
      created_at: now,
      updated_at: now,
      items: [],
      has_more: false,
      next_cursor: null
    };
    return of(this.toSummary(this.chatDto));
  }

  public override getChatById(_url: string | undefined, _chatId: string): Observable<LuxChatAiDataDto> {
    if (this.chatDto) {
      return of(this.chatDto);
    }
    return throwError(() => new Error('Chat not created yet!'));
  }

  public override getAllChats(_url: string | undefined): Observable<LuxChatAiSummaryDto[]> {
    return of(this.chatDto ? [this.toSummary(this.chatDto)] : []);
  }

  public override postChatMessageStream(
    _url: string | undefined,
    content: string,
    _chatId: string,
    _clientMessageId?: string
  ): Observable<LuxChatAiStreamEvent> {
    if (!this.chatDto) {
      return throwError(() => new Error('Chat not created yet!'));
    }

    const now = new Date().toISOString();
    const source: LuxChatAiSourceDto = {
      source_id: 'source1',
      title: 'Test Pdf 1',
      content: 'Test Inhalt',
      reference_code: '[TES-100001]',
      link: '#',
      link_label: 'Test-Ticket-Label'
    };
    const turn: LuxChatAiTurnDto = {
      item_type: 'turn',
      turn_id: `turn-${this.chatDto.items.length + 1}`,
      timeline_seq: this.chatDto.items.length + 1,
      status: 'completed',
      input: { message_id: `message-${this.chatDto.items.length}`, content, created_at: now },
      steps: [
        {
          step_id: 'step-call',
          step_index: 0,
          step_type: 'tool_call',
          tool_call_id: 'tool1',
          tool_name: 'test_tool',
          args: { query: content }
        },
        {
          step_id: 'step-result',
          step_index: 1,
          step_type: 'tool_result',
          tool_call_id: 'tool1',
          status: 'ok',
          origin: 'tool',
          source_ids: [source.source_id]
        },
        {
          step_id: 'step-text',
          step_index: 2,
          step_type: 'text',
          text: 'Hallo, wie kann ich Ihnen helfen? Das ist eine vorgefertigte Antwort. [TES-100001]'
        }
      ],
      sources: [source],
      usage: null,
      elicitation: null,
      created_at: now,
      updated_at: now
    };

    const events: LuxChatAiStreamEvent[] = [
      { type: 'turn_started', data: '{}', payload: { turn_id: turn.turn_id, timeline_seq: turn.timeline_seq, input: turn.input } },
      {
        type: 'tool_call',
        data: '{}',
        payload: { ...turn.steps[0], turn_id: turn.turn_id }
      },
      {
        type: 'tool_result',
        data: '{}',
        payload: { ...turn.steps[1], turn_id: turn.turn_id, sources: [source] }
      },
      {
        type: 'content_delta',
        data: '{}',
        payload: {
          turn_id: turn.turn_id,
          step_id: 'step-text',
          step_index: 2,
          delta: 'Hallo, wie kann ich Ihnen helfen? Das ist eine vorgefertigte Antwort. [TES-100001]'
        }
      },
      { type: 'done', data: '{}', payload: { turn } }
    ];

    const delays = events.map((_, index) => (index === 0 ? 0 : 250));
    const chat = this.chatDto;
    return defer(() => {
      let completed = false;
      const runningTurn: LuxChatAiTurnDto = { ...turn, status: 'running', steps: [], sources: [] };
      chat.items = [...chat.items, runningTurn];
      chat.updated_at = now;
      return of(...events).pipe(
        concatMap((streamEvent, index) => timer(delays[index]).pipe(concatMap(() => of(streamEvent)))),
        tap((streamEvent) => {
          if (streamEvent.type === 'tool_call') runningTurn.steps = [turn.steps[0]];
          if (streamEvent.type === 'tool_result') {
            runningTurn.steps = [turn.steps[0], turn.steps[1]];
            runningTurn.sources = turn.sources;
          }
          if (streamEvent.type === 'content_delta') runningTurn.steps = [...turn.steps];
          if (streamEvent.type === 'done') {
            chat.items = chat.items.map((item) => (item.item_type === 'turn' && item.turn_id === turn.turn_id ? turn : item));
            completed = true;
          }
        }),
        finalize(() => {
          if (!completed) chat.items = chat.items.filter((item) => item.item_type !== 'turn' || item.turn_id !== turn.turn_id);
        })
      );
    });
  }

  public override generateTitleForChat(_url: string | undefined, _chatId: string): Observable<LuxChatAiSummaryDto> {
    if (!this.chatDto) {
      return throwError(() => new Error('Chat not created yet!'));
    }
    this.chatDto.title = 'Generierter Test-Titel!';
    return of(this.toSummary(this.chatDto));
  }

  public override getChatContext(_url: string | undefined, _chatId: string): Observable<LuxChatAiContextUsageDto> {
    return of({
      context_tokens: null,
      max_context_tokens: null,
      utilization: null,
      model: null,
      measured_at: null,
      source: 'unknown',
      stale: false,
      compaction: { threshold: 0.7, count: 0, last_at: null }
    });
  }

  public override compactChat(_url: string | undefined, _chatId: string): Observable<LuxChatAiCompactionResultDto> {
    return of({ performed: false, reason: 'NO_SAFE_CUTOFF', covered_messages: 0, marker: null });
  }

  private toSummary(chat: LuxChatAiDataDto): LuxChatAiSummaryDto {
    return {
      chat_id: chat.chat_id,
      title: chat.title,
      created_at: chat.created_at,
      updated_at: chat.updated_at
    };
  }
}
