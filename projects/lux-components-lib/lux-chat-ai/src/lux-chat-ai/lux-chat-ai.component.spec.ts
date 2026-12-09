import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LuxA11yTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../src/testing/transloco-test.provider';
import { LuxChatAiComponent } from './lux-chat-ai.component';
import { LuxChatAiService } from './lux-chat-ai-api-connection/service/lux-chat-ai.service';
import {
  ChatSourceDto,
  ChatSummaryDto,
  ChatTimelineDto,
  TurnDto
} from './lux-chat-ai-api-connection/data/lux-chat-ai-api-data.dtos';
import { LuxSseDto } from './lux-chat-ai-api-connection/data/lux-chat-ai-sse-data.dtos';
import { LuxSnackbarService } from '@ihk-gfi/lux-components';
import { of, Subject, throwError } from 'rxjs';
import { LuxChatComponent } from '@ihk-gfi/lux-components/lux-chat';

function createSummary(chatId = 'chat-1', title: string | null = 'Test-Chat'): ChatSummaryDto {
  return {
    chat_id: chatId,
    title,
    created_at: '2025-01-01T10:00:00.000Z',
    updated_at: '2025-01-01T10:05:00.000Z'
  };
}

function createTimeline(chatId = 'chat-1', items: ChatTimelineDto['items'] = []): ChatTimelineDto {
  return {
    chat_id: chatId,
    title: 'Geladener Chat',
    created_at: '2025-01-01T10:00:00.000Z',
    updated_at: '2025-01-01T10:05:00.000Z',
    items,
    has_more: false,
    next_cursor: null
  };
}

function createTurn(steps: TurnDto['steps'] = [], status: TurnDto['status'] = 'completed'): TurnDto {
  return {
    item_type: 'turn',
    turn_id: 'turn-1',
    timeline_seq: 1,
    status,
    input: {
      message_id: 'message-1',
      content: 'Frage',
      created_at: '2025-01-01T10:01:00.000Z'
    },
    steps,
    sources: [],
    usage: null,
    elicitation: null,
    created_at: '2025-01-01T10:01:00.000Z',
    updated_at: '2025-01-01T10:02:00.000Z'
  };
}

function createSse<T>(type: LuxSseDto<T>['type'], payload: T): LuxSseDto<T> {
  return { type, data: JSON.stringify(payload), payload };
}

describe('LuxChatAiComponent', () => {
  let fixture: ComponentFixture<LuxChatAiComponent>;
  let component: LuxChatAiComponent;
  let chatService: jasmine.SpyObj<LuxChatAiService>;
  let snackbar: jasmine.SpyObj<LuxSnackbarService>;
  let stream: Subject<LuxSseDto>;

  beforeAll(() => LuxA11yTestHelper.addA11yMatchers());

  beforeEach(async () => {
    chatService = jasmine.createSpyObj<LuxChatAiService>('LuxChatAiService', [
      'createNewChat',
      'getChatById',
      'listAllChats',
      'postChatMessageStream',
      'generateTitleForChat'
    ]);
    snackbar = jasmine.createSpyObj<LuxSnackbarService>('LuxSnackbarService', ['openText']);
    stream = new Subject<LuxSseDto>();
    chatService.createNewChat.and.returnValue(of(createSummary()));
    chatService.getChatById.and.returnValue(of(createTimeline()));
    chatService.listAllChats.and.returnValue(of([]));
    chatService.postChatMessageStream.and.returnValue(stream.asObservable());
    chatService.generateTitleForChat.and.returnValue(of(createSummary()));

    await TestBed.configureTestingModule({
      imports: [LuxChatAiComponent],
      providers: [
        provideLuxTranslocoTesting(),
        { provide: LuxChatAiService, useValue: chatService },
        { provide: LuxSnackbarService, useValue: snackbar }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LuxChatAiComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    stream.complete();
  });

  it('should create with a new chat and the configured welcome message', () => {
    expect(component).toBeTruthy();
    expect(component.luxChatData.title).toBe('');
    expect(component.luxChatData.messages.length).toBe(1);
    expect(component.luxChatData.messages[0].user).toBe('Chat-AI');
    expect(component.luxChatData.messages[0].content).toBe('Hallo, wie kann ich Ihnen weiterhelfen?');
    expect(component.luxChatData.metadata.chat_id).toBeUndefined();
    expect(component.isLoadingChatData).toBeFalse();
  });

  describe('chat inputs and outputs', () => {
    it('should respect the configured user, assistant, and welcome message on a new chat', fakeAsync(() => {
      fixture.componentRef.setInput('luxUserName', 'Ada');
      fixture.componentRef.setInput('luxAssistantName', 'Assistant');
      fixture.componentRef.setInput('luxStandardWelcomeMessage', 'Willkommen');
      fixture.detectChanges();
      tick();
      component.luxChatId.set('temporary-id');
      fixture.detectChanges();
      tick();
      fixture.componentRef.setInput('luxChatId', undefined);
      fixture.detectChanges();
      tick();

      expect(component.luxChatData.messages[0].user).toBe('Assistant');
      expect(component.luxChatData.messages[0].content).toBe('Willkommen');
    }));

    it('should proxy popup state and child close/fullscreen outputs', fakeAsync(() => {
      fixture.componentRef.setInput('chatPopupMode', true);
      fixture.detectChanges();
      tick();
      const childChat = component.luxChat()!;
      const close = jasmine.createSpy('close');
      const fullscreen = jasmine.createSpy('fullscreen');
      component.chatClose.subscribe(close);
      component.chatFullscreen.subscribe(fullscreen);

      childChat._chatFullscreen = true;
      expect(component._chatFullscreen).toBeTrue();
      component._chatFullscreen = false;
      expect(childChat._chatFullscreen).toBeFalse();

      childChat.chatClose.emit();
      childChat.chatFullscreen.emit(true);
      tick();
      expect(close).toHaveBeenCalledTimes(1);
      expect(fullscreen).toHaveBeenCalledOnceWith(true);
      expect(fixture.debugElement.queryAll(By.css('.lux-chat-header lux-button')).length).toBe(3);
    }));
  });

  describe('chat loading', () => {
    it('should load an existing chat from luxChatId', fakeAsync(() => {
      chatService.getChatById.and.returnValue(of(createTimeline('existing-id')));
      fixture.componentRef.setInput('luxBaseUrl', '/api');
      fixture.componentRef.setInput('luxChatId', 'existing-id');
      fixture.detectChanges();
      tick();

      expect(chatService.getChatById).toHaveBeenCalledWith('/api', 'existing-id');
      expect(component.luxChatData.title).toBe('Geladener Chat');
      expect(component.luxChatData.metadata.chat_id).toBe('existing-id');
      expect(component.isLoadingChatData).toBeFalse();
    }));

    it('should restore completed turns including reasoning, text, tool, source and compaction steps', fakeAsync(() => {
      const source: ChatSourceDto = {
        source_id: 'source-1',
        title: 'Dokument',
        content: 'Inhalt',
        reference_code: '[AB-ABC123]',
        link: 'https://example.test/doc',
        link_label: 'Dokument-Link'
      };
      const turn = createTurn([
        { step_type: 'reasoning', step_id: 'r1', step_index: 0, summary: 'Nachdenken' },
        { step_type: 'text', step_id: 't1', step_index: 1, text: 'Antwort [AB-ABC123]' },
        { step_type: 'tool_call', step_id: 'c1', step_index: 2, tool_call_id: 'call-1', tool_name: 'Suche', args: {} },
        {
          step_type: 'tool_result',
          step_id: 'r2',
          step_index: 3,
          tool_call_id: 'call-1',
          status: 'ok',
          origin: 'tool',
          duration_ms: 10,
          source_ids: ['source-1'],
          error: null
        },
        { step_type: 'compaction', step_id: 'p1', step_index: 4, compaction_id: 'compact-1', covered_messages: 2, summary: 'Zusammenfassung' }
      ]);
      turn.sources = [source];
      chatService.getChatById.and.returnValue(of(createTimeline('existing-id', [turn])));

      fixture.componentRef.setInput('luxBaseUrl', '/api');
      fixture.componentRef.setInput('luxChatId', 'existing-id');
      fixture.detectChanges();
      tick();

      const assistant = component.luxChatData.messages[2];
      expect(component.luxChatData.messages.length).toBe(3);
      expect(component.luxChatData.messages[1].content).toBe('Frage');
      expect(assistant.metadata.internal_messages.map((step: { step_type: string }) => step.step_type)).toEqual([
        'reasoning',
        'text',
        'tool_call',
        'tool_result',
        'compaction'
      ]);
      expect(assistant.content).toBe('Antwort [AB-ABC123]');
      expect(assistant.metadata._showSteps).toBeTrue();
      expect(assistant.metadata._expandSteps).toBeFalse();
      expect(assistant.metadata.internal_messages[1]._visible_content).toContain('Dokument-Link');
      expect(component.isLoadingChatData).toBeFalse();
    }));

    it('should skip timeline compaction items while restoring turns', fakeAsync(() => {
      chatService.getChatById.and.returnValue(
        of(
          createTimeline('existing-id', [
            {
              item_type: 'compaction',
              compaction_id: 'compaction-1',
              timeline_seq: 1,
              covered_messages: 4,
              summary: 'Old history',
              created_at: '2025-01-01T10:00:00.000Z'
            }
          ])
        )
      );
      fixture.componentRef.setInput('luxChatId', 'existing-id');
      fixture.detectChanges();
      tick();

      expect(component.luxChatData.messages.length).toBe(1);
      expect(component.luxChatData.title).toBe('Geladener Chat');
    }));

    it('should reject active turns, unknown turn states, and unknown timeline items', () => {
      const loader = component as unknown as { loadChatFromTimelineDto: (timeline: ChatTimelineDto) => void };
      expect(() => loader.loadChatFromTimelineDto(createTimeline('chat-1', [createTurn([], 'running')]))).toThrowError(
        /Page reloaded while turn is still active/
      );
      expect(() =>
        loader.loadChatFromTimelineDto(
          createTimeline('chat-1', [createTurn([], 'unknown' as TurnDto['status'])])
        )
      ).toThrowError(/Invalid state: unknown turn status/);

      const invalidItem = { item_type: 'unknown' } as unknown as ChatTimelineDto['items'][number];
      expect(() => loader.loadChatFromTimelineDto(createTimeline('chat-1', [invalidItem]))).toThrowError(
        /Invalid state: invalid type for ChatTimelineDto.item_type/
      );
    });

    it('should accept awaiting-elicitation turns and ignore steps with no type', () => {
      spyOn(console, 'error');
      const turn = createTurn([], 'awaiting_elicitation');
      turn.steps = [
        {
          step_id: 'step-1',
          step_index: 0,
          tool_call_id: 'call-1',
          status: 'ok',
          origin: 'tool',
          duration_ms: 0,
          source_ids: [],
          error: null
        }
      ];
      const loader = component as unknown as { loadChatFromTimelineDto: (timeline: ChatTimelineDto) => void };
      loader.loadChatFromTimelineDto(createTimeline('chat-1', [turn]));

      expect(console.error).toHaveBeenCalled();
      expect(component.luxChatData.messages.length).toBe(3);
      expect(component.luxChatData.messages[2].metadata.internal_messages).toEqual([]);
    });

    it('should report load errors and prevent further sending', fakeAsync(() => {
      spyOn(console, 'error');
      chatService.getChatById.and.returnValue(throwError(() => new Error('offline')));
      fixture.componentRef.setInput('luxChatId', 'missing');
      fixture.detectChanges();
      tick();

      expect(snackbar.openText).toHaveBeenCalledWith(
        jasmine.stringMatching(/Fehler beim Laden eines Chats: offline/),
        5000
      );
      component.chatInput = 'Noch eine Nachricht';
      expect(component.canSendMessage()).toBeFalse();
      expect(component.isLoadingChatData).toBeTrue();
    }));
  });

  describe('sending messages', () => {
    it('should create a new chat, load it, then stream a message', fakeAsync(() => {
      fixture.componentRef.setInput('luxBaseUrl', '/service/');
      fixture.detectChanges();
      component.chatInput = 'Meine Frage';
      component.onMessageEntered('Meine Frage');
      tick();

      expect(chatService.createNewChat).toHaveBeenCalledWith('/service/');
      expect(chatService.getChatById).toHaveBeenCalledWith('/service/', 'chat-1');
      expect(chatService.postChatMessageStream).toHaveBeenCalledWith('/service/', 'Meine Frage', 'chat-1');
      expect(component.luxChatId()).toBe('chat-1');
      expect(component.luxChatData.messages[1].content).toBe('Meine Frage');
      expect(component.isLoadingChatData).toBeFalse();
    }));

    it('should accept the child chat output after its input has already been cleared', fakeAsync(() => {
      fixture.componentRef.setInput('luxBaseUrl', '/api');
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.luxChat()!.chatInput = '';

      component.luxChat()!.luxChatOutput.emit('Frage aus dem Chat-Output');
      tick();

      expect(chatService.postChatMessageStream).toHaveBeenCalledWith('/api', 'Frage aus dem Chat-Output', 'chat-1');
    }));

    it('should add assistant stream messages and incrementally append reasoning and content', fakeAsync(() => {
      fixture.componentRef.setInput('luxBaseUrl', '/api');
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();

      component.chatInput = 'Frage';
      component.onMessageEntered('Frage');
      const input = {
        message_id: 'message-2',
        content: 'Frage',
        created_at: '2025-01-01T10:01:00.000Z'
      };
      stream.next(createSse('turn_started', { turn_id: 'turn-2', timeline_seq: 2, input }));
      stream.next(createSse('reasoning_delta', { turn_id: 'turn-2', step_id: 'r1', step_index: 0, delta: 'Denke ' }));
      stream.next(createSse('reasoning_delta', { turn_id: 'turn-2', step_id: 'r1', step_index: 0, delta: 'nach' }));
      stream.next(createSse('content_delta', { turn_id: 'turn-2', step_id: 't1', step_index: 1, delta: 'Hallo ' }));
      stream.next(createSse('content_delta', { turn_id: 'turn-2', step_id: 't1', step_index: 1, delta: 'Welt' }));
      fixture.detectChanges();

      const assistant = component.luxChatData.messages[2];
      expect(assistant.user).toBe('Chat-AI');
      expect(assistant.content).toBe('Hallo Welt');
      expect(assistant.metadata.internal_messages[0].summary).toBe('Denke nach');
      expect(assistant.metadata.internal_messages[1].text).toBe('Hallo Welt');
      expect(assistant.metadata._showSteps).toBeTrue();
    }));

    it('should process tool calls/results and source references in streamed content', fakeAsync(() => {
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.chatInput = 'Frage';
      component.onMessageEntered('Frage');
      stream.next(
        createSse('turn_started', {
          turn_id: 'turn-2',
          timeline_seq: 2,
          input: { message_id: 'm2', content: 'Frage', created_at: '2025-01-01T10:01:00Z' }
        })
      );
      stream.next(
        createSse('tool_call', {
          turn_id: 'turn-2',
          step_id: 'call-step',
          step_index: 0,
          step_type: 'tool_call',
          tool_call_id: 'call-1',
          tool_name: 'Search',
          args: {}
        })
      );
      stream.next(
        createSse('tool_result', {
          turn_id: 'turn-2',
          step_id: 'result-step',
          step_index: 1,
          step_type: 'tool_result',
          tool_call_id: 'call-1',
          status: 'error',
          origin: 'tool',
          duration_ms: 4,
          source_ids: ['s1'],
          sources: [
            {
              source_id: 's1',
              title: 'File',
              content: 'data',
              reference_code: '[XY-ABC123]',
              filename: 'report.pdf',
              link: 'javascript:alert(1)'
            },
            {
              source_id: 's2',
              title: "<Quelle & 'Spezial'>",
              content: 'more data',
              reference_code: '[ZZ-ABC123]',
              link: 'https://example.test/?a=1&b=2'
            }
          ],
          error: { code: 'failed', message: 'Failure' }
        })
      );
      stream.next(
        createSse('content_delta', {
          turn_id: 'turn-2',
          step_id: 'text-step',
          step_index: 2,
          delta: '`[XY-ABC123] [ZZ-ABC123]`'
        })
      );
      fixture.detectChanges();

      const assistant = component.luxChatData.messages[2];
      expect(assistant.metadata.internal_messages[0]._showStep).toBeFalse();
      expect(assistant.metadata.internal_messages[1]._stepTitle).toContain('Fehler');
      expect(assistant.metadata.internal_messages[2]._visible_content).toContain('report.pdf');
      expect(assistant.metadata.internal_messages[2]._visible_content).toContain('File: &lt;Quelle &amp; &#39;Spezial&#39;&gt;');
      expect(assistant.metadata.internal_messages[2]._visible_content).toContain('https://example.test/?a=1&amp;b=2');
      expect(assistant.metadata.internal_messages[2]._visible_content).not.toContain('`');
    }));

    it('should handle compaction, context usage, server errors and an empty completed turn', fakeAsync(() => {
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.onMessageEntered('Frage');
      stream.next(
        createSse('turn_started', {
          turn_id: 'turn-2',
          timeline_seq: 2,
          input: { message_id: 'm2', content: 'Frage', created_at: '2025-01-01T10:01:00Z' }
        })
      );
      stream.next(createSse('compaction_started', { turn_id: 'turn-2' }));
      stream.next(
        createSse('compaction', {
          turn_id: 'turn-2',
          step_type: 'compaction',
          step_id: 'compact-step',
          step_index: 0,
          compaction_id: 'compact-1',
          covered_messages: 3,
          summary: 'Verdichtete Unterhaltung'
        })
      );
      stream.next(
        createSse('context_usage', {
          turn_id: 'turn-2',
          context_tokens: 100,
          max_context_tokens: 1000,
          utilization: 0.1,
          model: 'test-model',
          measured_at: '2025-01-01T10:02:00Z'
        })
      );
      stream.next(createSse('compaction_failed', { turn_id: 'turn-2', reason: 'SUMMARY_FAILED' }));
      stream.next(createSse('error', { turn_id: 'turn-2', code: 'AGENT_ERROR', message: 'Backend-Fehler' }));
      const emptyTurn = createTurn([]);
      stream.next(createSse('done', { turn: emptyTurn }));
      fixture.detectChanges();
      tick();

      const assistant = component.luxChatData.messages[2];
      expect(assistant.metadata.internal_messages).toEqual([]);
      expect(assistant.metadata._showSteps).toBeFalse();
      expect(snackbar.openText).toHaveBeenCalledWith('Compaction failed: SUMMARY_FAILED', 5000);
      expect(snackbar.openText).toHaveBeenCalledWith('Backend-Fehler', 5000);
    }));

    it('should finalize the stream, reconcile steps, close steps and generate a title', fakeAsync(() => {
      fixture.componentRef.setInput('luxChatShowMetadata', true);
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.chatInput = 'Frage';
      component.onMessageEntered('Frage');
      stream.next(
        createSse('turn_started', {
          turn_id: 'turn-2',
          timeline_seq: 2,
          input: { message_id: 'm2', content: 'Frage', created_at: new Date().toISOString() }
        })
      );
      stream.next(createSse('content_delta', { turn_id: 'turn-2', step_id: 't1', step_index: 0, delta: 'Antwort' }));
      const finalTurn = createTurn([{ step_type: 'text', step_id: 't1', step_index: 0, text: 'Antwort' }]);
      finalTurn.updated_at = new Date().toISOString();
      stream.next(createSse('done', { turn: finalTurn }));
      fixture.detectChanges();
      tick();

      const assistant = component.luxChatData.messages[2];
      expect(assistant.metadata._expandSteps).toBeFalse();
      expect(assistant.metadata._showSteps).toBeFalse();
      expect(chatService.generateTitleForChat).toHaveBeenCalledWith(undefined, 'chat-1');
      expect(component.luxChatData.title).toBe('Test-Chat');

      stream.complete();
      tick();
      expect(component.canSendMessage()).toBeTrue();
    }));

    it('should expose send constraints for empty, whitespace, oversized and pending messages', fakeAsync(() => {
      expect(component.canSendMessage()).toBeFalse();
      component.chatInput = '   ';
      expect(component.canSendMessage()).toBeFalse();
      component.chatInput = 'x'.repeat(10001);
      expect(component.canSendMessage()).toBeFalse();
      component.chatInput = 'x'.repeat(10000);
      expect(component.canSendMessage()).toBeTrue();

      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      stream = new Subject<LuxSseDto>();
      chatService.postChatMessageStream.and.returnValue(stream.asObservable());
      component.chatInput = 'busy';
      component.onMessageEntered('busy');
      component.chatInput = 'another';
      expect(component.canSendMessage()).toBeFalse();
    }));

    it('should show create and stream errors and lock the chat after failure', fakeAsync(() => {
      spyOn(console, 'error');
      chatService.createNewChat.and.returnValue(throwError(() => new Error('create failed')));
      component.chatInput = 'Question';
      component.onMessageEntered('Question');
      tick();
      expect(snackbar.openText).toHaveBeenCalledWith(
        jasmine.stringMatching(/Fehler beim Erstellen eines Chats: create failed/),
        5000
      );
      component.chatInput = 'Try again';
      expect(component.canSendMessage()).toBeFalse();
    }));

    it('should show streaming errors and lock the chat until recovery', fakeAsync(() => {
      spyOn(console, 'error');
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.onMessageEntered('Question');
      stream.error(new Error('stream failed'));
      tick();

      expect(snackbar.openText).toHaveBeenCalledWith(
        jasmine.stringMatching(/Fehler beim Streamen der Antwort des Chatbots: stream failed/),
        5000
      );
      component.chatInput = 'Try again';
      expect(component.canSendMessage()).toBeFalse();
    }));

    it('should report title-generation errors after a completed response', fakeAsync(() => {
      spyOn(console, 'error');
      chatService.generateTitleForChat.and.returnValue(throwError(() => new Error('title failed')));
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.onMessageEntered('Question');
      stream.next(
        createSse('turn_started', {
          turn_id: 'turn-2',
          timeline_seq: 2,
          input: { message_id: 'm2', content: 'Question', created_at: new Date().toISOString() }
        })
      );
      stream.next(createSse('done', { turn: createTurn([]) }));
      tick();

      expect(snackbar.openText).toHaveBeenCalledWith(
        jasmine.stringMatching(/Fehler beim Generieren eines neuen Chat-Titels: title failed/),
        5000
      );
      component.chatInput = 'Try again';
      expect(component.canSendMessage()).toBeFalse();
    }));

    it('should not request a title when the conversation already exceeds the title-generation window', fakeAsync(() => {
      const previousTurns = Array.from({ length: 4 }, (_, index) =>
        createTurn([{ step_type: 'text', step_id: `text-${index}`, step_index: 0, text: `Answer ${index}` }])
      );
      chatService.getChatById.and.returnValue(of(createTimeline('chat-1', previousTurns)));
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.onMessageEntered('Question');
      stream.next(
        createSse('turn_started', {
          turn_id: 'turn-new',
          timeline_seq: 10,
          input: { message_id: 'm-new', content: 'Question', created_at: new Date().toISOString() }
        })
      );
      stream.next(createSse('done', { turn: createTurn([]) }));
      tick();

      expect(chatService.generateTitleForChat).not.toHaveBeenCalled();
    }));
  });

  describe('history sidebar', () => {
    it('should load chat history, map update dates, and toggle the sidebar', fakeAsync(() => {
      const chats = [createSummary('one', 'One'), createSummary('two', null)];
      chatService.listAllChats.and.returnValue(of(chats));
      component.onOpenLeftSidebarButtonPressed();
      tick();
      fixture.detectChanges();

      expect(chatService.listAllChats).toHaveBeenCalledWith(undefined);
      expect(component.showHistorySidebar).toBeTrue();
      expect(component.isChatListLoading).toBeFalse();
      expect(component.loadedChats?.[0]._time).toEqual(new Date(chats[0].updated_at));
      expect(fixture.debugElement.query(By.css('.lux-chat-ai-sidebar-left-chats-container-item'))).not.toBeNull();

      component.onOpenLeftSidebarButtonPressed();
      tick();
      expect(component.showHistorySidebar).toBeFalse();
      expect(chatService.listAllChats).toHaveBeenCalledTimes(1);
    }));

    it('should handle history loading errors', fakeAsync(() => {
      spyOn(console, 'error');
      chatService.listAllChats.and.returnValue(throwError(() => new Error('history failed')));
      component.onOpenLeftSidebarButtonPressed();
      tick();

      expect(component.isChatListLoading).toBeFalse();
      expect(snackbar.openText).toHaveBeenCalledWith('Error while loading all chats: history failed', 5000);
    }));

    it('should start a new chat and open a selected history item', fakeAsync(() => {
      fixture.componentRef.setInput('luxChatId', 'old-id');
      fixture.detectChanges();
      tick();

      component.onCreateNewChatPressed();
      fixture.detectChanges();
      tick();
      expect(component.luxChatId()).toBeUndefined();
      expect(component.showHistorySidebar).toBeFalse();

      component.onChatHistoryItemClicked(createSummary('selected-id'));
      tick();
      expect(chatService.getChatById).toHaveBeenCalledWith(undefined, 'selected-id');
      expect(component.luxChatId()).toBe('selected-id');
      expect(component.showHistorySidebar).toBeFalse();
    }));
  });

  describe('template and references', () => {
    it('should render the initialized chat and welcome message', () => {
      expect(fixture.debugElement.query(By.directive(LuxChatComponent))).not.toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Hallo, wie kann ich Ihnen weiterhelfen?');
    });

    it('should render the welcome message and conditionally autofocus the input', fakeAsync(() => {
      fixture.componentRef.setInput('luxAutoFocus', true);
      fixture.detectChanges();
      tick();

      expect(fixture.nativeElement.querySelector('lux-textarea-ac[luxAutofocus]')).not.toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Hallo, wie kann ich Ihnen weiterhelfen?');
    }));

    it('should prevent default and avoid forwarding Enter when sending is disabled', () => {
      const event = jasmine.createSpyObj<Event>('KeyboardEvent', ['preventDefault']);
      component.onChatEntered(event);
      component.onChatEnterButtonPressed();
      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should open valid reference URLs in a safe new tab, and ignore invalid URLs', () => {
      const open = spyOn(window, 'open');
      const anchor = document.createElement('a');
      anchor.className = 'lux-chat-ai-content-link';
      anchor.setAttribute('data-source-link', 'https://example.test/path');
      const event = { target: anchor } as unknown as MouseEvent;
      const preventDefault = jasmine.createSpy('preventDefault');
      Object.defineProperty(event, 'preventDefault', { value: preventDefault });

      component.onChatContentReferenceClicked(event);
      expect(preventDefault).toHaveBeenCalled();
      expect(open).toHaveBeenCalledWith('https://example.test/path', '_blank', 'noopener');

      open.calls.reset();
      anchor.setAttribute('data-source-link', 'javascript:alert(1)');
      component.onChatContentReferenceClicked(event);
      expect(open).not.toHaveBeenCalled();
    });

    it('should pass an invalid reference through as a safe placeholder link', fakeAsync(() => {
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      component.onMessageEntered('Question');
      stream.next(
        createSse('turn_started', {
          turn_id: 'turn-2',
          timeline_seq: 2,
          input: { message_id: 'm2', content: 'Question', created_at: '2025-01-01T10:01:00Z' }
        })
      );
      stream.next(createSse('content_delta', { turn_id: 'turn-2', step_id: 't1', step_index: 0, delta: '[ABC-123456]' }));
      fixture.detectChanges();

      const link = fixture.nativeElement.querySelector('a.lux-chat-ai-content-link') as HTMLAnchorElement;
      expect(link).not.toBeNull();
      expect(link.getAttribute('data-source-link')).toBe('#');
      expect(link.textContent).toBe('Invalid Link');
    }));

    it('should ignore clicks that are not on a source link', () => {
      const preventDefault = jasmine.createSpy('preventDefault');
      component.onChatContentReferenceClicked({ target: document.createElement('span'), preventDefault } as unknown as MouseEvent);
      expect(preventDefault).not.toHaveBeenCalled();
    });

    it('should run the complete send path when the child clears its input before emitting', fakeAsync(() => {
      fixture.componentRef.setInput('luxChatId', 'chat-1');
      fixture.detectChanges();
      tick();
      const childChat = component.luxChat()!;
      childChat.chatInput = 'Sent with Enter';

      childChat.onChatEntered(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      tick(2);

      expect(chatService.postChatMessageStream).toHaveBeenCalledWith(undefined, 'Sent with Enter', 'chat-1');
      expect(childChat.chatInput).toBe('');
    }));

    it('should have no automated accessibility violations in its default state', async () => {
      await fixture.whenStable();
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });
  });
});