import { Component } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { LuxA11yTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../src/testing/transloco-test.provider';
import { LuxChatComponent } from './lux-chat.component';
import { LuxChatData } from './lux-chat-data';
import { LuxChatMessageData } from './lux-chat-message-data';
import { LuxChatActionComponent } from './lux-chat-subcomponents/lux-chat-action.component';
import { LuxChatEntryComponent } from './lux-chat-subcomponents/lux-chat-entry.component';
import { LuxChatHeaderComponent } from './lux-chat-subcomponents/lux-chat-header.component';
import { LuxChatSidebarLeftComponent } from './lux-chat-subcomponents/lux-chat-sidebar-left.component';

function createMessage(user: string, content: string, time: Date): LuxChatMessageData {
  return new LuxChatMessageData(user, content, time);
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

@Component({
  standalone: true,
  imports: [
    LuxChatComponent,
    LuxChatHeaderComponent,
    LuxChatEntryComponent,
    LuxChatActionComponent,
    LuxChatSidebarLeftComponent
  ],
  template: `
    <lux-chat [luxChatData]="chatData" luxChatUserName="User1" [luxAutoFocus]="autoFocus">
      <lux-chat-header>
        <ng-template><span class="custom-chat-header">Custom header</span></ng-template>
      </lux-chat-header>
      <lux-chat-entry>
        <ng-template let-item><span class="custom-chat-entry">{{ item.content }} (custom)</span></ng-template>
      </lux-chat-entry>
      <lux-chat-action>
        <ng-template><button class="custom-chat-action">Custom action</button></ng-template>
      </lux-chat-action>
      <lux-chat-sidebar-left>
        <ng-template><span class="custom-chat-sidebar">Custom sidebar</span></ng-template>
      </lux-chat-sidebar-left>
    </lux-chat>
  `
})
class LuxChatProjectionHostComponent {
  public chatData = new LuxChatData('Projected chat', new Date(), [createMessage('User1', 'Projected message', new Date())]);
  public autoFocus = false;
}

describe('LuxChatComponent', () => {
  let component: LuxChatComponent;
  let fixture: ComponentFixture<LuxChatComponent>;

  beforeAll(() => LuxA11yTestHelper.addA11yMatchers());

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LuxChatComponent, LuxChatProjectionHostComponent],
      providers: [provideLuxTranslocoTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(LuxChatComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('sollte erstellt werden', () => {
    expect(component).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // luxChatData
  // ---------------------------------------------------------------------------
  describe('luxChatData', () => {
    it('sollte den Nachrichteninhalt rendern', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Hallo Welt', now));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.detectChanges();
      tick();

      const entries = fixture.debugElement.queryAll(By.css('.lux-chat-entry-card p'));
      expect(entries.length).toBe(1);
      expect(entries[0].nativeElement.textContent.trim()).toBe('Hallo Welt');
    }));

    it('sollte mehrere Nachrichten rendern', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste Nachricht', now));
      luxChatData.messages.push(createMessage('User2', 'Zweite Nachricht', addMinutes(now, 1)));
      luxChatData.messages.push(createMessage('User1', 'Dritte Nachricht', addMinutes(now, 2)));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.detectChanges();
      tick();

      const entries = fixture.debugElement.queryAll(By.css('.lux-chat-entry-card p'));
      expect(entries.length).toBe(3);
    }));

    it('sollte _isUser=true für Nachrichten des aktuellen Benutzers setzen', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      const msg = createMessage('MaxMustermann', 'Hallo', now);
      luxChatData.messages.push(msg);

      fixture.componentRef.setInput('luxChatUserName', 'MaxMustermann');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      expect(msg.metadata['_isUser']).toBeTrue();
    }));

    it('sollte _isUser=false für Nachrichten anderer Benutzer setzen', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      const msg = createMessage('AndereUser', 'Hallo', now);
      luxChatData.messages.push(msg);

      fixture.componentRef.setInput('luxChatUserName', 'MaxMustermann');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      expect(msg.metadata['_isUser']).toBeFalse();
    }));

    it('sollte _isUser für Nachrichten setzen, die über addMessage hinzugefügt wurden', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);

      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const msg = createMessage('User1', 'Neue Nachricht', now);
      luxChatData.addMessage(msg);
      fixture.detectChanges();
      tick();

      expect(msg.metadata['_isUser']).toBeTrue();
    }));

    it('sollte neu hinzugefügte Nachrichten rendern und ihre Zeittrenner aktualisieren', fakeAsync(() => {
      const firstTime = new Date(2025, 0, 1, 10, 0);
      const luxChatData = new LuxChatData('Test', firstTime, [createMessage('User1', 'Erste', firstTime)]);
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const nextDay = addDays(firstTime, 1);
      const addedMessage = createMessage('User2', 'Nachricht am Folgetag', nextDay);
      luxChatData.addMessage(addedMessage);
      fixture.detectChanges();
      tick();

      expect(fixture.debugElement.queryAll(By.css('.lux-chat-entry-card p')).length).toBe(2);
      expect(addedMessage.metadata['_isUser']).toBeFalse();
      expect(addedMessage.metadata['_showDateSplit']).toBeTrue();
      expect(addedMessage.metadata['_showEntryHeaderTime']).toBeTrue();
    }));

    it('sollte nach einem Datenwechsel nicht mehr auf Nachrichten des alten Chats reagieren', fakeAsync(() => {
      const oldChat = new LuxChatData('Alt', new Date());
      const newChat = new LuxChatData('Neu', new Date());
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.componentRef.setInput('luxChatData', oldChat);
      fixture.detectChanges();
      fixture.componentRef.setInput('luxChatData', newChat);
      fixture.detectChanges();
      const message = createMessage('User1', 'Alt', new Date());
      oldChat.addMessage(message);
      expect(message.metadata['_isUser']).toBeUndefined();
      tick();
    }));

    it('sollte eigene Nachrichten auf der rechten Seite rendern', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('MaxMustermann', 'Eigene Nachricht', now));

      fixture.componentRef.setInput('luxChatUserName', 'MaxMustermann');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const container = fixture.debugElement.query(By.css('.lux-chat-entry-container'));
      expect(container.classes['lux-chat-entry-container-right']).toBeTrue();
      expect(container.classes['lux-chat-entry-container-left']).toBeFalsy();
    }));

    it('sollte Nachrichten anderer Benutzer auf der linken Seite rendern', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('AndereUser', 'Fremde Nachricht', now));

      fixture.componentRef.setInput('luxChatUserName', 'MaxMustermann');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const container = fixture.debugElement.query(By.css('.lux-chat-entry-container'));
      expect(container.classes['lux-chat-entry-container-left']).toBeTrue();
      expect(container.classes['lux-chat-entry-container-right']).toBeFalsy();
    }));

    it('sollte einen Datumstrenner für Nachrichten von verschiedenen Tagen anzeigen', fakeAsync(() => {
      const today = new Date();
      const yesterday = addDays(today, -1);
      const luxChatData = new LuxChatData('Test', today);
      luxChatData.messages.push(createMessage('User1', 'Gestern', yesterday));
      luxChatData.messages.push(createMessage('User1', 'Heute', today));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.detectChanges();
      tick();

      const dateSplits = fixture.debugElement.queryAll(By.css('.lux-chat-entry-date-split'));
      expect(dateSplits.length).toBe(2);
    }));

    it('sollte keinen doppelten Datumstrenner für Nachrichten desselben Tages anzeigen', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User1', 'Zweite', addMinutes(now, 5)));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.detectChanges();
      tick();

      const dateSplits = fixture.debugElement.queryAll(By.css('.lux-chat-entry-date-split'));
      expect(dateSplits.length).toBe(1);
    }));
  });

  // ---------------------------------------------------------------------------
  // Content projection and input template
  // ---------------------------------------------------------------------------
  describe('Content projection and input template', () => {
    it('sollte alle projektierten Chat-Bereiche anstelle der Standardvorlagen rendern', fakeAsync(() => {
      const projectionFixture = TestBed.createComponent(LuxChatProjectionHostComponent);
      projectionFixture.detectChanges();
      tick();

      const element = projectionFixture.nativeElement as HTMLElement;
      expect(element.querySelector('.custom-chat-header')?.textContent?.trim()).toBe('Custom header');
      expect(element.querySelector('.custom-chat-entry')?.textContent?.trim()).toBe('Projected message (custom)');
      expect(element.querySelector('.custom-chat-action')?.textContent?.trim()).toBe('Custom action');
      expect(element.querySelector('.custom-chat-sidebar')?.textContent?.trim()).toBe('Custom sidebar');
      expect(element.querySelector('.lux-chat-header-title')).toBeNull();
      expect(element.querySelector('.lux-chat-entry-card-default-text')).toBeNull();
      projectionFixture.destroy();
    }));

    it('sollte das Autofokus-Attribut nur bei aktiviertem luxAutoFocus rendern', fakeAsync(() => {
      fixture.detectChanges();
      tick();
      expect(fixture.nativeElement.querySelector('lux-textarea-ac[luxAutofocus]')).toBeNull();

      fixture.componentRef.setInput('luxAutoFocus', true);
      fixture.detectChanges();
      tick();
      expect(fixture.nativeElement.querySelector('lux-textarea-ac[luxAutofocus]')).not.toBeNull();
    }));

    it('sollte im Standardlayout keine Accessibility-Verstöße haben', async () => {
      const now = new Date();
      fixture.componentRef.setInput(
        'luxChatData',
        new LuxChatData('Accessibility test', now, [createMessage('User1', 'Accessible message', now)])
      );
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.detectChanges();
      await fixture.whenStable();

      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });
  });

  // ---------------------------------------------------------------------------
  // Scroll behavior
  // ---------------------------------------------------------------------------
  describe('Scroll behavior', () => {
    it('sollte beim Laden im bottom-Modus zum Ende scrollen', fakeAsync(() => {
      const scrollToBottom = spyOn(component, 'scrollToBottom');
      fixture.componentRef.setInput('luxChatData', new LuxChatData('Test', new Date()));
      fixture.detectChanges();
      tick();

      expect(scrollToBottom).toHaveBeenCalled();
    }));

    it('sollte beim Senden im bottom-Modus zum Ende scrollen', fakeAsync(() => {
      const scrollTo = spyOn(component.chatBase()!.nativeElement, 'scrollTo');
      component.onChatEnterButtonPressed();
      tick(2);

      expect(scrollTo).toHaveBeenCalledWith({
        top: component.chatBase()!.nativeElement.scrollHeight - component.chatBase()!.nativeElement.clientHeight,
        left: 0
      });
    }));

    it('sollte im noscroll-Modus weder beim Laden noch beim Senden scrollen', fakeAsync(() => {
      const scrollToBottom = spyOn(component, 'scrollToBottom');
      fixture.componentRef.setInput('luxScrollMode', 'noscroll');
      fixture.componentRef.setInput('luxChatData', new LuxChatData('Test', new Date()));
      fixture.detectChanges();
      tick();

      component.onChatEnterButtonPressed();
      tick(2);

      expect(scrollToBottom).not.toHaveBeenCalled();
    }));

    it('sollte im anchor-last-message-Modus einen Scroll-Spacer rendern', fakeAsync(() => {
      fixture.componentRef.setInput('luxScrollMode', 'anchor-last-message');
      fixture.detectChanges();
      tick();

      expect(fixture.debugElement.query(By.css('.lux-chat-scroll-spacer'))).not.toBeNull();
      expect(component.scrollSpacerHeight()).toBe(0);
    }));

    it('sollte im anchor-last-message-Modus den Spacer anhand der letzten Nachricht berechnen', async () => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now, [createMessage('User1', 'Nachricht', now)]);
      fixture.componentRef.setInput('luxScrollMode', 'anchor-last-message');
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      await fixture.whenStable();

      const chatBase = fixture.debugElement.query(By.css('.lux-chat-base')).nativeElement as HTMLElement;
      const lastMessage = fixture.debugElement.query(By.css('.lux-chat-entry-container-right')).nativeElement as HTMLElement;
      const spacer = fixture.debugElement.query(By.css('.lux-chat-scroll-spacer')).nativeElement as HTMLElement;
      Object.defineProperty(chatBase, 'clientHeight', { configurable: true, value: 200 });
      spyOn(chatBase, 'getBoundingClientRect').and.returnValue({ top: 100 } as DOMRect);
      spyOn(lastMessage, 'getBoundingClientRect').and.returnValue({ top: 120 } as DOMRect);
      spyOn(spacer, 'getBoundingClientRect').and.returnValue({ top: 150 } as DOMRect);

      luxChatData.addMessage(createMessage('User2', 'Neue Nachricht', addMinutes(now, 1)));
      fixture.detectChanges();
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

      expect(component.scrollSpacerHeight()).toBe(170);
    });

    it('sollte eine neu hinzugefügte eigene Nachricht im anchor-last-message-Modus nach oben scrollen', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now, [createMessage('User1', 'Erste Nachricht', now)]);
      fixture.componentRef.setInput('luxScrollMode', 'anchor-last-message');
      fixture.componentRef.setInput('luxChatUserName', 'User1');
      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick(20);

      const chatBase = fixture.debugElement.query(By.css('.lux-chat-base')).nativeElement as HTMLElement;
      const spacer = fixture.debugElement.query(By.css('.lux-chat-scroll-spacer')).nativeElement as HTMLElement;
      const scrollTo = spyOn(chatBase, 'scrollTo');
      spyOn(chatBase, 'getBoundingClientRect').and.returnValue({ top: 100 } as DOMRect);
      Object.defineProperty(chatBase, 'clientHeight', { configurable: true, value: 200 });

      component.onChatEnterButtonPressed();
      const addedMessage = createMessage('User1', 'Gesendete Nachricht', addMinutes(now, 1));
      luxChatData.addMessage(addedMessage);
      fixture.detectChanges();
      const lastMessage = fixture.debugElement.queryAll(By.css('.lux-chat-entry-container-right')).pop()
        ?.nativeElement as HTMLElement;
      spyOn(lastMessage, 'getBoundingClientRect').and.returnValue({ top: 150 } as DOMRect);
      spyOn(spacer, 'getBoundingClientRect').and.returnValue({ top: 180 } as DOMRect);
      tick(20);

      expect(scrollTo).toHaveBeenCalled();
      expect(component.scrollSpacerHeight()).toBeGreaterThan(0);
    }));
  });

  // ---------------------------------------------------------------------------
  // chatPopupMode
  // ---------------------------------------------------------------------------
  describe('chatPopupMode', () => {
    it('sollte keine Header-Buttons rendern, wenn der Input false ist', fakeAsync(() => {
      fixture.componentRef.setInput('chatPopupMode', false);
      fixture.detectChanges();
      tick();

      const buttons = fixture.debugElement.queryAll(By.css('.lux-chat-header lux-button'));
      expect(buttons.length).toBe(0);
    }));

    it('sollte beide Buttons rendern, wenn der Inputs true ist', fakeAsync(() => {
      fixture.componentRef.setInput('chatPopupMode', true);
      fixture.detectChanges();
      tick();

      const buttons = fixture.debugElement.queryAll(By.css('.lux-chat-header lux-button'));
      expect(buttons.length).toBe(2);
    }));
  });

  // ---------------------------------------------------------------------------
  // onFullscreenChatClicked
  // ---------------------------------------------------------------------------
  describe('onFullscreenChatClicked', () => {
    it('sollte _chatFullscreen von false auf true umschalten', fakeAsync(() => {
      expect(component._chatFullscreen).toBeFalse();
      component.onFullscreenChatClicked();
      tick();
      expect(component._chatFullscreen).toBeTrue();
    }));

    it('sollte _chatFullscreen beim zweiten Aufruf wieder auf false setzen', fakeAsync(() => {
      component.onFullscreenChatClicked();
      tick();
      component.onFullscreenChatClicked();
      tick();
      expect(component._chatFullscreen).toBeFalse();
    }));

    it('sollte chatFullscreen mit dem neuen Wert emittieren', fakeAsync(() => {
      const emittedValues: boolean[] = [];
      component.chatFullscreen.subscribe((val: boolean) => emittedValues.push(val));

      component.onFullscreenChatClicked();
      tick();
      expect(emittedValues).toEqual([true]);

      component.onFullscreenChatClicked();
      tick();
      expect(emittedValues).toEqual([true, false]);
    }));
  });

  // ---------------------------------------------------------------------------
  // onCloseChatClicked
  // ---------------------------------------------------------------------------
  describe('onCloseChatClicked', () => {
    it('sollte chatClose emittieren', () => {
      let emitted = false;
      component.chatClose.subscribe(() => (emitted = true));

      component.onCloseChatClicked();

      expect(emitted).toBeTrue();
    });
  });

  // ---------------------------------------------------------------------------
  // onChatEntered
  // ---------------------------------------------------------------------------
  describe('onChatEntered', () => {
    it('sollte preventDefault auf dem übergebenen Event aufrufen', fakeAsync(() => {
      component.chatInput = 'Test';
      const mockEvent = { preventDefault: jasmine.createSpy('preventDefault') } as unknown as Event;

      component.onChatEntered(mockEvent);
      tick(2);

      expect(mockEvent.preventDefault).toHaveBeenCalled();
    }));

    it('sollte luxChatOutput mit dem aktuellen chatInput-Wert emittieren', fakeAsync(() => {
      let emittedValue = '';
      component.luxChatOutput.subscribe((val: string) => (emittedValue = val));
      component.chatInput = 'Meine Nachricht';
      const mockEvent = { preventDefault: jasmine.createSpy() } as unknown as Event;

      component.onChatEntered(mockEvent);
      tick(2);

      expect(emittedValue).toBe('Meine Nachricht');
    }));

    it('sollte chatInput nach dem Senden auf eine leere Zeichenkette zurücksetzen', fakeAsync(() => {
      component.chatInput = 'Zu sendender Text';
      const mockEvent = { preventDefault: jasmine.createSpy() } as unknown as Event;

      component.onChatEntered(mockEvent);
      tick(2);

      expect(component.chatInput).toBe('');
    }));

    it('sollte Enter am Eingabefeld als Senden verarbeiten', fakeAsync(() => {
      const emittedValues: string[] = [];
      component.luxChatOutput.subscribe((value) => emittedValues.push(value));
      component.chatInput = 'Per Enter gesendet';
      const input = fixture.debugElement.query(By.css('lux-textarea-ac')).nativeElement as HTMLElement;
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      tick(2);

      expect(event.defaultPrevented).toBeTrue();
      expect(emittedValues).toEqual(['Per Enter gesendet']);
      expect(component.chatInput).toBe('');
    }));

    it('sollte den Senden-Button nach Eingabe rendern und beim Klick senden', fakeAsync(() => {
      const emittedValues: string[] = [];
      component.luxChatOutput.subscribe((value) => emittedValues.push(value));
      component.chatInput = 'Per Button gesendet';
      fixture.detectChanges();
      tick();

      const sendButton = fixture.debugElement.query(By.css('.lux-chat-action-send'));
      expect(sendButton).not.toBeNull();
      sendButton.triggerEventHandler('luxClicked');
      tick(2);

      expect(emittedValues).toEqual(['Per Button gesendet']);
      expect(component.chatInput).toBe('');
    }));
  });

  // ---------------------------------------------------------------------------
  // checkShowDateSplit
  // ---------------------------------------------------------------------------
  describe('checkShowDateSplit', () => {
    it('sollte true für Index 0 (erste Nachricht) zurückgeben', () => {
      const msg = createMessage('User1', 'hi', new Date());
      expect(component.checkShowDateSplit(msg, 0)).toBeTrue();
    });

    it('sollte true zurückgeben, wenn keine vorherige Nachricht verfügbar ist', () => {
      const msg = createMessage('User1', 'hi', new Date());
      expect(component.checkShowDateSplit(msg, 1)).toBeTrue();
    });

    it('sollte true zurückgeben, wenn die vorherige Nachricht von einem anderen Tag stammt', fakeAsync(() => {
      const today = new Date();
      const yesterday = addDays(today, -1);
      const luxChatData = new LuxChatData('Test', today);
      luxChatData.messages.push(createMessage('User1', 'Gestern', yesterday));
      luxChatData.messages.push(createMessage('User1', 'Heute', today));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const todayMsg = luxChatData.messages[1];
      expect(component.checkShowDateSplit(todayMsg, 1)).toBeTrue();
    }));

    it('sollte false zurückgeben, wenn die vorherige Nachricht vom gleichen Tag stammt', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User1', 'Zweite', addMinutes(now, 5)));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const secondMsg = luxChatData.messages[1];
      expect(component.checkShowDateSplit(secondMsg, 1)).toBeFalse();
    }));
  });

  // ---------------------------------------------------------------------------
  // checkShowEntryHeaderTime
  // ---------------------------------------------------------------------------
  describe('checkShowEntryHeaderTime', () => {
    it('sollte true für Index 0 (erste Nachricht) zurückgeben', () => {
      const msg = createMessage('User1', 'hi', new Date());
      expect(component.checkShowEntryHeaderTime(msg, 0)).toBeTrue();
    });

    it('sollte true zurückgeben, wenn keine vorherige Nachricht verfügbar ist', () => {
      const msg = createMessage('User1', 'hi', new Date());
      expect(component.checkShowEntryHeaderTime(msg, 1)).toBeTrue();
    });

    it('sollte true zurückgeben, wenn der Zeitunterschied größer als 10 Minuten ist', fakeAsync(() => {
      const now = new Date();
      const elevenMinutesLater = addMinutes(now, 11);
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User1', 'Zweite', elevenMinutesLater));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const secondMsg = luxChatData.messages[1];
      expect(component.checkShowEntryHeaderTime(secondMsg, 1)).toBeTrue();
    }));

    it('sollte true zurückgeben, wenn sich der Absender wechselt (innerhalb von 10 Minuten)', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User2', 'Zweite', addMinutes(now, 1)));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const secondMsg = luxChatData.messages[1];
      expect(component.checkShowEntryHeaderTime(secondMsg, 1)).toBeTrue();
    }));

    it('sollte false zurückgeben, wenn derselbe Benutzer innerhalb von 10 Minuten schreibt', fakeAsync(() => {
      const now = new Date();
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User1', 'Zweite', addMinutes(now, 5)));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const secondMsg = luxChatData.messages[1];
      expect(component.checkShowEntryHeaderTime(secondMsg, 1)).toBeFalse();
    }));

    it('sollte false zurückgeben, genau an der 10-Minuten-Grenze', fakeAsync(() => {
      const now = new Date();
      const exactlyTenMinutesLater = addMinutes(now, 10);
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User1', 'Zweite', exactlyTenMinutesLater));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      expect(component.checkShowEntryHeaderTime(luxChatData.messages[1], 1)).toBeFalse();
    }));

    it('sollte true zurückgeben, eine Millisekunde nach der 10-Minuten-Grenze', fakeAsync(() => {
      const now = new Date();
      const tenMinutesOneMsLater = new Date(now.getTime() + 10 * 60 * 1000 + 1);
      const luxChatData = new LuxChatData('Test', now);
      luxChatData.messages.push(createMessage('User1', 'Erste', now));
      luxChatData.messages.push(createMessage('User1', 'Zweite', tenMinutesOneMsLater));

      fixture.componentRef.setInput('luxChatData', luxChatData);
      fixture.detectChanges();
      tick();

      const secondMsg = luxChatData.messages[1];
      expect(component.checkShowEntryHeaderTime(secondMsg, 1)).toBeTrue();
    }));
  });

  // ---------------------------------------------------------------------------
  // locale
  // ---------------------------------------------------------------------------
  describe('locale', () => {
    it('sollte locale für Deutsch und nicht zugeordnete Sprachen korrekt setzen', fakeAsync(() => {
      const translocoService = TestBed.inject(TranslocoService);
      translocoService.setActiveLang('de');
      tick();
      expect(component.locale).toBe('de-DE');

      translocoService.setActiveLang('es-ES');
      tick();
      expect(component.locale).toBe('es-ES');
    }));

    it('sollte locale auf "en-US" aktualisieren, wenn die Sprache auf "en" wechselt', fakeAsync(() => {
      const translocoService = TestBed.inject(TranslocoService);
      translocoService.setActiveLang('en');
      tick();

      expect(component.locale).toBe('en-US');
    }));

    it('sollte locale auf "fr-FR" aktualisieren, wenn die Sprache auf "fr" wechselt', fakeAsync(() => {
      const translocoService = TestBed.inject(TranslocoService);
      translocoService.setActiveLang('fr');
      tick();

      expect(component.locale).toBe('fr-FR');
    }));
  });
});
