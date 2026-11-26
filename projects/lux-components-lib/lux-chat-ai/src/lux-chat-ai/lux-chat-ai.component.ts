import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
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
  LuxAutofocusDirective,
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
  LuxChatAiTimelineItemDto,
  LuxChatAiTurnDto
} from './lux-chat-ai-data.dto';
import { defer, map, Subscription, switchMap, timer } from 'rxjs';
import { TranslocoPipe } from '@jsverse/transloco';
import { LuxChatAiStepViewerComponent } from './lux-chat-ai-step-viewer/lux-chat-ai-step-viewer.component';
import { LuxChatAiLiveTurn, LuxChatAiParsedEvent, parseChatAiStreamEvent, updateChatAiLiveTurn } from './lux-chat-ai-stream';
import { LuxChatAiInternalMessage, projectAssistantTurn } from './lux-chat-ai-projector';
import { v4 as uuidv4 } from 'uuid';

interface PendingInput {
  content: string;
  clientMessageId: string;
  turnId?: string;
  errorMessage?: string;
}

interface StreamSession {
  chatId: string;
  version: number;
  pending: PendingInput;
  liveTurn?: LuxChatAiLiveTurn;
  replyEntry?: LuxChatMessageData;
  terminal: boolean;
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
    LuxAutofocusDirective,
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
  private pendingByChat = new Map<string, PendingInput>();
  private currentChatId?: string;
  private chatVersion = 0;
  private loadVersion = 0;
  private contextVersion = 0;
  private chatInitialized = false;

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
  public isLoading = false;
  public chatLoadFailed = false;

  public luxAutoFocus = input<boolean>(false);
  public chatPopupMode = model<boolean>();

  public chatClose = output<void>();
  public chatFullscreen = output<boolean>();
  public luxChatTitleClicked = output<void>();
  public luxChatReferenceRegex = input<RegExp>(/\[[A-Z]{2,3}-[A-Za-z0-9]{6,12}(?:[ ]?\([0-9]+\))?\]/g);
  public luxChatShowMetadata = input<boolean>(false);

  constructor() {
    super();

    this.destroyRef.onDestroy(() => {
      this.chatVersion++;
    });

    effect(() => {
      this.selectChat(this.luxChatId());
    });

    effect((onCleanup) => {
      const luxChat = this.luxChat();
      if (!luxChat) {
        return;
      }

      const closeSubscription = luxChat.chatClose.subscribe(() => this.chatClose.emit());
      const fullscreenSubscription = luxChat.chatFullscreen.subscribe((value: boolean) => this.chatFullscreen.emit(value));
      onCleanup(() => {
        closeSubscription.unsubscribe();
        fullscreenSubscription.unsubscribe();
      });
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
    if (!this.canSendMessage()) {
      event.preventDefault();
      return;
    }
    this.luxChat()?.onChatEntered(event);
  }

  public onChatEnterButtonPressed(): void {
    if (!this.canSendMessage()) return;
    this.luxChat()?.onChatEnterButtonPressed();
  }

  public onChatTitleClicked(): void {
    this.luxChatTitleClicked.emit();
  }

  public onMessageEntered(input: string): void {
    if (input.trim().length === 0 || input.length > 10_000 || !this.canSendMessage()) {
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

  public canSendMessage(): boolean {
    return (
      !this.isTurnRunning &&
      !this.isLoading &&
      !this.chatLoadFailed &&
      !this.activeStream &&
      !this.pendingInput &&
      (this.chatInput?.length ?? 0) <= 10_000
    );
  }

  public onChatContentReferenceClicked(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target.closest('a.lux-chat-ai-content-link') : null;
    if (target) {
      event.preventDefault();
      const sourceLink = target.getAttribute('data-source-link');
      if (sourceLink && /^https?:\/\//i.test(sourceLink)) {
        window.open(sourceLink, '_blank', 'noopener');
      }
    }
  }

  // ========================= TMP SEPARATOR =========================

  public retryLastMessage(): void {
    if (!this.pendingInput || this.isTurnRunning || this.isLoading || this.activeStream) return;
    const chatId = this.luxChatData.metadata.chat_id;
    if (!chatId) {
      this.createNewChat(this.pendingInput.content);
    } else if (this.chatLoadFailed) {
      this.loadChat(chatId, () => this.postPendingMessage());
    } else {
      this.postPendingMessage();
    }
  }

  // public cancelCurrentTurn(): void {
  //   if (!this.activeStream) {
  //     return;
  //   }
  //   this.activeStream.unsubscribe();
  //   this.activeStream = undefined;
  //   this.isTurnRunning = false;
  //   this.reloadTimelineAfterInterruption();
  // }

  // public loadOlderTimeline(): void {
  //   const chatId = this.luxChatData?.metadata.chat_id;
  //   const cursor = this.timelineNextCursor;
  //   if (!chatId || !cursor || !this.timelineHasMore) {
  //     return;
  //   }

  //   this.luxChatAiService.getChatById(this.luxBaseUrl(), chatId, 50, cursor).subscribe({
  //     next: (page) => {
  //       this.timelineItems = [...page.items, ...this.timelineItems];
  //       this.timelineHasMore = page.has_more;
  //       this.timelineNextCursor = page.next_cursor;
  //       this.refreshChatFromTimeline(page);
  //     },
  //     error: (error: unknown) => {
  //       if (this.getErrorCode(error) === 'INVALID_CURSOR') {
  //         this.loadChat(chatId);
  //         return;
  //       }
  //       console.error('Fehler beim Laden älterer Timeline-Einträge:', error);
  //       this.luxSnackbarService.openText('Ältere Chat-Einträge konnten nicht geladen werden.', 5000);
  //     }
  //   });
  // }

  public refreshContextUsage(): void {
    const chatId = this.luxChatData?.metadata.chat_id;
    if (!chatId) {
      return;
    }
    const version = this.chatVersion;
    const contextVersion = ++this.contextVersion;
    defer(() => this.luxChatAiService.getChatContext(this.luxBaseUrl(), chatId))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (usage) => {
          if (version !== this.chatVersion || contextVersion !== this.contextVersion) return;
          this.contextUsage = usage;
          this.changeDetection.markForCheck();
        },
        error: (error: unknown) => {
          if (version !== this.chatVersion || contextVersion !== this.contextVersion) return;
          console.error('Fehler beim Laden der Kontextauslastung:', error);
          this.luxSnackbarService.openText('Die Kontextauslastung konnte nicht geladen werden.', 5000);
        }
      });
  }

  private createNewChat(chatInput: string): void {
    const version = this.chatVersion;
    if (!this.pendingInput) this.pendingInput = { content: chatInput, clientMessageId: this.createClientMessageId() };
    if (!this.pendingUserMessage) {
      this.pendingUserMessage = new LuxChatMessageData(this.luxUserName(), chatInput, new Date());
      this.luxChatData.addMessage(this.pendingUserMessage);
    }
    this.pendingUserMessage.metadata['_retryAvailable'] = false;
    this.isLoading = true;
    defer(() => this.luxChatAiService.createNewChat(this.luxBaseUrl()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (version !== this.chatVersion) return;
          this.currentChatId = response.chat_id;
          this.luxChatId.set(response.chat_id);
          this.loadChat(response.chat_id, () => this.postPendingMessage());
        },
        error: (error: unknown) => {
          if (version !== this.chatVersion) return;
          this.isLoading = false;
          if (this.pendingUserMessage) this.pendingUserMessage.metadata['_retryAvailable'] = true;
          console.error('Fehler beim Erstellen eines neuen Chats:', error);
          this.luxSnackbarService.openText(
            'Fehler beim Erstellen eines neuen Chats. (Eventuell keine Verbindung zum Server möglich)',
            5000
          );
        }
      });
  }

  private postPendingMessage(): void {
    const chatId = this.luxChatData.metadata.chat_id as string | undefined;
    const pending = this.pendingInput;
    if (!chatId || !pending || this.isTurnRunning) {
      return;
    }
    this.luxChatData.messages = this.luxChatData.messages.filter((message) => !message.metadata['_failedPending']);

    if (!this.pendingUserMessage || !this.luxChatData.messages.includes(this.pendingUserMessage)) {
      this.pendingUserMessage = new LuxChatMessageData(this.luxUserName(), pending.content, new Date());
      this.luxChatData.addMessage(this.pendingUserMessage);
    }

    this.pendingUserMessage.metadata['_retryAvailable'] = false;
    this.isTurnRunning = true;
    pending.errorMessage = undefined;
    pending.turnId = undefined;
    const session: StreamSession = { chatId, version: this.chatVersion, pending, terminal: false };
    const subscription = new Subscription();
    this.activeStream = subscription;

    subscription.add(
      defer(() => this.luxChatAiService.postChatMessageStream(this.luxBaseUrl(), pending.content, chatId, pending.clientMessageId))
        .pipe(
          map(parseChatAiStreamEvent),
          map((event) => this.handleStreamEvent(session, event)),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe({
          error: (error: unknown) => {
            if (session.version !== this.chatVersion) return;
            this.activeStream = undefined;
            console.error('Fehler im Chat-Stream:', error);
            const apiError = this.getHttpStreamError(error);
            if (apiError && !session.liveTurn) {
              this.handleStreamError(apiError, pending, session.replyEntry, chatId);
            } else {
              this.handleStreamInterruption(
                pending,
                !!session.liveTurn,
                apiError?.message ?? 'Fehler beim Senden der Nachricht. Bitte versuchen Sie es erneut.'
              );
            }
          },
          complete: () => {
            if (session.version !== this.chatVersion) return;
            this.activeStream = undefined;
            if (!session.terminal)
              this.handleStreamInterruption(pending, !!session.liveTurn, 'Der Antwort-Stream wurde unerwartet beendet.');
            this.changeDetection.markForCheck();
          }
        })
    );
  }

  private handleStreamEvent(session: StreamSession, event?: LuxChatAiParsedEvent): void {
    if (session.version !== this.chatVersion || !event || session.terminal) return;
    const shouldScroll = this.isChatNearBottom();

    if (event.type === 'started') {
      this.startStreamTurn(session, event.turn);
    } else if (event.type === 'error') {
      if (session.liveTurn && !event.turnId) throw new Error('Ein Fehler ohne Turn-ID nach turn_started ist ungültig.');
      if (event.turnId && event.turnId !== session.liveTurn?.turn_id) throw new Error('Der Fehler gehört zu einem anderen Turn.');
      session.terminal = true;
      this.handleStreamError(event, session.pending, session.replyEntry, session.chatId);
    } else {
      this.updateStreamTurn(session, event);
    }

    this.changeDetection.markForCheck();
    if (shouldScroll) this.luxChat()?.scrollToBottom();
  }

  private startStreamTurn(session: StreamSession, turn: LuxChatAiLiveTurn): void {
    if (session.liveTurn) throw new Error('turn_started wurde mehrfach empfangen.');
    session.liveTurn = turn;
    session.pending.turnId = turn.turn_id;
    if (this.pendingUserMessage) {
      this.pendingUserMessage.metadata.message_id = turn.input.message_id;
      this.pendingUserMessage.metadata.turn_id = turn.turn_id;
      this.pendingUserMessage.time = new Date(turn.input.created_at);
    }
    session.replyEntry = this.createAssistantEntry(turn.input.created_at);
    this.luxChatData.addMessage(session.replyEntry);
  }

  private updateStreamTurn(session: StreamSession, event: Exclude<LuxChatAiParsedEvent, { type: 'started' | 'error' }>): void {
    const liveTurn = session.liveTurn;
    const replyEntry = session.replyEntry;
    if (!liveTurn || !replyEntry) throw new Error('Stream-Ereignis vor turn_started empfangen.');
    if (event.type === 'done') {
      if (event.turn.turn_id !== liveTurn.turn_id) throw new Error('Der abgeschlossene Turn stimmt nicht mit dem Stream überein.');
      session.terminal = true;
      this.replaceAssistantEntry(replyEntry, event.turn);
      this.timelineItems = this.replaceTimelineTurn(this.timelineItems, event.turn);
      this.pendingInput = undefined;
      this.pendingUserMessage = undefined;
      this.isTurnRunning = false;
      this.isCompacting = false;
      if (this.luxChatData.title === 'Kein Titel') this.generateChatTitle(session.chatId);
      return;
    }
    if (event.turnId !== liveTurn.turn_id) throw new Error('Das Stream-Ereignis gehört zu einem anderen Turn.');
    if (event.type === 'delta' || event.type === 'step') {
      session.liveTurn = updateChatAiLiveTurn(liveTurn, event);
      this.replaceAssistantEntry(replyEntry, session.liveTurn);
      if (event.type === 'delta') this.updateStepTiming(replyEntry, event.stepId);
      if (event.type === 'step' && event.step.step_type === 'compaction') this.isCompacting = false;
    } else if (event.type === 'context_usage') {
      this.updateContextUsage(event);
    } else {
      this.isCompacting = event.type === 'compaction_started';
    }
  }

  private updateStepTiming(entry: LuxChatMessageData, stepId: string): void {
    const messages = entry.metadata.internal_messages as LuxChatAiInternalMessage[];
    const message = messages.find((item) => item.step_id === stepId);
    if (!message) return;
    const now = Date.now();
    message._startTime = message._startTime ?? now;
    message._timeTook = now - message._startTime;
  }

  private getHttpStreamError(error: unknown): Extract<LuxChatAiParsedEvent, { type: 'error' }> | undefined {
    if (!(error instanceof HttpErrorResponse) || !error.error || typeof error.error !== 'object') return undefined;
    const body: unknown = error.error;
    if (!body || typeof body !== 'object') return undefined;
    if (!('code' in body) || !('message' in body) || typeof body.code !== 'string' || typeof body.message !== 'string') return undefined;
    return { type: 'error', turnId: null, code: body.code, message: body.message };
  }

  private handleStreamError(
    event: Extract<LuxChatAiParsedEvent, { type: 'error' }>,
    pending: PendingInput,
    replyEntry: LuxChatMessageData | undefined,
    chatId: string
  ): void {
    this.isTurnRunning = event.code === 'TURN_ACTIVE';
    this.isCompacting = false;
    pending.errorMessage = event.message;
    if (event.turnId && replyEntry) {
      replyEntry.metadata['_failedPending'] = true;
      this.addStreamError(replyEntry, event.message);
    } else {
      this.removeAssistantEntry(replyEntry);
    }
    if (this.pendingUserMessage) this.pendingUserMessage.metadata['_retryAvailable'] = !this.isTurnRunning;
    if (this.isTurnRunning) this.startRecoveryPolling(chatId);
    if (event.code === 'DUPLICATE_MESSAGE') this.reloadTimelineAfterInterruption();
    this.luxSnackbarService.openText(event.message, 5000);
    this.changeDetection.markForCheck();
  }

  private handleStreamInterruption(pending: PendingInput, accepted: boolean, message: string): void {
    this.isTurnRunning = false;
    this.isCompacting = false;
    pending.errorMessage = message;
    if (this.pendingUserMessage) this.pendingUserMessage.metadata['_retryAvailable'] = true;
    this.luxSnackbarService.openText(message, 5000);
    if (accepted) this.reloadTimelineAfterInterruption();
    this.changeDetection.markForCheck();
  }

  private updateContextUsage(event: Extract<LuxChatAiParsedEvent, { type: 'context_usage' }>): void {
    this.contextVersion++;
    this.contextUsage = {
      ...(this.contextUsage ?? {
        source: 'measured',
        stale: false,
        compaction: { threshold: null, count: 0, last_at: null }
      }),
      context_tokens: event.contextTokens,
      max_context_tokens: event.maxContextTokens,
      utilization: event.utilization,
      model: event.model,
      measured_at: event.measuredAt,
      source: 'measured',
      stale: false
    };
  }

  private selectChat(chatId?: string): void {
    if (this.chatInitialized && this.currentChatId === chatId) return;
    this.chatInitialized = true;
    if (this.pendingInput) this.pendingByChat.set(this.currentChatId ?? '', this.pendingInput);
    this.chatVersion++;
    this.activeStream?.unsubscribe();
    this.activeStream = undefined;
    this.recoveryPoll?.unsubscribe();
    this.recoveryPoll = undefined;
    this.currentChatId = chatId;
    this.pendingInput = this.pendingByChat.get(chatId ?? '');
    this.pendingByChat.delete(chatId ?? '');
    this.pendingUserMessage = undefined;
    this.contextUsage = undefined;
    this.isTurnRunning = false;
    this.isCompacting = false;
    this.chatLoadFailed = false;
    this.loadChat(chatId);
  }

  private loadChat(chatId?: string, callback?: () => void): void {
    this.recoveryPoll?.unsubscribe();
    this.recoveryPoll = undefined;

    const version = this.chatVersion;
    const loadVersion = ++this.loadVersion;
    if (!chatId) {
      this.isLoading = false;
      this.timelineItems = [];
      this.timelineHasMore = false;
      this.timelineNextCursor = null;
      this.contextUsage = undefined;
      this.isTurnRunning = false;
      this.pendingUserMessage = undefined;
      this.loadEmptyChat();
      if (this.pendingInput) {
        this.pendingUserMessage = new LuxChatMessageData(this.luxUserName(), this.pendingInput.content, new Date());
        this.pendingUserMessage.metadata['_retryAvailable'] = true;
        this.luxChatData.addMessage(this.pendingUserMessage);
      }
      callback?.();
      return;
    }

    this.isLoading = true;
    defer(() => this.luxChatAiService.getChatById(this.luxBaseUrl(), chatId))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (version !== this.chatVersion || loadVersion !== this.loadVersion) return;
          this.isLoading = false;
          this.chatLoadFailed = false;
          this.timelineItems = response.items;
          this.timelineHasMore = response.has_more;
          this.timelineNextCursor = response.next_cursor;
          this.isTurnRunning = response.items.some((item) => item.item_type === 'turn' && item.status === 'running');
          this.reconcilePendingInput(response.items);
          this.refreshChatFromTimeline(response);
          this.refreshContextUsage();
          if (this.isTurnRunning) {
            this.startRecoveryPolling(chatId);
          }
          callback?.();
        },
        error: (error: unknown) => {
          if (version !== this.chatVersion || loadVersion !== this.loadVersion) return;
          this.isLoading = false;
          this.chatLoadFailed = true;
          this.showFailedChatLoad(chatId);
          console.error('Fehler beim Laden eines Chats:', error);
          this.luxSnackbarService.openText(`Chat mit der ID [${chatId}] konnte nicht geladen werden.`, 5000);
          this.changeDetection.markForCheck();
        }
      });
  }

  private showFailedChatLoad(chatId: string): void {
    const chatData = new LuxChatData('Chat konnte nicht geladen werden', new Date());
    chatData.metadata.chat_id = chatId;
    if (this.pendingInput) {
      const message = new LuxChatMessageData(this.luxUserName(), this.pendingInput.content, new Date());
      message.metadata['_retryAvailable'] = true;
      chatData.addMessage(message);
      this.pendingUserMessage = message;
    }
    this.luxChatData = chatData;
  }

  private reconcilePendingInput(items: LuxChatAiTimelineItemDto[]): void {
    if (!this.pendingInput?.turnId) return;
    const turn = items.find((item) => item.item_type === 'turn' && item.turn_id === this.pendingInput?.turnId);
    if (turn?.item_type === 'turn' && turn.status === 'completed') {
      this.pendingInput = undefined;
      this.pendingUserMessage = undefined;
    }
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

    const pendingVisibleInTimeline =
      this.pendingInput?.turnId &&
      this.timelineItems.some((item) => item.item_type === 'turn' && item.turn_id === this.pendingInput?.turnId);
    if (this.pendingInput && !pendingVisibleInTimeline) {
      const pendingMessage = this.pendingUserMessage ?? new LuxChatMessageData(this.luxUserName(), this.pendingInput.content, new Date());
      pendingMessage.metadata['_retryAvailable'] = !this.isTurnRunning;
      chatData.addMessage(pendingMessage);
      this.pendingUserMessage = pendingMessage;
      if (this.pendingInput.errorMessage) {
        const errorEntry = this.createAssistantEntry();
        errorEntry.metadata['_failedPending'] = true;
        this.addStreamError(errorEntry, this.pendingInput.errorMessage);
        chatData.addMessage(errorEntry);
      }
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

  private replaceAssistantEntry(entry: LuxChatMessageData, turn: LuxChatAiTurnDto | LuxChatAiLiveTurn): void {
    projectAssistantTurn(entry, turn, (content, sources) => this.getChatContentWithLinks(content, sources));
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
    (entry.metadata.internal_messages as LuxChatAiInternalMessage[]).push({
      type: 'error',
      error_message: message,
      _visible_name: 'Fehler bei der Antwort'
    });
  }

  private generateChatTitle(chatId: string): void {
    const version = this.chatVersion;
    defer(() => this.luxChatAiService.generateTitleForChat(this.luxBaseUrl(), chatId))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          if (version !== this.chatVersion) return;
          this.luxChatData.title = summary.title ?? 'Neuer Chat';
          this.changeDetection.markForCheck();
        },
        error: (error: unknown) => {
          if (version !== this.chatVersion) return;
          console.error('Fehler beim Generieren eines Titels:', error);
          this.luxSnackbarService.openText('Der Chat-Titel konnte nicht erzeugt werden.', 5000);
        }
      });
  }

  private startRecoveryPolling(chatId: string): void {
    this.recoveryPoll?.unsubscribe();
    const version = this.chatVersion;
    this.recoveryPoll = timer(4000, 4000)
      .pipe(
        switchMap(() => this.luxChatAiService.getChatById(this.luxBaseUrl(), chatId)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          if (version !== this.chatVersion || this.currentChatId !== chatId) {
            this.recoveryPoll?.unsubscribe();
            return;
          }
          this.timelineItems = response.items;
          this.timelineHasMore = response.has_more;
          this.timelineNextCursor = response.next_cursor;
          this.isTurnRunning = response.items.some((item) => item.item_type === 'turn' && item.status === 'running');
          this.reconcilePendingInput(response.items);
          this.refreshChatFromTimeline(response);
          if (!this.isTurnRunning) {
            this.recoveryPoll?.unsubscribe();
            this.recoveryPoll = undefined;
            this.refreshContextUsage();
          }
        },
        error: (error: unknown) => {
          if (version !== this.chatVersion) return;
          console.error('Fehler beim Wiederherstellen des laufenden Chats:', error);
          this.recoveryPoll?.unsubscribe();
          this.recoveryPoll = undefined;
          this.luxSnackbarService.openText('Der laufende Chat konnte nicht aktualisiert werden.', 5000);
          this.changeDetection.markForCheck();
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

  private createClientMessageId(): string {
    return uuidv4();
  }

  private loadEmptyChat(): void {
    if (this.luxChatData && this.luxChatData.metadata.chat_id === undefined) return;
    this.luxChatData = new LuxChatData('Kein Titel', new Date());
    this.luxChatData.addMessage(new LuxChatMessageData(this.luxAssistantName(), this.luxStandardWelcomeMessage(), new Date()));
  }

  private getChatContentWithLinks(content: string, sources: LuxChatAiSourceDto[]): string {
    const replacedString = content.replace(this.luxChatReferenceRegex(), (match: string) => {
      let link = '#';
      let linkLabel = 'Invalid Link';

      const source = sources.find((candidate) => match === candidate.reference_code);
      if (source) {
        link = source.link ?? '#';
        linkLabel = source.link_label ?? source.filename ?? `File: ${source.title ?? 'No File Name'}`;
      }

      const safeLink = this.escapeHtml(link);
      const safeLabel = this.escapeHtml(linkLabel);
      return `<a class="lux-chat-ai-content-link" data-source-link="${safeLink}" href="#">${safeLabel}</a>`;
    });

    return replacedString;
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  private isChatNearBottom(): boolean {
    const element = this.luxChat()?.chatBase()?.nativeElement as HTMLElement | undefined;
    return !!element && element.scrollHeight - element.scrollTop - element.clientHeight < 100;
  }
}
