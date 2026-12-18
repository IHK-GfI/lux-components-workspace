import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, effect, inject, input, model, output, viewChild } from '@angular/core';
import {
  LuxChatComponent,
  LuxChatData,
  LuxChatEntryComponent,
  LuxChatMessageData,
  LuxChatController,
  LuxChatActionComponent,
  LuxChatHeaderComponent,
  LuxChatSidebarLeftComponent,
  LuxChatRelativeUntilTimestamp
} from '@ihk-gfi/lux-components/lux-chat';
import {
  LuxAriaLabelDirective,
  LuxAutofocusDirective,
  LuxButtonComponent,
  LuxDividerComponent,
  LuxLinkPlainComponent,
  LuxProgressComponent,
  LuxSnackbarService,
  LuxTextareaAcComponent,
  LuxTooltipDirective
} from '@ihk-gfi/lux-components';
import { LuxMarkdownComponent } from '@ihk-gfi/lux-components/lux-markdown';
import { TranslocoPipe } from '@jsverse/transloco';
import { LuxChatAiStepViewerComponent } from './lux-chat-ai-step-viewer/lux-chat-ai-step-viewer.component';
import { LuxChatAiService } from './lux-chat-ai-api-connection/service/lux-chat-ai.service';
import { Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ChatSourceDto,
  ChatSummaryDto,
  ChatTimelineDto,
  CompactionStepDto,
  ReasoningStepDto,
  TextStepDto,
  ToolCallStepDto,
  TurnDto,
  TurnStepDto
} from './lux-chat-ai-api-connection/data/lux-chat-ai-api-data.dtos';
import {
  CompactionEvent,
  CompactionFailedEvent,
  CompactionStartedEvent,
  ContentDeltaEvent,
  ContextUsageEvent,
  DoneEvent,
  ErrorEvent,
  LuxSseDto,
  ReasoningDeltaEvent,
  ToolCallEvent,
  ToolResultEvent,
  TurnStartedEvent
} from './lux-chat-ai-api-connection/data/lux-chat-ai-sse-data.dtos';
import { LuxSanitizeConfig } from '@ihk-gfi/lux-components/lux-html';

export type ChatReferenceMode = 'all' | 'lastRepeat' | 'none';

@Component({
  selector: 'lux-chat-ai',
  providers: [{ provide: LuxChatController, useExisting: LuxChatAiComponent }],
  imports: [
    CommonModule,
    LuxButtonComponent,
    LuxProgressComponent,
    LuxChatComponent,
    LuxChatHeaderComponent,
    LuxChatEntryComponent,
    LuxChatActionComponent,
    LuxChatSidebarLeftComponent,
    LuxDividerComponent,
    LuxTextareaAcComponent,
    LuxMarkdownComponent,
    LuxChatAiStepViewerComponent,
    LuxAriaLabelDirective,
    LuxAutofocusDirective,
    TranslocoPipe,
    LuxTooltipDirective,
    LuxChatRelativeUntilTimestamp,
    LuxLinkPlainComponent
  ],
  templateUrl: './lux-chat-ai.component.html'
})
export class LuxChatAiComponent extends LuxChatController {
  public sanitizeConfig: LuxSanitizeConfig = {
    forbiddenTags: ['code', 'pre'],
    addAllowedAttrs: ['target', 'rel']
  };

  public locale = 'de-DE';

  //Injected services
  private destroyRef = inject(DestroyRef);
  private changeDetection = inject(ChangeDetectorRef);
  private luxSnackbarService = inject(LuxSnackbarService);
  private luxChatAiService = inject(LuxChatAiService);

  //Subcomponents
  public luxChat = viewChild<LuxChatComponent>('luxChat');

  //Configurable inputs for this component
  public luxBaseUrl = input<string>();
  public luxUserName = input<string>('Benutzer');
  public luxAssistantName = input<string>('Chat-AI');
  public luxStandardWelcomeMessage = input('Hallo, wie kann ich Ihnen weiterhelfen?');

  public luxChatId = model<string>();

  public luxAutoFocus = input<boolean>(false);
  public chatPopupMode = model<boolean>();
  public luxChatShowMetadata = input<boolean>(false);
  public luxChatReferenceMode = input<ChatReferenceMode>('lastRepeat');

  //Output event emitters
  public chatClose = output<void>();
  public chatFullscreen = output<boolean>();

  //UI State
  public showHistorySidebar = false;
  public loadedChats?: ChatSummaryDto[];
  private referenceToSources = new Map<string, ChatSourceDto>();
  public selectedReference?: string;
  public selectedMessageSources: ChatSourceDto[] = [];

  //Chatbot AI State ==============

  //More-info flags
  public canOpenSteps = true;
  public canViewStepReasoning = true;
  public canViewStepMetadata = false;
  private showCompleteTurnTimeTook = false;
  private showReasoningTimeTook = true;
  private showContentTimeTook = true;
  //TODO: showToolTimeTook
  //TODO: showCompactionTimeTook

  private _loadedChatId?: string;

  public luxChatData!: LuxChatData;

  private activeStream?: Subscription;

  public isLoadingChatData = false;
  private isPendingResponse = false;
  public isChatListLoading = false;

  //Failed state
  private isFailedState = false;
  private failedStateErrorMessage: string | undefined;

  //===============================

  //Sse streaming state ===========
  private sseStreamingAssistantReply?: LuxChatMessageData;
  //===============================

  get _chatFullscreen(): boolean {
    return this.luxChat()?._chatFullscreen ?? false;
  }

  set _chatFullscreen(value: boolean) {
    const chat = this.luxChat();
    if (chat) chat._chatFullscreen = value;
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

  constructor() {
    super();

    effect(() => {
      const chatId = this.luxChatId();
      if (this._loadedChatId == chatId && this._loadedChatId !== undefined) return;

      this.loadChatFromIdOrCreateNew(chatId);
    });

    effect((onCleanup) => {
      const luxChat = this.luxChat();
      if (!luxChat) return;

      const closeSubscription = luxChat.chatClose.subscribe(() => this.chatClose.emit());
      const fullscreenSubscription = luxChat.chatFullscreen.subscribe((value: boolean) => this.chatFullscreen.emit(value));
      onCleanup(() => {
        closeSubscription.unsubscribe();
        fullscreenSubscription.unsubscribe();
      });
    });

    //Controll flags
    effect(() => {
      const showMetadata = this.luxChatShowMetadata();

      this.canOpenSteps = true;
      this.canViewStepReasoning = true;
      this.canViewStepMetadata = showMetadata;
      this.showCompleteTurnTimeTook = showMetadata;
      this.showReasoningTimeTook = true;
      this.showContentTimeTook = true;
    });
  }

  private loadChatFromIdOrCreateNew(chatId?: string): void {
    console.log('Load chat by id or create new: ', chatId);

    this.isLoadingChatData = true;

    if (chatId === undefined) {
      this.createNewEmptyChat();
    } else {
      this.loadChatFromId(chatId, () => {
        console.log('LOADED CHAT READY:', this.luxChat());
        this.changeDetection.markForCheck();
        this.luxChat()?.scrollToBottom();
      });
    }
  }

  private newPreparedChatData(title: string, date: Date): LuxChatData {
    const chatData = new LuxChatData(title, date);
    chatData.addMessage(new LuxChatMessageData(this.luxAssistantName(), this.luxStandardWelcomeMessage(), date));

    return chatData;
  }

  private cleanupCurrentSession(): void {
    this.activeStream?.unsubscribe();
    this.activeStream = undefined;

    this.isLoadingChatData = false;
    this.isPendingResponse = false;
    this.sseStreamingAssistantReply = undefined;
  }

  private createNewEmptyChat(): void {
    this.cleanupCurrentSession();

    this.loadedChats = undefined;

    this.luxChatData = this.newPreparedChatData('', new Date());
    this._loadedChatId = 'new-chat';
    this.isLoadingChatData = false;
    this.referenceToSources.clear();
  }

  private loadChatFromId(chatId: string, callback?: () => void): void {
    console.log('load chat from id: ', chatId);

    this.referenceToSources.clear();
    this.cleanupCurrentSession();
    this.isLoadingChatData = true;

    this.luxChatAiService
      .getChatById(this.luxBaseUrl(), chatId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loadChatFromTimelineDto(response);
          this._loadedChatId = chatId;
          this.cleanupCurrentSession();
          callback?.();
        },
        error: (error: any) => {
          this.setAndShowError(`Fehler beim Laden eines Chats: ${error.message}. (Eventuell keine Verbindung zum Server möglich)`); //TODO: format error msg
        }
      });
  }

  private loadChatFromTimelineDto(timelineDto: ChatTimelineDto): void {
    console.log('LOAD CHAT FROM TIMELINE DTO: ', timelineDto);

    const createdAt = new Date(timelineDto.created_at);
    const chatData = this.newPreparedChatData(timelineDto.title ?? '', createdAt);
    chatData.metadata.chat_id = timelineDto.chat_id;

    //Create messages from the timelineDto.items
    for (const item of timelineDto.items) {
      if (item.item_type === 'turn') {
        this.loadChatMessageFromTimelineItem(chatData, item);
      } else if (item.item_type === 'compaction') {
        //TODO: what to do here?
      } else {
        throw new Error(`Invalid state: invalid type for ChatTimelineDto.item_type [${(item as any).item_type}]`);
      }
    }

    this.luxChatData = chatData;
    this.changeDetection.markForCheck();
  }

  private loadChatMessageFromTimelineItem(chatData: LuxChatData, turnDto: TurnDto) {
    //Create User Message based on turn dto input
    const userMessage = new LuxChatMessageData(this.luxUserName(), turnDto.input.content, new Date(turnDto.input.created_at));
    userMessage.metadata.message_id = turnDto.input.message_id;
    chatData.addMessage(userMessage);

    //Create the response from the assistant
    const assistantMessage = new LuxChatMessageData(this.luxAssistantName(), '', new Date(turnDto.updated_at));
    this.loadChatMessageDetailsFromTurnDto(assistantMessage, turnDto);

    if (turnDto.status === 'completed') {
      this.parseSse_completed(assistantMessage);
    } else if (turnDto.status === 'running') {
      //TODO: what to do when turn is active (postMessage was called) but the page is reloaded?
      //TMP solution: failed state -> user has to reload

      throw new Error('Page reloaded while turn is still active. Try to refresh again in a few seconds.');
    } else if (turnDto.status === 'awaiting_elicitation') {
      //TODO: implement
    } else {
      throw new Error('Invalid state: unknown turn status: ' + turnDto.status);
    }

    chatData.addMessage(assistantMessage);
  }

  private loadChatMessageDetailsFromTurnDto(assistantMessage: LuxChatMessageData, turnDto: TurnDto) {
    assistantMessage.metadata.turn_id = turnDto.turn_id;
    assistantMessage.metadata.sources = [];
    assistantMessage.metadata.internal_messages = [];
    assistantMessage.metadata.sources = [];
    assistantMessage.metadata._showSteps = false;
    assistantMessage.metadata._expandSteps = true;
    assistantMessage.metadata._stepTitle = undefined;
    assistantMessage.metadata._reasoningStart = undefined;
    assistantMessage.metadata._contentResponseStart = undefined;

    for (const step of turnDto.steps) {
      this.loadChatMessageDetailsFromTurnStepDto(assistantMessage, step, turnDto.turn_id);
    }

    for (const source of turnDto.sources) {
      this.referenceToSources.set(source.ref, source);
      assistantMessage.metadata.sources.push(source);
    }
  }

  private loadChatMessageDetailsFromTurnStepDto(assistantMessage: LuxChatMessageData, turnStep: TurnStepDto, turn_id: string) {
    if (turnStep.step_type === undefined) {
      console.error('Invalid step with undefined type: ', turnStep);
      return;
    }

    switch (turnStep.step_type) {
      case 'compaction':
        //Simulate a start of compaction
        this.parseSse_compaction_started(
          {
            type: 'compaction_started',
            data: '',
            payload: {
              turn_id
            }
          },
          assistantMessage
        );
        //Complete the compaction
        this.parseSse_compaction(
          {
            type: 'compaction',
            data: '',
            payload: {
              turn_id,
              ...turnStep
            }
          },
          assistantMessage
        );

        break;
      case 'text':
        this.parseSse_content_delta(
          {
            type: 'content_delta',
            data: '',
            payload: {
              turn_id,
              step_index: turnStep.step_index,
              step_id: turnStep.step_id,
              delta: turnStep.text
            }
          },
          assistantMessage
        );

        break;
      case 'reasoning':
        this.parseSse_reasoning_delta(
          {
            type: 'reasoning_delta',
            data: '',
            payload: {
              turn_id,
              step_index: turnStep.step_index,
              step_id: turnStep.step_id,
              delta: turnStep.summary
            }
          },
          assistantMessage
        );
        break;
      case 'tool_call':
        this.parseSse_tool_call(
          {
            type: 'tool_call',
            data: '',
            payload: {
              turn_id,
              ...turnStep
            }
          },
          assistantMessage
        );
        break;
      case 'tool_result':
        this.parseSse_tool_result(
          {
            type: 'tool_result',
            data: '',
            payload: {
              turn_id,
              //TODO: check if sources should be set here?
              sources: [],
              ...turnStep
            }
          },
          assistantMessage
        );
        break;

      default: {
        //COMPILER CHECK: IF NOT EVERY CASE IS CHECKED THE FOLLOWING LINE WILL SHOW A COMPILE ERROR
        const exhaustiveCheck: never = turnStep.step_type;
        throw new Error(`Unhandled event: ${exhaustiveCheck}`);
      }
    }

    if (turnStep.step_type !== 'text' && turnStep.step_type !== 'compaction') {
      assistantMessage.metadata._showSteps = true;
    }
  }

  public onMessageEntered(input: string): void {
    console.log('Message entered: ', input);

    if (!this.canSendMessageWithInput(input)) return;

    if (!this.luxChatData.metadata.chat_id) {
      this.apiCall_createNewChat(input);
      return;
    } else {
      this.isPendingResponse = true;
      this.apiCall_postMessage(input);
    }
  }

  private apiCall_createNewChat(input: string): void {
    this.isLoadingChatData = true;

    this.luxChatAiService
      .createNewChat(this.luxBaseUrl())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (response.chat_id === undefined || response.chat_id === null) {
            console.error(
              'INVALID STATE: (tmp error) Check if this state can be reached and handle it here.',
              'apiCall_createNewChat: response.chat_id is undefined or null!'
            );
            return;
          }

          //Set both _loadedChatId AND luxChatId to the loded chat_id, so that change in the listener of luxChatId is NOT triggered.
          //This is because i want to pass a callback to the loadChatFromId method.
          this._loadedChatId = response.chat_id;
          this.luxChatId.set(response.chat_id);

          //Load the chat from id and then post the message from input
          this.loadChatFromId(response.chat_id, () => {
            //Loading chat data is done, now pending response is starting
            this.isPendingResponse = true;
            this.isLoadingChatData = false;

            this.apiCall_postMessage(input);
          });
        },
        error: (error: any) => {
          this.setAndShowError(`Fehler beim Erstellen eines Chats: ${error.message}. (Eventuell keine Verbindung zum Server möglich)`); //TODO: format error msg
        }
      });
  }

  private apiCall_postMessage(message: string): void {
    console.log('POST MESSAGE', message);

    this.isPendingResponse = true;

    const chatId = this.luxChatData.metadata.chat_id;
    const newChatMessage = new LuxChatMessageData(this.luxUserName(), message, new Date());

    //Render user message locally
    this.luxChatData.addMessage(newChatMessage);

    // if (!this.isChatNearBottom()) {
    //   this.luxChat()?.scrollToBottom();
    // }

    const subscription = new Subscription();
    this.activeStream = subscription;

    subscription.add(
      this.luxChatAiService
        .postChatMessageStream(this.luxBaseUrl(), message, chatId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (sse: LuxSseDto) => {
            this.parseSse(sse);
          },
          //TODO: is complete always called?
          complete: () => {
            console.log('FINISHED!!!!!!!!', this.sseStreamingAssistantReply);

            this.cleanupCurrentSession();
          },
          error: (error: any) => {
            this.setAndShowError(
              `Fehler beim Streamen der Antwort des Chatbots: ${error.message}. (Eventuell keine Verbindung zum Server möglich)`
            ); //TODO: format error msg
          }
        })
    );
  }

  //============ SSE PARSING ============

  private parseSse(sse: LuxSseDto): void {
    //Check if chat should scroll automatically
    // const shouldScroll = this.isChatNearBottom();

    //Reset local reasoning delta timer when getting other steps
    if (sse.type !== 'reasoning_delta' && this.sseStreamingAssistantReply) {
      this.sseStreamingAssistantReply.metadata._reasoningStart = undefined;
    }

    //Reset local content delta timer when getting other steps
    if (sse.type !== 'content_delta' && this.sseStreamingAssistantReply) {
      this.sseStreamingAssistantReply.metadata._contentResponseStart = undefined;
    }

    switch (sse.type) {
      case 'turn_started':
        this.parseSse_turn_started(sse as LuxSseDto<TurnStartedEvent>);
        break;
      case 'reasoning_delta':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_reasoning_delta(sse as LuxSseDto<ReasoningDeltaEvent>, this.sseStreamingAssistantReply);
        break;
      case 'content_delta':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_content_delta(sse as LuxSseDto<ContentDeltaEvent>, this.sseStreamingAssistantReply);
        break;
      case 'tool_call':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_tool_call(sse as LuxSseDto<ToolCallEvent>, this.sseStreamingAssistantReply);
        break;
      case 'tool_result':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_tool_result(sse as LuxSseDto<ToolResultEvent>, this.sseStreamingAssistantReply);
        break;
      case 'compaction_started':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_compaction_started(sse as LuxSseDto<CompactionStartedEvent>, this.sseStreamingAssistantReply);
        break;
      case 'compaction':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_compaction(sse as LuxSseDto<CompactionEvent>, this.sseStreamingAssistantReply);
        break;
      case 'compaction_failed':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_compaction_failed(sse as LuxSseDto<CompactionFailedEvent>, this.sseStreamingAssistantReply);
        break;
      case 'context_usage':
        this.parseSse_context_usage(sse as LuxSseDto<ContextUsageEvent>);
        break;
      case 'done':
        if (!this.sseStreamingAssistantReply)
          throw new Error("Invalid state: sseStreamingAssistantReply should be set by the 'turn_started' event.");
        this.parseSse_done(sse as LuxSseDto<DoneEvent>, this.sseStreamingAssistantReply);
        this.parseSse_completed(this.sseStreamingAssistantReply);
        break;
      case 'error':
        this.parseSse_error(sse as LuxSseDto<ErrorEvent>);
        break;

      default: {
        //COMPILER CHECK: IF NOT EVERY CASE IS CHECKED THE FOLLOWING LINE WILL SHOW A COMPILE ERROR
        const exhaustiveCheck: never = sse.type;
        throw new Error(`Unhandled event: ${exhaustiveCheck}`);
      }
    }

    if (sse.type !== 'turn_started' && sse.type !== 'context_usage' && sse.type !== 'done' && sse.type !== 'error') {
      if (this.sseStreamingAssistantReply) {
        this.sseStreamingAssistantReply.metadata._showSteps = true;
      }
    }

    //Detect changes and scroll if autoscrolling was determined
    this.changeDetection.markForCheck();
    // if (shouldScroll) this.luxChat()?.scrollToBottom();
  }

  private parseSse_turn_started(sse: LuxSseDto<TurnStartedEvent>): void {
    console.log('1', this.luxChatId(), sse.data);

    //Check if already receiving turn data - cancel / error if true
    if (this.sseStreamingAssistantReply) throw new Error("Invalid state: 'turn_started' event was received multiple times!");

    const data = sse.payload;

    //Create assistant message entry
    this.sseStreamingAssistantReply = new LuxChatMessageData(this.luxAssistantName(), '', new Date(data.input.created_at));
    this.sseStreamingAssistantReply.metadata.turn_id = data.turn_id;
    this.sseStreamingAssistantReply.metadata.internal_messages = [];
    this.sseStreamingAssistantReply.metadata.sources = [];
    this.sseStreamingAssistantReply.metadata._showSteps = false;
    this.sseStreamingAssistantReply.metadata._expandSteps = true;
    this.sseStreamingAssistantReply.metadata._stepTitle = undefined;
    this.sseStreamingAssistantReply.metadata._reasoningStart = undefined;
    this.sseStreamingAssistantReply.metadata._contentResponseStart = undefined;
    this.sseStreamingAssistantReply.metadata._turnStartedTime = Date.now();

    //Add the message to our local chat data for rendering
    this.luxChatData.addMessage(this.sseStreamingAssistantReply);
  }

  private parseSse_reasoning_delta(sse: LuxSseDto<ReasoningDeltaEvent>, messageData: LuxChatMessageData): void {
    console.log('2', this.luxChatId(), sse.data);

    const payload = sse.payload;

    const turnStep: TurnStepDto = messageData.metadata.internal_messages[payload.step_index];

    if (turnStep !== undefined && turnStep.step_type !== 'reasoning')
      throw Error(`Invalid state: turnStep at step_index [${payload.step_index}] is not of type 'reasoning': ${turnStep}`);

    let reasoningStep: ReasoningStepDto = turnStep;
    if (reasoningStep === undefined) {
      reasoningStep = new ReasoningStepDto(payload.step_id, payload.step_index, '');
      messageData.metadata.internal_messages.push(reasoningStep);
    }

    reasoningStep.summary += payload.delta;

    //=== Title generation ===
    const now = Date.now();
    if (!messageData.metadata._reasoningStart) {
      messageData.metadata._reasoningStart = now;
    }
    const timeTook = now - messageData.metadata._reasoningStart;
    const timeTookInSeconds = this.calculateContentTime(timeTook);

    let title;
    if (timeTookInSeconds < 0.1 || !this.showReasoningTimeTook) {
      title = 'Denke nach...';
    } else {
      title = 'Denke ' + timeTookInSeconds + 's nach ...';
    }

    (reasoningStep as any)._stepTitle = title;
    messageData.metadata._stepTitle = title;

    //=== Other Metadata ===
    (reasoningStep as any)._showStep = true;
  }

  private parseSse_content_delta(sse: LuxSseDto<ContentDeltaEvent>, messageData: LuxChatMessageData): void {
    console.log('3', this.luxChatId(), sse.data);

    const payload = sse.payload;

    const turnStep: TurnStepDto = messageData.metadata.internal_messages[payload.step_index];

    if (turnStep !== undefined && turnStep.step_type !== 'text')
      throw Error(`Invalid state: turnStep at step_index [${payload.step_index}] is not of type 'text': ${turnStep}`);

    let textStep: TextStepDto = turnStep;
    if (textStep === undefined) {
      textStep = new TextStepDto(payload.step_id, payload.step_index, '');
      messageData.metadata.internal_messages.push(textStep);
    }

    textStep.text += payload.delta;
    //TODO: check if content is needed anymore ? because right now we render the content from each turn step.
    messageData.content = textStep.text;

    //=== Title generation ===
    const now = Date.now();
    if (!messageData.metadata._contentResponseStart) {
      messageData.metadata._contentResponseStart = now;
    }
    const timeTook = now - messageData.metadata._contentResponseStart;
    const timeTookInSeconds = this.calculateContentTime(timeTook);

    let title;
    if (timeTookInSeconds < 0.1 || !this.showContentTimeTook) {
      title = 'Schreibe Antwort...';
    } else {
      title = 'Schreibe Antwort... (' + timeTookInSeconds + 's)';
    }

    (textStep as any)._stepTitle = title;
    messageData.metadata._stepTitle = title;

    //=== Other Metadata ===
    (textStep as any)._showStep = false;
    (textStep as any)._visible_content = this.getChatContentWithLinks(
      textStep.text,
      this.referenceToSources,
      false,
      messageData.metadata.turn_id
    );
  }

  private parseSse_tool_call(sse: LuxSseDto<ToolCallEvent>, messageData: LuxChatMessageData): void {
    console.log('4', this.luxChatId(), sse.data);

    const payload = sse.payload;

    messageData.metadata.internal_messages.push(payload);

    //=== Title generation ===
    const name = payload.tool_name ?? 'Unknown-Tool';
    const title = `Rufe ${name} auf ...`;

    (payload as any)._stepTitle = title;
    messageData.metadata._stepTitle = title;

    //=== Other Metadata ===
    (payload as any)._showStep = true;
  }

  private parseSse_tool_result(sse: LuxSseDto<ToolResultEvent>, messageData: LuxChatMessageData): void {
    console.log('5', this.luxChatId(), sse.data);

    const payload = sse.payload;

    messageData.metadata.internal_messages.push(payload);

    //=== Source referencing ===

    for (const source of payload.sources) {
      this.referenceToSources.set(source.ref, source);
      messageData.metadata.sources.push(source);
    }

    //=== Title generation ===

    //Find the matching tool call to this tool result
    let toolCallStep: ToolCallStepDto | undefined = undefined;
    for (let i = messageData.metadata.internal_messages.length - 2; i >= 0; i--) {
      const msg = messageData.metadata.internal_messages[i];
      if (msg.step_type === 'tool_call' && msg.tool_call_id === payload.tool_call_id) {
        toolCallStep = msg as ToolCallStepDto;
        break;
      }
    }

    if (!toolCallStep)
      throw new Error(`Invalid state: No previous tool call found for tool result with tool_call_id: [${payload.tool_call_id}]`);

    const name = toolCallStep.tool_name ?? 'Unknown-Tool';

    let title = '';
    if (payload.status === 'ok') {
      title = `Tool ${name} aufgerufen.`;
    } else {
      title = `Fehler bei dem Aufruf von ${name}.`;
    }

    (payload as any)._stepTitle = title;
    messageData.metadata._stepTitle = title;

    //=== Other Metadata ===
    (toolCallStep as any)._showStep = false;
    (payload as any)._showStep = true;
  }

  private parseSse_compaction_started(sse: LuxSseDto<CompactionStartedEvent>, messageData: LuxChatMessageData): void {
    console.log('6', this.luxChatId(), sse.data);

    if (messageData.metadata._activeCompaction) throw new Error('Invalid state: another compaction is currently active.');

    //Adding tmp compaction step
    messageData.metadata._activeCompaction = new CompactionStepDto('', messageData.metadata.internal_messages.length, '', -1, '');

    messageData.metadata.internal_messages.push(messageData.metadata._activeCompaction);

    //=== Title generation ===

    const title = 'Fasse Chatverlauf zusammen...';
    messageData.metadata._activeCompaction._stepTitle = title;
    messageData.metadata._stepTitle = title;
  }

  private parseSse_compaction(sse: LuxSseDto<CompactionEvent>, messageData: LuxChatMessageData): void {
    console.log('7', this.luxChatId(), sse.data);

    const payload = sse.payload;
    const activeCompaction = messageData.metadata._activeCompaction;

    if (!activeCompaction) throw new Error('Invalid state: compaction started event was not sent before this!');

    if (activeCompaction.step_index !== payload.step_index)
      throw new Error(
        `Invalid state: the step_index of the previous started compaction is not the same as the compaction dto step_index: ${activeCompaction.step_index} !== ${payload.step_index}!`
      );

    activeCompaction.step_id = payload.step_id;
    activeCompaction.step_index = payload.step_index;
    activeCompaction.compaction_id = payload.compaction_id;
    activeCompaction.covered_messages = payload.covered_messages;
    activeCompaction.summary = payload.summary;

    //=== Title generation ===

    const title = 'Chatverlauf zusammengefasst.';
    activeCompaction._stepTitle = title;
    messageData.metadata._stepTitle = title;
    messageData.metadata._activeCompaction = undefined;
  }

  private parseSse_compaction_failed(sse: LuxSseDto<CompactionFailedEvent>, messageData: LuxChatMessageData): void {
    console.log('8', this.luxChatId(), sse.data);
    //TODO: show compaction failed as toast. Retry logic ? What to do now?

    const payload = sse.payload;

    this.setAndShowError(`Compaction failed: ${payload.reason}`);
  }

  private parseSse_context_usage(sse: LuxSseDto<ContextUsageEvent>): void {
    console.log('9', this.luxChatId(), sse.data);
    //TODO:
  }

  private parseSse_done(sse: LuxSseDto<DoneEvent>, messageData: LuxChatMessageData): void {
    console.log('10', this.luxChatId(), sse.data);

    const payload = sse.payload;
    const turnDto = payload.turn;

    //Contract tells us to replace current state with the valid complete state when done event is sent
    if (turnDto.item_type === 'turn') {
      const origInternalMessages = messageData.metadata.internal_messages;
      const turnStartedTime = messageData.metadata._turnStartedTime;
      this.loadChatMessageDetailsFromTurnDto(messageData, turnDto);
      this.parseSse_done_reconcileMetadata(messageData, origInternalMessages, turnStartedTime);
    } else {
      throw new Error(`Invalid state: expected item_type === 'turn' but was '${turnDto.item_type}'`);
    }

    //TODO: check if title has been generated already
    this.checkAndGenerateChatTitle(this.luxChatId());

    //Time took calculation
    if (messageData.metadata._turnStartedTime) {
      const timeTook = Date.now() - messageData.metadata._turnStartedTime;
      const timeTookInSeconds = this.calculateContentTime(timeTook);

      if (timeTookInSeconds >= 0.1) {
        messageData.metadata._turnTookTime = timeTookInSeconds;
      }
    }
  }

  //TODO: reasoning time and content generation time: should this show up in the steps? Because this data will not be delivered from the backend on reload...
  private parseSse_done_reconcileMetadata(messageData: LuxChatMessageData, origInternalMessages: any[], turnStartedTime: number) {
    //Recalculate the time took for reasoning and text steps
    let index = 0;
    const curInternalMessages = messageData.metadata.internal_messages;

    outer: for (let i = 0; i < origInternalMessages.length; i++) {
      const intMessage = origInternalMessages[i];

      if (!intMessage.step_type) {
        console.error('Undefined step_type in [' + i + ']: ', intMessage);
        continue;
      }

      const step_type = intMessage.step_type;
      if (step_type !== 'text' && step_type !== 'reasoning') continue;

      let curMessage;
      while (true) {
        if (index >= curInternalMessages.length) {
          console.error('New TurnDto has less step entries than when streaming!');
          break outer;
        }

        curMessage = curInternalMessages[index];
        index++;

        if (curMessage.step_type === step_type) {
          break;
        }
      }

      if (curMessage) {
        curMessage._stepTitle = intMessage._stepTitle;
      }
    }

    //Set time took for whole turn
    messageData.metadata._turnStartedTime = turnStartedTime;
  }

  private parseSse_error(sse: LuxSseDto<ErrorEvent>): void {
    console.log('11', this.luxChatId(), sse.data);

    throw new Error(sse.payload.message);
  }

  private parseSse_completed(messageData: LuxChatMessageData): void {
    messageData.metadata._expandSteps = false;

    //=== Title generation ===
    let step_count = 0;
    for (const msg of messageData.metadata.internal_messages) {
      const tmsg = msg as TurnStepDto;
      if (tmsg.step_type !== 'text' && tmsg.step_type !== 'tool_call') {
        step_count++;
      }
    }

    //=== Other Metadata ===
    messageData.metadata._stepTitle = step_count + ' Schritte abgeschlossen.';

    if (this.showCompleteTurnTimeTook && messageData.metadata._turnTookTime) {
      messageData.metadata._stepTitle = `${step_count} Schritte in ${messageData.metadata._turnTookTime}s abgeschlossen.`;
    } else {
      messageData.metadata._stepTitle = `${step_count} Schritte abgeschlossen.`;
    }

    if (step_count === 0) {
      messageData.metadata._showSteps = false;
    }

    for (const msg of messageData.metadata.internal_messages) {
      if (msg.step_type === 'text') {
        msg._visible_content = this.getChatContentWithLinks(msg.text, this.referenceToSources, true, messageData.metadata.turn_id);
      }
    }
  }

  //=====================================

  private checkAndGenerateChatTitle(chatId?: string): void {
    console.log('Check and create title', this.luxChatData.messages.length);
    //Generate title on all 3 first user messages
    if (!chatId || this.luxChatData.messages.length > 7) return;

    this.luxChatAiService
      .generateTitleForChat(this.luxBaseUrl(), chatId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (chatSummary) => {
          this.luxChatData.title = chatSummary.title ?? '';
          this.loadedChats = undefined;
          this.showHistorySidebar = false;
          this.changeDetection.markForCheck();
        },
        error: (error: any) => {
          this.setAndShowError(
            `Fehler beim Generieren eines neuen Chat-Titels: ${error.message}. (Eventuell keine Verbindung zum Server möglich)`
          ); //TODO: format error msg
        }
      });
  }

  private setAndShowError(errorMessage: string): void {
    this.isFailedState = true;
    this.failedStateErrorMessage = errorMessage;

    console.error(errorMessage);
    this.luxSnackbarService.openText(errorMessage, 5000);

    this.changeDetection.markForCheck();
  }

  public onChatTitleClicked(): void {
    //TODO: Implement
    console.log('Chat title clicked');
    //TODO: check if can be removed
  }

  public onChatContentReferenceClicked(event: MouseEvent): void {
    //TODO: check if can be removed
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

  public onCreateNewChatPressed(): void {
    this.luxChatId.set(undefined);
    this.showHistorySidebar = false;
  }

  public onOpenLeftSidebarButtonPressed(): void {
    if (!this.loadedChats) {
      this.isChatListLoading = true;

      //TODO: offset and limit
      this.luxChatAiService
        .listAllChats(this.luxBaseUrl())
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (chatList) => {
            for (const chat of chatList) {
              chat._time = new Date(chat.updated_at);
            }

            this.loadedChats = chatList;
          },
          complete: () => {
            this.isChatListLoading = false;
          },
          error: (error) => {
            this.isChatListLoading = false;
            this.setAndShowError(`Error while loading all chats: ${error.message}`);
          }
        });
    }

    this.showHistorySidebar = !this.showHistorySidebar;
  }

  public onChatHistoryItemClicked(chatSummary: ChatSummaryDto): void {
    this.loadChatFromId(chatSummary.chat_id, () => {
      this.showHistorySidebar = false;
      this.luxChatId.set(chatSummary.chat_id);
    });
  }

  public canSendMessage(): boolean {
    return this.canSendMessageWithInput(this.chatInput);
  }

  private canSendMessageWithInput(input: string | undefined): boolean {
    // If nothing is written or message is more than 10k letters because backend can't handle more.
    if (input === undefined || input.trim().length === 0 || input.length > 10000) return false;

    // If chat data is currently being loaded you can't send messages.
    if (this.isLoadingChatData) return false;

    // If a message was posted and response is still pending
    if (this.isPendingResponse) return false;

    // Failed state - reload is needed!
    if (this.isFailedState) return false;

    return true;
  }

  //Helper method to determine if scroll should be automatic
  private isChatNearBottom(): boolean {
    const element = this.luxChat()?.chatBase()?.nativeElement as HTMLElement | undefined;
    return !!element && element.scrollHeight - element.scrollTop - element.clientHeight < 100;
  }

  private getChatContentWithLinks(content: string, sources: Map<string, ChatSourceDto>, strictSources: boolean, turn_id: string): string {
    //Tmp fix because otherwise links will be shown in plain text if the chatbot decides to surround the reference code with a code_block (Ex: `<a href="...`)
    //TODO: Check other cases fenced-code-blocks, language specified on code blocks will be visible after replacing the backticks.
    const replacedString = content.replaceAll('`', '');

    console.log('generate chat content: ' + turn_id);

    const reg = /\[Q[1-9][0-9]*\]/g;

    const generateHtmlLink = (ref: string) => {
      const refWithoutBrackets = ref.slice(1, -1);

      const source = sources.get(refWithoutBrackets);

      const safeLink = this.escapeHtml(source?.url ?? '#');
      const safeLabel = this.escapeHtml(source?.title ?? refWithoutBrackets);
      const safeLocator = this.escapeHtml(source?.locator ?? '');

      const locatorSub = safeLocator ? `<br/><span style="font-size: 14px;">${safeLocator}</span>` : '';

      return `<a class="lux-chat-ai-content-link-container" href="${safeLink}" target="_blank" rel="noopener">
          <span class="lux-chat-ai-content-link-tooltip">${safeLabel}${locatorSub}</span>
          <svg
            class="lux-chat-ai-content-link"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 14 14"
            fit=""
            preserveAspectRatio="xMidYMid meet"
            focusable="false"
          >
            <g fill="none" fill-rule="evenodd" stroke-linecap="round" stroke-linejoin="round">
              <path
                stroke="currentColor"
                d="M4 6.49.79 9.67C.600687349 9.8577666.494201676 10.1133625.494201676 10.38.494201676 10.6466375.600687349 10.9022334.79 11.09L2.91 13.21C3.0977666 13.3993127 3.35336246 13.5057983 3.62 13.5057983 3.88663754 13.5057983 4.1422334 13.3993127 4.33 13.21L7.51 10M10 7.51 13.18 4.33C13.3693127 4.1422334 13.4757983 3.88663754 13.4757983 3.62 13.4757983 3.35336246 13.3693127 3.0977666 13.18 2.91L11.09.79C10.9022334.600687349 10.6466375.494201676 10.38.494201676 10.1133625.494201676 9.8577666.600687349 9.67.79L6.49 4"
              ></path>
              <line x1="9" x2="5" y1="5" y2="9" stroke="currentColor"></line>
            </g>
          </svg>
        </a>`;
    };

    let newReplacedString = '';
    let index = 0;
    let previousRef: string | undefined = undefined;

    for (const match of replacedString.matchAll(reg)) {
      const ref = match[0];

      if (this.luxChatReferenceMode() === 'none') {
        const prevString = replacedString.substring(index, match.index);
        newReplacedString += prevString;
      } else if (this.luxChatReferenceMode() === 'all') {
        const prevString = replacedString.substring(index, match.index);

        newReplacedString += prevString;

        newReplacedString += generateHtmlLink(ref);
      } else {
        if (previousRef === undefined) {
          previousRef = ref;
        } else if (ref !== previousRef) {
          newReplacedString += generateHtmlLink(previousRef);

          previousRef = ref;
        }

        const prevString = replacedString.substring(index, match.index);
        newReplacedString += prevString;
      }

      index = match.index + ref.length;
    }

    if (previousRef != undefined) {
      newReplacedString += generateHtmlLink(previousRef);
    }

    if (index < replacedString.length) {
      newReplacedString += replacedString.slice(index);
    }

    return newReplacedString;
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  private calculateContentTime(time: number): number {
    return Math.floor((time / 1000.0) * 10) / 10;
  }
}
