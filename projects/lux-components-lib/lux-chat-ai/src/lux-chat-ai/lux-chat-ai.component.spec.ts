import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { LuxSnackbarService } from '@ihk-gfi/lux-components';
import { LuxA11yTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { of, Subject, throwError } from 'rxjs';
import { provideLuxTranslocoTesting } from '../../../src/testing/transloco-test.provider';
import { LuxChatAiComponent } from './lux-chat-ai.component';
import { LuxChatAiContextUsageDto, LuxChatAiDataDto, LuxChatAiStreamEvent, LuxChatAiTurnDto } from './lux-chat-ai-data.dto';
import { LuxChatAiService } from './lux-chat-ai-api-connection/service/lux-chat-ai.service';

const time = '2026-01-01T00:00:00Z';

function page(chatId: string, items: LuxChatAiDataDto['items'] = []): LuxChatAiDataDto {
  return { chat_id: chatId, title: 'Test', created_at: time, updated_at: time, items, has_more: false, next_cursor: null };
}

function turn(status = 'completed'): LuxChatAiTurnDto {
  return {
    item_type: 'turn',
    turn_id: 'turn-1',
    timeline_seq: 1,
    status,
    input: { message_id: 'message-1', content: 'Hallo', created_at: time },
    steps: [{ step_type: 'text', step_id: 'text-1', step_index: 0, text: 'Final' }],
    sources: [],
    usage: null,
    elicitation: null,
    created_at: time,
    updated_at: time
  };
}

function event(type: string, payload: unknown): LuxChatAiStreamEvent {
  return { type, data: JSON.stringify(payload), payload };
}

describe('LuxChatAiComponent', () => {
  let fixture: ComponentFixture<LuxChatAiComponent>;
  let component: LuxChatAiComponent;
  let stream: Subject<LuxChatAiStreamEvent>;
  let service: jasmine.SpyObj<LuxChatAiService>;
  let snackbar: jasmine.SpyObj<LuxSnackbarService>;
  let currentPage: LuxChatAiDataDto;
  const context: LuxChatAiContextUsageDto = {
    context_tokens: null,
    max_context_tokens: null,
    utilization: null,
    model: null,
    measured_at: null,
    source: 'unknown',
    stale: false,
    compaction: { threshold: null, count: 0, last_at: null }
  };

  beforeAll(() => LuxA11yTestHelper.addA11yMatchers());

  beforeEach(async () => {
    stream = new Subject<LuxChatAiStreamEvent>();
    currentPage = page('chat-1');
    service = jasmine.createSpyObj<LuxChatAiService>('LuxChatAiService', [
      'getChatById',
      'getChatContext',
      'postChatMessageStream',
      'generateTitleForChat',
      'createNewChat'
    ]);
    snackbar = jasmine.createSpyObj<LuxSnackbarService>('LuxSnackbarService', ['openText']);
    service.getChatById.and.callFake((_url, chatId) => of(chatId === 'chat-1' ? currentPage : page(chatId)));
    service.getChatContext.and.returnValue(of(context));
    service.postChatMessageStream.and.callFake(() => stream);
    await TestBed.configureTestingModule({
      imports: [LuxChatAiComponent],
      providers: [
        provideLuxTranslocoTesting(),
        { provide: LuxChatAiService, useValue: service },
        { provide: LuxSnackbarService, useValue: snackbar }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(LuxChatAiComponent);
    fixture.componentRef.setInput('luxChatId', 'chat-1');
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('ersetzt die Live-Antwort durch den finalen Turn und lädt dieselbe Darstellung', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    const snapshot = turn();
    stream.next(event('turn_started', { turn_id: snapshot.turn_id, timeline_seq: 1, input: snapshot.input }));
    stream.next(event('content_delta', { turn_id: snapshot.turn_id, step_id: 'text-1', step_index: 0, delta: 'Live' }));
    expect(component.luxChatData.messages[2].content).toBe('Live');
    stream.next(event('done', { turn: snapshot }));
    stream.complete();
    expect(component.luxChatData.messages[2].content).toBe('Final');
    expect(component.isTurnRunning).toBeFalse();
    currentPage = page('chat-1', [snapshot]);
    component.luxChatId.set('chat-2');
    fixture.detectChanges();
    component.luxChatId.set('chat-1');
    fixture.detectChanges();
    expect(component.luxChatData.messages.map((message) => message.content)).toEqual([
      component.luxStandardWelcomeMessage(),
      'Hallo',
      'Final'
    ]);
    tick(10);
  }));

  it('behält bei TURN_ACTIVE den Sperrzustand nach Stream-Ende', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    stream.next(event('error', { code: 'TURN_ACTIVE', message: 'Aktiv', turn_id: null }));
    stream.complete();
    expect(component.isTurnRunning).toBeTrue();
    expect(snackbar.openText).toHaveBeenCalledTimes(1);
    currentPage = page('chat-1');
    tick(4000);
    expect(component.isTurnRunning).toBeFalse();
    expect(component.luxChatData.messages.some((message) => message.metadata['_retryAvailable'])).toBeTrue();
    tick(10);
  }));

  it('gleicht eine bekannte Turn-ID beim Recovery ohne doppelte Eingabe ab', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    const runningTurn = turn('running');
    stream.next(event('turn_started', { turn_id: runningTurn.turn_id, timeline_seq: 1, input: runningTurn.input }));
    currentPage = page('chat-1', [runningTurn]);
    stream.complete();
    expect(component.luxChatData.messages.filter((message) => message.content === 'Hallo').length).toBe(1);
    currentPage = page('chat-1', [turn()]);
    tick(4000);
    expect(component.luxChatData.messages.filter((message) => message.content === 'Hallo').length).toBe(1);
    expect(component.isTurnRunning).toBeFalse();
    tick(10);
  }));

  it('verwirft spätere Events eines beim Chat-Wechsel abgebrochenen Streams', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    component.luxChatId.set('chat-2');
    fixture.detectChanges();
    stream.next(event('turn_started', { turn_id: 'turn-1', timeline_seq: 1, input: turn().input }));
    expect(component.luxChatData.metadata.chat_id).toBe('chat-2');
    expect(component.luxChatData.messages.length).toBe(1);
    component.luxChatId.set('chat-1');
    fixture.detectChanges();
    expect(component.luxChatData.messages.some((message) => message.content === 'Hallo')).toBeTrue();
    tick(10);
  }));

  it('verwendet beim Retry dieselbe Client-Nachrichten-ID', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    const firstId = service.postChatMessageStream.calls.mostRecent().args[3];
    stream.next(event('error', { code: 'AGENT_ERROR', message: 'Fehler', turn_id: null }));
    stream.complete();
    stream = new Subject<LuxChatAiStreamEvent>();
    component.retryLastMessage();
    expect(service.postChatMessageStream.calls.count()).toBe(2);
    expect(service.postChatMessageStream.calls.mostRecent().args[3]).toBe(firstId);
    tick(10);
  }));

  it('behält einen Entwurf beim gesperrten Senden', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    component.chatInput = 'Entwurf';
    const keyboardEvent = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    component.onChatEntered(keyboardEvent);
    expect(keyboardEvent.defaultPrevented).toBeTrue();
    expect(component.chatInput).toBe('Entwurf');
    tick(10);
  }));

  it('aktualisiert Quellenreferenzen, wenn Quellen nach dem Text eintreffen', fakeAsync(() => {
    component.onMessageEntered('Hallo');
    stream.next(event('turn_started', { turn_id: 'turn-1', timeline_seq: 1, input: turn().input }));
    stream.next(event('content_delta', { turn_id: 'turn-1', step_id: 'text-1', step_index: 0, delta: '[TES-100001]' }));
    stream.next(
      event('tool_result', {
        turn_id: 'turn-1',
        step_type: 'tool_result',
        step_id: 'result',
        step_index: 1,
        tool_call_id: 'tool',
        status: 'ok',
        origin: 'tool',
        source_ids: ['source'],
        sources: [
          {
            source_id: 'source',
            title: 'Quelle',
            content: '',
            reference_code: '[TES-100001]',
            link: 'https://example.org/',
            link_label: 'Referenz'
          }
        ]
      })
    );
    fixture.detectChanges();
    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a.lux-chat-ai-content-link');
    expect(link?.textContent).toBe('Referenz');
    expect(link?.getAttribute('data-source-link')).toBe('https://example.org/');
    const open = spyOn(window, 'open');
    link?.click();
    expect(open).toHaveBeenCalledWith('https://example.org/', '_blank', 'noopener');
    tick(10);
  }));

  it('ignoriert verspätete Antworten eines zuvor ausgewählten Chats', fakeAsync(() => {
    const delayedPage = new Subject<LuxChatAiDataDto>();
    service.getChatById.and.callFake((_url, chatId) => (chatId === 'chat-2' ? delayedPage : of(page(chatId))));
    component.luxChatId.set('chat-2');
    fixture.detectChanges();
    component.luxChatId.set('chat-3');
    fixture.detectChanges();
    delayedPage.next(page('chat-2'));
    delayedPage.complete();
    expect(component.luxChatData.metadata.chat_id).toBe('chat-3');
    tick(10);
  }));

  it('behält die Eingabe bei einem ungültigen done-Ereignis für den Retry', fakeAsync(() => {
    spyOn(console, 'error');
    component.onMessageEntered('Hallo');
    stream.next(event('turn_started', { turn_id: 'turn-1', timeline_seq: 1, input: turn().input }));
    stream.next(event('done', {}));
    expect(component.luxChatData.messages.some((message) => message.content === 'Hallo' && message.metadata['_retryAvailable'])).toBeTrue();
    expect(component.isTurnRunning).toBeFalse();
    expect(snackbar.openText).toHaveBeenCalled();
    tick(10);
  }));

  it('behält die Eingabe, wenn das Erstellen eines Chats fehlschlägt', fakeAsync(() => {
    spyOn(console, 'error');
    component.luxChatId.set(undefined);
    fixture.detectChanges();
    service.createNewChat.and.returnValue(throwError(() => new Error('Nicht erreichbar')));
    component.onMessageEntered('Hallo');
    expect(component.luxChatData.messages.some((message) => message.content === 'Hallo' && message.metadata['_retryAvailable'])).toBeTrue();
    expect(component.isLoading).toBeFalse();
    tick(10);
  }));

  it('zeigt im Ruhezustand keine automatisiert erkennbaren Barrierefreiheitsfehler', async () => {
    component.chatInput = 'Entwurf';
    fixture.detectChanges();
    await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
  });
});
