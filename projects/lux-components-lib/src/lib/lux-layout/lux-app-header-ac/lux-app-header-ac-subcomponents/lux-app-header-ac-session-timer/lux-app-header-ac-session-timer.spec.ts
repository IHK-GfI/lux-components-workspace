import { describe, it, beforeEach, afterEach, expect, vi } from 'vitest';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideLuxTranslocoTesting } from '../../../../../testing/transloco-test.provider';
import { LuxDialogService } from '../../../../lux-popups/lux-dialog/lux-dialog.service';
import { LuxAppHeaderAcSessionTimerComponent } from './lux-app-header-ac-session-timer';
import {
  LuxAppHeaderAcSessionTimerService,
  LuxSessionTimerBroadcastType
} from './lux-app-header-ac-session-timer-service/lux-app-header-ac-session-timer.service';

describe('LuxAppHeaderAcSessionTimerComponent', () => {
  const sessionTimerStorageKey = 'lux-components-session-endtime';
  let component: MockSessionTimerComponent;
  let fixture: ComponentFixture<MockSessionTimerComponent>;
  let timerService: LuxAppHeaderAcSessionTimerService;
  let httpController: HttpTestingController;

  beforeEach(async () => {
    localStorage.removeItem(sessionTimerStorageKey);

    TestBed.configureTestingModule({
      imports: [MockSessionTimerComponent],
      providers: [
        LuxAppHeaderAcSessionTimerService,
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideLuxTranslocoTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MockSessionTimerComponent);
    component = fixture.componentInstance;
    timerService = TestBed.inject(LuxAppHeaderAcSessionTimerService);
    httpController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(async () => {
    if (vi.isFakeTimers()) {
      await vi.runAllTimersAsync();
    }
    vi.useRealTimers();
    localStorage.removeItem(sessionTimerStorageKey);
  });

  it('sollte erstellt werden', async () => {
    expect(component).toBeTruthy();
  });

  it('sollte den Session Timer anzeigen, wenn eine start Zeit gesetzt wurde', async () => {
    expect(fixture.debugElement.query(By.css('lux-button'))).toBeNull();

    timerService.resetTimer(180);
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const timerButton = compiled.querySelector('lux-button');

    expect(timerButton).toBeTruthy();
  });

  it('sollte einen Dialog öffnen, wenn eine start Zeit von unter 2 min gesetzt wurde', async () => {
    vi.spyOn(timerService, 'openDialog').mockReturnValue(undefined);
    timerService.resetTimer(119);
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();

    expect(timerService.openDialog).toHaveBeenCalled();
  });

  it('sollte nach "Angemeldet bleiben" den Dialog beim nächsten Unterschreiten von 2 min erneut öffnen', async () => {
    vi.useFakeTimers();
    timerService.url = '/api/test/extend';
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

    timerService.resetTimer(121);
    await vi.advanceTimersByTimeAsync(1000);
    expect(openDialogSpy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    const dialogRef = dialogSpy.mock.results.at(-1)!.value;
    expect(dialogRef).toBeTruthy();
    dialogRef.componentInstance.extendSession();
    httpController.expectOne('/api/test/extend').flush({});
    await vi.advanceTimersByTimeAsync(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  });

  it('sollte nach dem Schließen innerhalb derselben Warnphase trotz weiterer Timer-Ticks und Requests geschlossen bleiben', async () => {
    vi.useFakeTimers();
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    const dialogRef = dialogSpy.mock.results.at(-1)!.value;
    expect(dialogRef).toBeTruthy();
    dialogRef.closeDialog();
    await vi.advanceTimersByTimeAsync(5000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    timerService.resetTimer(113);
    await vi.advanceTimersByTimeAsync(5000);
    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(5000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
  });

  it('sollte nach einer Verlängerung außerhalb der Warnphase erneut warnen', async () => {
    vi.useFakeTimers();
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.mock.results.at(-1)!.value.closeDialog();
    await vi.advanceTimersByTimeAsync(1000);

    timerService.resetTimer(121);
    await vi.advanceTimersByTimeAsync(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  });

  it('sollte nach einer erfolgreichen Verlängerung auch innerhalb der Warnphase erneut warnen', async () => {
    vi.useFakeTimers();
    timerService.url = '/api/test/extend';
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.mock.results.at(-1)!.value.closeDialog();
    await vi.advanceTimersByTimeAsync(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    timerService.extendSessionTimer()?.subscribe();
    httpController.expectOne('/api/test/extend').flush({});
    await vi.advanceTimersByTimeAsync(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  });

  it('sollte nach einer fehlgeschlagenen Verlängerung geschlossen bleiben', async () => {
    vi.useFakeTimers();
    timerService.url = '/api/test/extend';
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.mock.results.at(-1)!.value.closeDialog();
    await vi.advanceTimersByTimeAsync(1000);

    const errorHandler = vi.fn();
    timerService.extendSessionTimer()?.subscribe({ error: errorHandler });
    httpController.expectOne('/api/test/extend').flush('Error', { status: 500, statusText: 'Error' });
    await vi.advanceTimersByTimeAsync(5000);
    expect(errorHandler).toHaveBeenCalled();
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
  });

  it('sollte bei einem neuen Timer nach dem Löschen wieder warnen', async () => {
    vi.useFakeTimers();
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.mock.results.at(-1)!.value.closeDialog();
    await vi.advanceTimersByTimeAsync(1000);

    timerService.clearTimer();
    await vi.advanceTimersByTimeAsync(100);
    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  });

  it('sollte den nicht verlängerbaren Dialog nach dem Schließen bei weiteren Requests nicht erneut öffnen', async () => {
    vi.useFakeTimers();
    timerService.canExtendSession = false;
    const openDialogSpy = vi.spyOn(timerService, 'openDialog');
    const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');
    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.mock.results.at(-1)!.value.closeDialog('confirmed');
    await vi.advanceTimersByTimeAsync(1000);

    timerService.resetTimer(110);
    await vi.advanceTimersByTimeAsync(5000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    timerService.resetTimer(121);
    await vi.advanceTimersByTimeAsync(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  });

  it('sollte den Session Timer verstecken wenn der Timer zurückgesetzt wird', async () => {
    timerService.resetTimer(180);
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('lux-button')).toBeTruthy();

    timerService.resetTimer(0);
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('lux-button')).toBeNull();
  });

  it('sollte luxTimeoutEvent emittieren wenn der Timer abläuft', async () => {
    let timeoutFired = false;
    timerService.luxTimeoutEvent.subscribe(() => {
      timeoutFired = true;
    });

    timerService.resetTimer(2);
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges(); // Microtasks flushen → endTime = Date.now() + 2000, erste timer(0) Emission
    // toObservable() koppelt das Signal per effect() an ein Observable; effect() läuft erst nach dem
    // aktuellen Change-Detection-Zyklus (nicht synchron), wodurch die interne timer(0, 1000)-Subscription
    // etwas später als beim synchronen Aufruf von resetTimer() startet. Der 1000ms/1ms-Zeitplan hier ist
    // daher mit Sicherheitsmarge versehen, statt exakt auf die interne Taktung zu vertrauen.
    await new Promise((resolve) => setTimeout(resolve, 1300));
    fixture.detectChanges(); // 1s verbleibend → setTimeout(0) wird geplant
    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges(); // setTimeout(0) feuert → timeoutUser()

    expect(timeoutFired).toBe(true);
    expect(timerService.showSessionTimer()).toBe(false);
  });

  it('sollte luxTimeoutEvent emittieren, wenn die Restzeit zwischen zwei Ticks direkt auf 0 springt', async () => {
    vi.useFakeTimers();
    let timeoutCount = 0;
    timerService.luxTimeoutEvent.subscribe(() => timeoutCount++);

    timerService.resetTimer(300);
    await vi.advanceTimersByTimeAsync(100);
    expect(timerService.showSessionTimer()).toBe(true);

    // Simuliert Standby/Hintergrund-Tab: Die Uhr springt über das Ende hinaus
    vi.setSystemTime(Date.now() + 400 * 1000);
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1);

    expect(timeoutCount).toBe(1);
    expect(timerService.showSessionTimer()).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(timeoutCount).toBe(1);
  });

  it('sollte luxTimeoutEvent nicht emittieren, wenn der Timer explizit zurückgesetzt wird', async () => {
    vi.useFakeTimers();
    let timeoutFired = false;
    timerService.luxTimeoutEvent.subscribe(() => (timeoutFired = true));

    timerService.resetTimer(300);
    await vi.advanceTimersByTimeAsync(100);
    timerService.resetTimer(0);
    await vi.advanceTimersByTimeAsync(2000);

    expect(timeoutFired).toBe(false);
  });

  describe('BroadcastChannel Synchronisation', () => {
    let broadcastChannel: BroadcastChannel;

    beforeEach(() => {
      broadcastChannel = (timerService as any).broadcastChannel;
      vi.spyOn(broadcastChannel, 'postMessage').mockReturnValue(undefined);
    });

    it('sollte einen BroadcastChannel erstellt haben', () => {
      expect(broadcastChannel).toBeTruthy();
    });

    it('sollte "dialog-closed" senden wenn timeoutUser aufgerufen wird', async () => {
      timerService.resetTimer(300);
      fixture.detectChanges();

      timerService.timeoutUser();

      expect(broadcastChannel.postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.DECLINED });
    });

    it('sollte "dialog-closed" senden wenn logoutUser aufgerufen wird', async () => {
      timerService.resetTimer(300);
      fixture.detectChanges();

      timerService.logoutUser();

      expect(broadcastChannel.postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.DECLINED });
    });

    it('sollte extendSessionTimer erfolgreich durchführen und Broadcast auslösen', async () => {
      const url = '/api/test/extend';
      timerService.url = url;
      timerService.resetTimer(300);
      fixture.detectChanges();
      (broadcastChannel as any).postMessage.mockClear();

      timerService.extendSessionTimer()?.subscribe();

      const req = httpController.expectOne(url);
      req.flush({});
      fixture.detectChanges();

      // extendSessionTimer sendet broadcast in seinem map() Handler
      expect((broadcastChannel as any).postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.CONFIRMED });
    });

    it('sollte extendSessionTimer mit HTTP-Fehler abfangen', async () => {
      const url = '/api/test/extend';
      timerService.url = url;
      timerService.resetTimer(300);
      fixture.detectChanges();
      let errorCaught = false;

      timerService.extendSessionTimer()?.subscribe({
        error: () => {
          errorCaught = true;
        }
      });

      const req = httpController.expectOne(url);
      req.error(new ProgressEvent('error'));
      fixture.detectChanges();

      expect(errorCaught).toBe(true);
    });

    it('sollte extendSessionTimer undefined zurückgeben wenn canExtendSession false ist', async () => {
      timerService.canExtendSession = false;
      timerService.resetTimer(300);
      fixture.detectChanges();

      const result = timerService.extendSessionTimer();

      expect(result).toBeUndefined();
    });

    it('sollte bei empfangener Nachricht den Dialog-Status zurücksetzen', async () => {
      (timerService as any).dialogIsOpen = true;
      (timerService as any).dialogWasClosed = false;

      (broadcastChannel as any).onmessage({ data: { type: LuxSessionTimerBroadcastType.DECLINED } });

      expect((timerService as any).dialogWasClosed).toBe(true);
      expect((timerService as any).dialogIsOpen).toBe(false);
    });

    it('sollte nach einer bestätigten Verlängerung in einem anderen Tab wieder warnen', async () => {
      vi.useFakeTimers();
      const openDialogSpy = vi.spyOn(timerService, 'openDialog');
      const dialogSpy = vi.spyOn(TestBed.inject(LuxDialogService), 'openComponent');

      timerService.resetTimer(110);
      await vi.advanceTimersByTimeAsync(100);
      expect(openDialogSpy).toHaveBeenCalledTimes(1);
      dialogSpy.mock.results.at(-1)!.value.closeDialog();
      await vi.advanceTimersByTimeAsync(1000);
      expect(openDialogSpy).toHaveBeenCalledTimes(1);

      broadcastChannel.onmessage?.call(
        broadcastChannel,
        new MessageEvent('message', { data: { type: LuxSessionTimerBroadcastType.CONFIRMED } })
      );
      await vi.advanceTimersByTimeAsync(2000);
      expect(openDialogSpy).toHaveBeenCalledTimes(2);
    });

    it('sollte den offenen Dialog mit "dismissed" schließen wenn "dialog-closed" empfangen wird', async () => {
      const mockDialogRef = {
        closeDialog: vi.fn().mockName('dialogRef.closeDialog')
      };
      (timerService as any).currentDialogRef = mockDialogRef;
      (timerService as any).dialogIsOpen = true;

      (broadcastChannel as any).onmessage({ data: { type: LuxSessionTimerBroadcastType.DECLINED } });

      expect(mockDialogRef.closeDialog).toHaveBeenCalledWith('dismissed');
      expect((timerService as any).currentDialogRef).toBeNull();
    });

    it('sollte clearTimer() aufgerufen können um Timer zu löschen', async () => {
      timerService.resetTimer(180);
      await new Promise((resolve) => setTimeout(resolve, 100));
      fixture.detectChanges();
      expect(timerService.showSessionTimer()).toBe(true);

      timerService.clearTimer();
      await new Promise((resolve) => setTimeout(resolve, 100));
      fixture.detectChanges();

      expect(timerService.showSessionTimer()).toBe(false);
      expect((timerService as any).endTime).toBe(0);
    });
  });

  describe('Dialog Events', () => {
    it('sollte bei dialogClosed mit result !== "confirmed" broadcast auslösen', async () => {
      vi.useFakeTimers();
      const broadcastChannel = (timerService as any).broadcastChannel;
      vi.spyOn(broadcastChannel, 'postMessage').mockReturnValue(undefined);
      timerService.resetTimer(119);
      await vi.advanceTimersByTimeAsync(100);
      fixture.detectChanges();
      (broadcastChannel as any).postMessage.mockClear();

      const dialogRef = (timerService as any).currentDialogRef;
      expect(dialogRef).toBeTruthy();
      dialogRef.closeDialog('dismissed');
      await vi.advanceTimersByTimeAsync(1000);

      expect((broadcastChannel as any).postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.DECLINED });
    });

    it('sollte openNotExtendableDialog mit setNotExtendableDialog aufrufen', async () => {
      timerService.canExtendSession = false;
      vi.spyOn(timerService, 'openNotExtendableDialog');

      timerService.resetTimer(119);
      await new Promise((resolve) => setTimeout(resolve, 100));
      fixture.detectChanges();

      expect(timerService.openNotExtendableDialog).toHaveBeenCalled();
    });
  });
});

@Component({
  template: ` <lux-app-header-ac-session-timer /> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxAppHeaderAcSessionTimerComponent]
})
class MockSessionTimerComponent {}
