import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, effect, inject, input, model, output, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LuxChatComponent,
  LuxChatData,
  LuxChatEntryComponent,
  LuxChatMessageData,
  LuxChatController,
  LuxChatActionComponent
} from '@ihk-gfi/lux-components/lux-chat';
import { LuxChatAiService } from './lux-chat-ai.service';
import {
  LuxAriaLabelDirective,
  LuxButtonComponent,
  LuxProgressComponent,
  LuxSnackbarService,
  LuxTextareaAcComponent,
  LuxTooltipDirective
} from '@ihk-gfi/lux-components';
import { LuxMarkdownComponent } from '@ihk-gfi/lux-components/lux-markdown';
import { LuxSanitizeConfig } from '@ihk-gfi/lux-components/lux-html';
import {
  LuxChatAiCompactionTimelineItemDto,
  LuxChatAiContextUsageDto,
  LuxChatAiDataDto,
  LuxChatAiSourceDto,
  LuxChatAiStreamEvent,
  LuxChatAiTimelineItemDto,
  LuxChatAiTurnDto,
  LuxChatAiTurnStepDto,
  LuxChatAiUserInputDto
} from './lux-chat-ai-data.dto';
import { Subscription, switchMap, timer } from 'rxjs';
import { TranslocoPipe } from '@jsverse/transloco';
import { LuxChatAiStepViewerComponent } from './lux-chat-ai-step-viewer/lux-chat-ai-step-viewer.component';

type InternalMessage = Record<string, unknown> & {
  type: string;
  step_id?: string;
  step_index?: number;
  content?: string;
  summary?: string;
  _visible_content?: string;
  _visible_name?: string;
  _startTime?: number;
  _timeTook?: number;
  id?: string;
  name?: string;
  args?: unknown;
  result?: unknown;
};

interface PendingInput {
  content: string;
  clientMessageId: string;
}

interface StreamEventPayload {
  input?: LuxChatAiUserInputDto;
  turn?: LuxChatAiTurnDto;
  turn_id?: string | null;
  timeline_seq?: number;
  step_id?: string;
  step_index?: number;
  delta?: string;
  context_tokens?: number | null;
  max_context_tokens?: number | null;
  utilization?: number | null;
  model?: string | null;
  measured_at?: string | null;
  message?: string;
  code?: string;
  tool_call_id?: string;
  tool_name?: string;
  args?: unknown;
  status?: 'ok' | 'error';
  origin?: 'tool' | 'user';
  duration_ms?: number | null;
  source_ids?: string[];
  sources?: LuxChatAiSourceDto[];
  error?: { code: string; message: string } | null;
  compaction_id?: string;
  covered_messages?: number;
  summary?: string;
}

@Component({
  selector: 'lux-chat-ai',
  providers: [{ provide: LuxChatController, useExisting: LuxChatAiComponent }],
  imports: [
    CommonModule,
    LuxButtonComponent,
    LuxProgressComponent,
    LuxChatComponent,
    LuxChatEntryComponent,
    LuxChatActionComponent,
    LuxTextareaAcComponent,
    LuxMarkdownComponent,
    LuxChatAiStepViewerComponent,
    LuxAriaLabelDirective,
    TranslocoPipe,
    LuxTooltipDirective
  ],
  templateUrl: './lux-chat-ai.component.html'
})
export class LuxChatAiComponent extends LuxChatController {
  public sanitizeConfig: LuxSanitizeConfig = {
    forbiddenTags: ['code', 'pre'],
    addAllowedAttrs: ['target']
  };

  private luxChatAiService = inject(LuxChatAiService);
  private luxSnackbarService = inject(LuxSnackbarService);
  private changeDetection = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);
  private activeStream?: Subscription;
  private recoveryPoll?: Subscription;
  private pendingInput?: PendingInput;
  private pendingUserMessage?: LuxChatMessageData;

  public luxChat = viewChild<LuxChatComponent>('luxChat');

  get _chatFullscreen(): boolean {
    return this.luxChat()?._chatFullscreen ?? false;
  }

  set _chatFullscreen(value: boolean) {
    const chat = this.luxChat();
    if (chat) chat._chatFullscreen = value;
  }

  public luxBaseUrl = input<string>();
  public luxUserName = input<string>('Benutzer');
  public luxAssistantName = input<string>('Chat-AI');
  public luxStandardWelcomeMessage = input('Hallo, wie kann ich Ihnen weiterhelfen?');

  public luxChatId = model<string>();
  public luxChatData!: LuxChatData;
  public timelineItems: LuxChatAiTimelineItemDto[] = [];
  public timelineHasMore = false;
  public timelineNextCursor: string | null = null;
  public contextUsage?: LuxChatAiContextUsageDto;
  public isTurnRunning = false;
  public isCompacting = false;

  public luxAutoFocus = input<boolean>(false);
  public chatPopupMode = model<boolean>();

  public chatClose = output<void>();
  public chatFullscreen = output<boolean>();
  public luxChatTitleClicked = output<void>();
  public luxChatReferenceRegex = input<RegExp>(/\[[A-Z]{2,3}-[A-Za-z0-9]{6,12}(?:[ ]?\([0-9]+\))?\]/g);
  public luxChatShowMetadata = input<boolean>(false);

  constructor() {
    super();

    effect(() => {
      this.loadChat(this.luxChatId());
    });

    effect(() => {
      const luxChat = this.luxChat();
      if (!luxChat) {
        return;
      }

      luxChat.chatClose.subscribe(() => this.chatClose.emit());
      luxChat.chatFullscreen.subscribe((value: boolean) => this.chatFullscreen.emit(value));
    });
  }

  public onCloseChatClicked(): void {
    this.chatClose.emit();
  }

  public onFullscreenChatClicked(): void {
    this._chatFullscreen = !this._chatFullscreen;
    this.chatFullscreen.emit(this._chatFullscreen);
  }

  public get chatInput(): string | undefined {
    return this.luxChat()?.chatInput;
  }

  public set chatInput(input: string | undefined) {
    const comp = this.luxChat();
    if (comp && input !== undefined) {
      comp.chatInput = input;
    }
  }

  public onChatEntered(event: Event): void {
    this.luxChat()?.onChatEntered(event);
  }

  public onChatEnterButtonPressed(): void {
    this.luxChat()?.onChatEnterButtonPressed();
  }

  public onChatTitleClicked(): void {
    this.luxChatTitleClicked.emit();
  }

  public onMessageEntered(input: string): void {
    event?.stopPropagation();
    if (input.trim().length === 0 || this.isTurnRunning || this.pendingInput) {
      return;
    }

    if (!this.luxChatData.metadata.chat_id) {
      this.createNewChat(input);
      return;
    }

    this.pendingInput = { content: input, clientMessageId: this.createClientMessageId() };
    this.pendingUserMessage = undefined;
    this.postPendingMessage();
  }

  public retryLastMessage(): void {
    if (this.pendingInput && !this.isTurnRunning && this.luxChatData.metadata.chat_id) {
      this.postPendingMessage();
    }
  }

  public cancelCurrentTurn(): void {
    if (!this.activeStream) {
      return;
    }
    this.activeStream.unsubscribe();
    this.activeStream = undefined;
    this.isTurnRunning = false;
    this.reloadTimelineAfterInterruption();
  }

  public loadOlderTimeline(): void {
    const chatId = this.luxChatData?.metadata.chat_id;
    const cursor = this.timelineNextCursor;
    if (!chatId || !cursor || !this.timelineHasMore) {
      return;
    }

    this.luxChatAiService.getChatById(this.luxBaseUrl(), chatId, 50, cursor).subscribe({
      next: (page) => {
        this.timelineItems = [...page.items, ...this.timelineItems];
        this.timelineHasMore = page.has_more;
        this.timelineNextCursor = page.next_cursor;
        this.refreshChatFromTimeline(page);
      },
      error: (error: unknown) => {
        if (this.getErrorCode(error) === 'INVALID_CURSOR') {
          this.loadChat(chatId);
          return;
        }
        console.error('Fehler beim Laden älterer Timeline-Einträge:', error);
        this.luxSnackbarService.openText('Ältere Chat-Einträge konnten nicht geladen werden.', 5000);
      }
    });
  }

  public refreshContextUsage(): void {
    const chatId = this.luxChatData?.metadata.chat_id;
    if (!chatId) {
      return;
    }
    this.luxChatAiService.getChatContext(this.luxBaseUrl(), chatId).subscribe({
      next: (usage) => {
        this.contextUsage = usage;
        this.changeDetection.markForCheck();
      },
      error: (error: unknown) => {
        console.error('Fehler beim Laden der Kontextauslastung:', error);
        this.luxSnackbarService.openText('Die Kontextauslastung konnte nicht geladen werden.', 5000);
      }
    });
  }

  public compactCurrentChat(): void {
    const chatId = this.luxChatData?.metadata.chat_id;
    if (!chatId || this.isTurnRunning || this.isCompacting) {
      return;
    }
    this.isCompacting = true;
    this.luxChatAiService.compactChat(this.luxBaseUrl(), chatId).subscribe({
      next: (result) => {
        if (result.performed && result.marker) {
          this.timelineItems = [...this.timelineItems, result.marker];
          this.refreshChatFromTimeline({
            chat_id: chatId,
            title: this.luxChatData.title,
            created_at: this.luxChatData.createdAt.toISOString(),
            updated_at: new Date().toISOString(),
            items: this.timelineItems,
            has_more: this.timelineHasMore,
            next_cursor: this.timelineNextCursor
          });
        }
        this.refreshContextUsage();
      },
      error: (error: unknown) => {
        this.isCompacting = false;
        console.error('Fehler beim manuellen Zusammenfassen des Chatverlaufs:', error);
        if (this.getErrorCode(error) === 'TURN_ACTIVE') {
          this.isTurnRunning = true;
          this.luxSnackbarService.openText('Der Verlauf kann nicht zusammengefasst werden, während eine Antwort erstellt wird.', 5000);
          return;
        }
        this.luxSnackbarService.openText('Der Chatverlauf konnte nicht zusammengefasst werden.', 5000);
      },
      complete: () => {
        this.isCompacting = false;
      }
    });
  }

  public onChatContentReferenceClicked(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A' && target.classList.contains('lux-chat-ai-content-link')) {
      event.preventDefault();
      const sourceLink = target.getAttribute('data-source-link');
      if (sourceLink) {
        window.open(sourceLink, '_blank', 'noopener');
      }
    }
  }

  private createNewChat(chatInput: string): void {
    this.luxChatAiService.createNewChat(this.luxBaseUrl()).subscribe({
      next: (response) => {
        this.pendingInput = { content: chatInput, clientMessageId: this.createClientMessageId() };
        this.loadChat(response.chat_id, () => {
          this.postPendingMessage(() => this.luxChatId.set(response.chat_id));
        });
      },
      error: (error: unknown) => {
        console.error('Fehler beim Erstellen eines neuen Chats:', error);
        this.luxSnackbarService.openText('Fehler beim Erstellen eines neuen Chats. (Eventuell keine Verbindung zum Server möglich)', 5000);
      }
    });
  }

  private postPendingMessage(onComplete?: () => void): void {
    const chatId = this.luxChatData.metadata.chat_id as string | undefined;
    const pending = this.pendingInput;
    if (!chatId || !pending || this.isTurnRunning) {
      return;
    }

    if (!this.pendingUserMessage || !this.luxChatData.messages.includes(this.pendingUserMessage)) {
      this.pendingUserMessage = new LuxChatMessageData(this.luxUserName(), pending.content, new Date());
      this.luxChatData.addMessage(this.pendingUserMessage);
    }
    this.pendingUserMessage.metadata['_retryAvailable'] = false;
    this.isTurnRunning = true;
    let replyEntry: LuxChatMessageData | undefined;
    let accepted = false;

    this.activeStream = this.luxChatAiService
      .postChatMessageStream(this.luxBaseUrl(), pending.content, chatId, pending.clientMessageId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (streamEvent) => {
          const payload = this.eventPayload(streamEvent);

          switch (streamEvent.type) {
            case 'turn_started':
              accepted = true;
              replyEntry = this.createAssistantEntry(payload.input?.created_at);
              replyEntry.metadata.turn_id = payload.turn_id;
              replyEntry.metadata.timeline_seq = payload.timeline_seq;
              this.luxChatData.addMessage(replyEntry);
              break;
            case 'content_delta':
              if (!replyEntry) break;
              this.appendDelta(replyEntry, payload, 'content');
              break;
            case 'reasoning_delta':
              if (!replyEntry) break;
              this.appendDelta(replyEntry, payload, 'reasoning');
              break;
            case 'tool_call':
              if (!replyEntry) break;
              this.addToolCall(replyEntry, payload);
              break;
            case 'tool_result':
              if (!replyEntry) break;
              this.addToolResult(replyEntry, payload);
              break;
            case 'compaction_started':
              this.isCompacting = true;
              break;
            case 'compaction':
              if (replyEntry) {
                this.insertStep(replyEntry, this.stepFromPayload(payload, 'compaction'));
              }
              this.isCompacting = false;
              break;
            case 'compaction_failed':
              this.isCompacting = false;
              break;
            case 'context_usage':
              this.contextUsage = {
                ...(this.contextUsage ?? {
                  source: 'measured',
                  stale: false,
                  compaction: { threshold: null, count: 0, last_at: null }
                }),
                context_tokens: payload.context_tokens ?? null,
                max_context_tokens: payload.max_context_tokens ?? null,
                utilization: payload.utilization ?? null,
                model: payload.model ?? null,
                measured_at: payload.measured_at ?? null,
                source: 'measured'
              };
              break;
            case 'done':
              if (replyEntry && payload.turn) {
                this.replaceAssistantEntry(replyEntry, payload.turn);
                this.timelineItems = this.replaceTimelineTurn(this.timelineItems, payload.turn);
                if (this.luxChatData.title === 'Kein Titel') {
                  this.generateChatTitle(chatId);
                }
              }
              this.isTurnRunning = false;
              this.isCompacting = false;
              this.pendingInput = undefined;
              this.pendingUserMessage = undefined;
              break;
            case 'error':
              this.isTurnRunning = false;
              this.isCompacting = false;
              if (payload.turn_id && replyEntry) {
                this.addStreamError(replyEntry, payload.message ?? 'Die Antwort konnte nicht erstellt werden.');
              } else {
                this.removeAssistantEntry(replyEntry);
                replyEntry = undefined;
              }
              this.pendingInput = { ...pending };
              if (this.pendingUserMessage) {
                this.pendingUserMessage.metadata['_retryAvailable'] = true;
              }
              if (payload.code === 'TURN_ACTIVE') {
                this.isTurnRunning = true;
                this.startRecoveryPolling(chatId);
              }
              this.luxSnackbarService.openText(payload.message ?? 'Die Nachricht konnte nicht gesendet werden.', 5000);
              break;
            default:
              break;
          }

          this.scrollAndDetectChanges();
        },
        error: (error: unknown) => {
          this.activeStream = undefined;
          this.isTurnRunning = false;
          this.isCompacting = false;
          this.pendingInput = { ...pending };
          if (this.pendingUserMessage) {
            this.pendingUserMessage.metadata['_retryAvailable'] = true;
          }
          console.error('Fehler im Chat-Stream:', error);
          this.luxSnackbarService.openText('Fehler beim Senden der Nachricht. Bitte versuchen Sie es erneut.', 5000);
          if (accepted) {
            this.reloadTimelineAfterInterruption();
          }
          onComplete?.();
        },
        complete: () => {
          this.activeStream = undefined;
          this.isTurnRunning = false;
          this.isCompacting = false;
          if (!accepted) {
            this.removeAssistantEntry(replyEntry);
            if (this.pendingInput && this.pendingUserMessage) {
              this.pendingUserMessage.metadata['_retryAvailable'] = true;
              this.luxSnackbarService.openText('Die Verbindung wurde vor der Annahme der Nachricht beendet.', 5000);
            }
          } else if (this.pendingInput && this.pendingUserMessage) {
            this.pendingUserMessage.metadata['_retryAvailable'] = true;
            this.luxSnackbarService.openText('Der Antwort-Stream wurde unerwartet beendet.', 5000);
            this.reloadTimelineAfterInterruption();
          }
          this.scrollAndDetectChanges();
          onComplete?.();
        }
      });
  }

  private loadChat(chatId?: string, callback?: () => void): void {
    this.recoveryPoll?.unsubscribe();
    this.recoveryPoll = undefined;

    if (!chatId) {
      this.timelineItems = [];
      this.timelineHasMore = false;
      this.timelineNextCursor = null;
      this.contextUsage = undefined;
      this.isTurnRunning = false;
      this.pendingUserMessage = undefined;
      this.loadEmptyChat();
      callback?.();
      return;
    }

    this.luxChatAiService.getChatById(this.luxBaseUrl(), chatId).subscribe({
      next: (response) => {
        this.timelineItems = response.items;
        this.timelineHasMore = response.has_more;
        this.timelineNextCursor = response.next_cursor;
        this.isTurnRunning = response.items.some((item) => item.item_type === 'turn' && item.status === 'running');
        this.refreshChatFromTimeline(response);
        this.refreshContextUsage();
        if (this.isTurnRunning) {
          this.startRecoveryPolling(chatId);
        }
      },
      error: (error: unknown) => {
        this.loadEmptyChat();
        console.error('Fehler beim Laden eines Chats:', error);
        this.luxSnackbarService.openText(`Chat mit der ID [${chatId}] konnte nicht geladen werden.`, 5000);
        callback?.();
      },
      complete: () => callback?.()
    });
  }

  private refreshChatFromTimeline(page: LuxChatAiDataDto): void {
    const createdAt = new Date(page.created_at);
    const chatData = new LuxChatData(page.title ?? 'Kein Titel', createdAt);
    chatData.metadata.chat_id = page.chat_id;
    chatData.addMessage(new LuxChatMessageData(this.luxAssistantName(), this.luxStandardWelcomeMessage(), createdAt));

    for (const item of this.timelineItems) {
      if (item.item_type === 'turn') {
        this.appendTurnMessages(chatData, item);
      } else if (item.item_type === 'compaction') {
        chatData.addMessage(this.createCompactionMessage(item));
      }
    }

    if (this.pendingInput) {
      const pendingMessage = this.pendingUserMessage ?? new LuxChatMessageData(this.luxUserName(), this.pendingInput.content, new Date());
      pendingMessage.metadata['_retryAvailable'] = !this.isTurnRunning;
      chatData.addMessage(pendingMessage);
      this.pendingUserMessage = pendingMessage;
    } else {
      this.pendingUserMessage = undefined;
    }

    this.luxChatData = chatData;
    this.changeDetection.markForCheck();
  }

  private appendTurnMessages(chatData: LuxChatData, turn: LuxChatAiTurnDto): void {
    const inputTime = new Date(turn.input.created_at);
    const userMessage = new LuxChatMessageData(this.luxUserName(), turn.input.content, inputTime);
    userMessage.metadata.message_id = turn.input.message_id;
    userMessage.metadata.turn_id = turn.turn_id;
    chatData.addMessage(userMessage);

    const assistant = this.createAssistantEntry(turn.updated_at);
    assistant.metadata.turn_id = turn.turn_id;
    this.replaceAssistantEntry(assistant, turn);
    chatData.addMessage(assistant);
  }

  private createAssistantEntry(createdAt?: string): LuxChatMessageData {
    const reply = new LuxChatMessageData(this.luxAssistantName(), '', createdAt ? new Date(createdAt) : new Date());
    reply.metadata.sources = [];
    reply.metadata.internal_messages = [];
    return reply;
  }

  private replaceAssistantEntry(entry: LuxChatMessageData, turn: LuxChatAiTurnDto): void {
    console.log('REPLACING THE ASSISTANT ENTRY: ', entry, 'WITH: ', turn);
    const previousMessages = entry.metadata.internal_messages as InternalMessage[];
    const previousByStepId = new Map(previousMessages.filter((message) => message.step_id).map((message) => [message.step_id, message]));

    entry.content = '';
    entry.time = new Date(turn.updated_at);
    entry.metadata.turn_id = turn.turn_id;
    entry.metadata.sources = turn.sources ?? [];
    entry.metadata.internal_messages = [];

    const steps = [...turn.steps].sort((a, b) => a.step_index - b.step_index);
    for (const step of steps) {
      this.insertStep(entry, step);
    }

    //Reconcile metadata generated when receiving the steps
    const rebuiltMessages = entry.metadata.internal_messages as InternalMessage[];
    for (const message of rebuiltMessages) {
      if (!message.step_id) continue;

      const previous = previousByStepId.get(message.step_id);
      if (previous) {
        message._startTime = previous._startTime;
        message._timeTook = previous._timeTook;
      }
    }
  }

  private insertStep(entry: LuxChatMessageData, step: LuxChatAiTurnStepDto): void {
    const messages = entry.metadata.internal_messages as InternalMessage[];
    if (step.step_type === 'text') {
      entry.content += step.text;
      messages.push({
        type: 'content',
        step_id: step.step_id,
        step_index: step.step_index,
        content: step.text,
        _visible_content: this.getChatContentWithLinks(entry, step.text)
      });
    } else if (step.step_type === 'reasoning') {
      // console.log('reasoning step: ', step);
      messages.push({
        type: 'reasoning',
        step_id: step.step_id,
        step_index: step.step_index,
        summary: step.summary
      });
    } else if (step.step_type === 'tool_call') {
      messages.push({
        type: 'tool_call',
        step_id: step.step_id,
        step_index: step.step_index,
        id: step.tool_call_id,
        name: step.tool_name,
        args: step.args,
        _visible_name: `Rufe ${this.getVisibleToolName(step.tool_name)} auf... `
      });
    } else if (step.step_type === 'tool_result') {
      const call = messages.find((message) => message.id === step.tool_call_id);
      if (call) {
        call.type = 'tool_result';
        call.result = this.sourcesForIds(entry, step.source_ids);
        call._visible_name =
          step.status === 'ok'
            ? `Daten von ${this.getVisibleToolName(String(call.name ?? 'Tool'))} geholt.`
            : `Fehler bei ${this.getVisibleToolName(String(call.name ?? 'Tool'))}.`;
        if (step.error) {
          call['error'] = step.error;
        }
      } else {
        messages.push({
          type: 'tool_result',
          step_id: step.step_id,
          step_index: step.step_index,
          id: step.tool_call_id,
          result: this.sourcesForIds(entry, step.source_ids),
          error: step.error
        });
      }
    } else if (step.step_type === 'compaction') {
      messages.push({
        type: 'compaction',
        step_id: step.step_id,
        step_index: step.step_index,
        summary: step.summary,
        covered_messages: step.covered_messages,
        _visible_name: 'Verlauf zusammengefasst'
      });
    }
  }

  private appendDelta(entry: LuxChatMessageData, payload: StreamEventPayload, type: 'content' | 'reasoning'): void {
    // if (type === 'reasoning') {
    //   console.log('REASONING: ', payload.delta);
    // } else if (type === 'content') {
    //   console.log('CONTENT');
    // } else {
    //   console.log('ERROR!!!!!!!!!!!!!!!');
    // }

    const messages = entry.metadata.internal_messages as InternalMessage[];
    const stepId = String(payload.step_id ?? '');
    let message = messages.find((candidate) => candidate.step_id === stepId);
    if (!message) {
      message = {
        type,
        step_id: stepId,
        step_index: Number(payload.step_index),
        content: type === 'content' ? '' : undefined,
        summary: type === 'reasoning' ? '' : undefined
      };
      messages.push(message);
      messages.sort((a, b) => (a.step_index ?? 0) - (b.step_index ?? 0));
    }

    if (!message._startTime) {
      message._startTime = Date.now();
      message._timeTook = 0;
    } else {
      message._timeTook = Date.now() - message._startTime;
    }

    const delta = String(payload.delta ?? '');
    if (type === 'content') {
      message.content = `${message.content ?? ''}${delta}`;
      const text = message.content;
      entry.content = messages
        .filter((item) => item.type === 'content')
        .map((item) => item.content ?? '')
        .join('');
      message._visible_content = this.getChatContentWithLinks(entry, text);
    } else {
      message.summary = `${message.summary ?? ''}${delta}`;
    }
  }

  private addToolCall(entry: LuxChatMessageData, payload: StreamEventPayload): void {
    this.insertStep(entry, this.stepFromPayload(payload, 'tool_call'));
  }

  private addToolResult(entry: LuxChatMessageData, payload: StreamEventPayload): void {
    const sources = payload.sources ?? [];
    const currentSources = entry.metadata.sources as LuxChatAiSourceDto[];
    for (const source of sources) {
      if (!currentSources.some((candidate) => candidate.source_id === source.source_id)) {
        currentSources.push(source);
      }
    }
    this.insertStep(entry, this.stepFromPayload(payload, 'tool_result'));
    const result = (entry.metadata.internal_messages as InternalMessage[]).find((message) => message.id === payload.tool_call_id);
    if (result) {
      result.result = sources;
    }
  }

  private stepFromPayload(payload: StreamEventPayload, type: 'tool_call' | 'tool_result' | 'compaction'): LuxChatAiTurnStepDto {
    const step_id = payload.step_id ?? '';
    const step_index = payload.step_index ?? 0;
    if (type === 'tool_call') {
      return {
        step_id,
        step_index,
        step_type: type,
        tool_call_id: payload.tool_call_id ?? '',
        tool_name: payload.tool_name ?? '',
        args: payload.args
      };
    }
    if (type === 'tool_result') {
      return {
        step_id,
        step_index,
        step_type: type,
        tool_call_id: payload.tool_call_id ?? '',
        status: payload.status ?? 'ok',
        origin: payload.origin ?? 'tool',
        duration_ms: payload.duration_ms,
        source_ids: payload.source_ids ?? [],
        error: payload.error
      };
    }
    return {
      step_id,
      step_index,
      step_type: type,
      compaction_id: payload.compaction_id ?? '',
      covered_messages: payload.covered_messages ?? 0,
      summary: payload.summary ?? ''
    };
  }

  private sourcesForIds(entry: LuxChatMessageData, ids: string[]): LuxChatAiSourceDto[] {
    const sources = entry.metadata.sources as LuxChatAiSourceDto[];
    return sources.filter((source) => ids.includes(source.source_id));
  }

  private createCompactionMessage(item: LuxChatAiCompactionTimelineItemDto): LuxChatMessageData {
    const message = new LuxChatMessageData(this.luxAssistantName(), '', new Date(item.created_at));
    message.metadata.internal_messages = [
      {
        type: 'compaction',
        summary: item.summary,
        covered_messages: item.covered_messages,
        _visible_name: 'Verlauf zusammengefasst'
      }
    ];
    return message;
  }

  private removeAssistantEntry(entry?: LuxChatMessageData): void {
    if (!entry) {
      return;
    }
    const index = this.luxChatData.messages.indexOf(entry);
    if (index >= 0) {
      this.luxChatData.messages.splice(index, 1);
    }
  }

  private addStreamError(entry: LuxChatMessageData, message: string): void {
    (entry.metadata.internal_messages as InternalMessage[]).push({
      type: 'error',
      error_message: message,
      _visible_name: 'Fehler bei der Antwort'
    });
  }

  private generateChatTitle(chatId: string): void {
    this.luxChatAiService.generateTitleForChat(this.luxBaseUrl(), chatId).subscribe({
      next: (summary) => {
        this.luxChatData.title = summary.title ?? 'Neuer Chat';
        this.changeDetection.markForCheck();
      },
      error: (error: unknown) => {
        console.error('Fehler beim Generieren eines Titels:', error);
        this.luxSnackbarService.openText('Der Chat-Titel konnte nicht erzeugt werden.', 5000);
      }
    });
  }

  private startRecoveryPolling(chatId: string): void {
    this.recoveryPoll?.unsubscribe();
    this.recoveryPoll = timer(4000, 4000)
      .pipe(
        switchMap(() => this.luxChatAiService.getChatById(this.luxBaseUrl(), chatId)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          if (this.luxChatData.metadata.chat_id !== chatId || this.activeStream) {
            this.recoveryPoll?.unsubscribe();
            return;
          }
          this.timelineItems = response.items;
          this.timelineHasMore = response.has_more;
          this.timelineNextCursor = response.next_cursor;
          this.isTurnRunning = response.items.some((item) => item.item_type === 'turn' && item.status === 'running');
          this.refreshChatFromTimeline(response);
          if (!this.isTurnRunning) {
            this.recoveryPoll?.unsubscribe();
            this.recoveryPoll = undefined;
            this.refreshContextUsage();
          }
        },
        error: (error: unknown) => {
          console.error('Fehler beim Wiederherstellen des laufenden Chats:', error);
          this.recoveryPoll?.unsubscribe();
          this.recoveryPoll = undefined;
        }
      });
  }

  private reloadTimelineAfterInterruption(): void {
    const chatId = this.luxChatData?.metadata.chat_id;
    if (chatId) {
      this.loadChat(chatId);
    }
  }

  private replaceTimelineTurn(items: LuxChatAiTimelineItemDto[], turn: LuxChatAiTurnDto): LuxChatAiTimelineItemDto[] {
    const turnIndex = items.findIndex((item) => item.item_type === 'turn' && item.turn_id === turn.turn_id);
    if (turnIndex < 0) {
      return [...items, turn].sort((a, b) => a.timeline_seq - b.timeline_seq);
    }
    const result = [...items];
    result[turnIndex] = turn;
    return result;
  }

  private eventPayload(event: LuxChatAiStreamEvent): StreamEventPayload {
    if (event.payload && typeof event.payload === 'object' && !Array.isArray(event.payload)) {
      return event.payload as StreamEventPayload;
    }
    return {};
  }

  private getErrorCode(error: unknown): string | undefined {
    if (error && typeof error === 'object' && 'error' in error) {
      const body = (error as { error?: unknown }).error;
      if (body && typeof body === 'object' && 'code' in body) {
        return String((body as { code: unknown }).code);
      }
    }
    return undefined;
  }

  private createClientMessageId(): string {
    if (!globalThis.crypto?.randomUUID) {
      throw new Error('crypto.randomUUID is required to send chat messages safely.');
    }
    return globalThis.crypto.randomUUID();
  }

  private loadEmptyChat(): void {
    if (this.luxChatData && this.luxChatData.metadata.chat_id === undefined) return;
    this.luxChatData = new LuxChatData('Kein Titel', new Date());
    this.luxChatData.addMessage(new LuxChatMessageData(this.luxAssistantName(), this.luxStandardWelcomeMessage(), new Date()));
  }

  private getChatContentWithLinks(chatMessageData: LuxChatMessageData, content: string): string {
    const replacedString = content.replace(this.luxChatReferenceRegex(), (match: string) => {
      let link = '#';
      let linkLabel = 'Invalid Link';

      const sources = chatMessageData.metadata.sources as LuxChatAiSourceDto[] | undefined;
      const source = sources?.find((candidate) => match === candidate.reference_code);
      if (source) {
        link = source.link ?? '#';
        linkLabel = source.link_label ?? source.filename ?? `File: ${source.title ?? 'No File Name'}`;
      }

      const safeLink = link.replaceAll('"', '&quot;');
      const safeLabel = linkLabel.replaceAll('"', '&quot;');
      return `<a class="lux-chat-ai-content-link" data-source-link="${safeLink}" href="#">${safeLabel}</a>`.replaceAll(/\s+/g, ' ');
    });

    return replacedString;
  }

  private getVisibleToolName(name: string): string {
    const words = name.replaceAll('_', ' ').replace(/(\b[a-z](?!\s))/g, (character) => character.toUpperCase());
    return `[${words}]`;
  }

  private scrollAndDetectChanges(): void {
    this.luxChat()?.scrollToBottom();
    this.changeDetection.detectChanges();
  }
}
