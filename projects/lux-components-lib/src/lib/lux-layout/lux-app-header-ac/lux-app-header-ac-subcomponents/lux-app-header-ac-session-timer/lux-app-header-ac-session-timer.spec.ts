import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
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

  beforeEach(waitForAsync(() => {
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
  }));

  afterEach(() => {
    localStorage.removeItem(sessionTimerStorageKey);
  });

  it('sollte erstellt werden', fakeAsync(() => {
    expect(component).toBeTruthy();
  }));

  it('sollte den Session Timer anzeigen, wenn eine start Zeit gesetzt wurde', fakeAsync(() => {
    expect(fixture.debugElement.query(By.css('lux-button'))).toBeNull();

    timerService.resetTimer(180);
    tick(100);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const timerButton = compiled.querySelector('lux-button');

    expect(timerButton).toBeTruthy();
  }));

  it('sollte einen Dialog öffnen, wenn eine start Zeit von unter 2 min gesetzt wurde', fakeAsync(() => {
    spyOn(timerService, 'openDialog');
    timerService.resetTimer(119);
    tick(100);
    fixture.detectChanges();

    expect(timerService.openDialog).toHaveBeenCalled();
  }));

  it('sollte nach "Angemeldet bleiben" den Dialog beim nächsten Unterschreiten von 2 min erneut öffnen', fakeAsync(() => {
    timerService.url = '/api/test/extend';
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

    timerService.resetTimer(121);
    tick(1000);
    expect(openDialogSpy).not.toHaveBeenCalled();
    tick(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    const dialogRef = dialogSpy.calls.mostRecent().returnValue;
    expect(dialogRef).toBeTruthy();
    dialogRef.componentInstance.extendSession();
    httpController.expectOne('/api/test/extend').flush({});
    tick(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    tick(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  }));

  it('sollte nach dem Schließen innerhalb derselben Warnphase trotz weiterer Timer-Ticks und Requests geschlossen bleiben', fakeAsync(() => {
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    const dialogRef = dialogSpy.calls.mostRecent().returnValue;
    expect(dialogRef).toBeTruthy();
    dialogRef.closeDialog();
    tick(5000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    timerService.resetTimer(113);
    tick(5000);
    timerService.resetTimer(110);
    tick(5000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
  }));

  it('sollte nach einer Verlängerung außerhalb der Warnphase erneut warnen', fakeAsync(() => {
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.calls.mostRecent().returnValue.closeDialog();
    tick(1000);

    timerService.resetTimer(121);
    tick(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    tick(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  }));

  it('sollte nach einer erfolgreichen Verlängerung auch innerhalb der Warnphase erneut warnen', fakeAsync(() => {
    timerService.url = '/api/test/extend';
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.calls.mostRecent().returnValue.closeDialog();
    tick(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    timerService.extendSessionTimer()?.subscribe();
    httpController.expectOne('/api/test/extend').flush({});
    tick(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  }));

  it('sollte nach einer fehlgeschlagenen Verlängerung geschlossen bleiben', fakeAsync(() => {
    timerService.url = '/api/test/extend';
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.calls.mostRecent().returnValue.closeDialog();
    tick(1000);

    const errorHandler = jasmine.createSpy('errorHandler');
    timerService.extendSessionTimer()?.subscribe({ error: errorHandler });
    httpController.expectOne('/api/test/extend').flush('Error', { status: 500, statusText: 'Error' });
    tick(5000);
    expect(errorHandler).toHaveBeenCalled();
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
  }));

  it('sollte bei einem neuen Timer nach dem Löschen wieder warnen', fakeAsync(() => {
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.calls.mostRecent().returnValue.closeDialog();
    tick(1000);

    timerService.clearTimer();
    tick(100);
    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  }));

  it('sollte den nicht verlängerbaren Dialog nach dem Schließen bei weiteren Requests nicht erneut öffnen', fakeAsync(() => {
    timerService.canExtendSession = false;
    const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
    const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();
    timerService.resetTimer(110);
    tick(100);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    dialogSpy.calls.mostRecent().returnValue.closeDialog('confirmed');
    tick(1000);

    timerService.resetTimer(110);
    tick(5000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);

    timerService.resetTimer(121);
    tick(1000);
    expect(openDialogSpy).toHaveBeenCalledTimes(1);
    tick(2000);
    expect(openDialogSpy).toHaveBeenCalledTimes(2);
  }));

  it('sollte den Session Timer verstecken wenn der Timer zurückgesetzt wird', fakeAsync(() => {
    timerService.resetTimer(180);
    tick(100);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('lux-button')).toBeTruthy();

    timerService.resetTimer(0);
    tick(100);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('lux-button')).toBeNull();
  }));

  it('sollte luxTimeoutEvent emittieren wenn der Timer abläuft', fakeAsync(() => {
    let timeoutFired = false;
    timerService.luxTimeoutEvent.subscribe(() => {
      timeoutFired = true;
    });

    timerService.resetTimer(2);
    tick(0); // Microtasks flushen → endTime = Date.now() + 2000, erste timer(0) Emission
    tick(1000); // 1s verbleibend → setTimeout(0) wird geplant
    tick(1); // setTimeout(0) feuert → timeoutUser()

    expect(timeoutFired).toBeTrue();
    expect(timerService.showSessionTimer()).toBeFalse();
  }));

  it('sollte luxTimeoutEvent emittieren, wenn die Restzeit zwischen zwei Ticks direkt auf 0 springt', fakeAsync(() => {
    let timeoutCount = 0;
    timerService.luxTimeoutEvent.subscribe(() => timeoutCount++);

    timerService.resetTimer(300);
    tick(0);
    expect(timerService.showSessionTimer()).toBeTrue();

    // Simuliert Standby/Hintergrund-Tab: Die Uhr springt über das Ende hinaus
    const now = Date.now();
    spyOn(Date, 'now').and.returnValue(now + 400 * 1000);
    tick(1000);
    tick(1);

    expect(timeoutCount).toBe(1);
    expect(timerService.showSessionTimer()).toBeFalse();
    tick(5000);
    expect(timeoutCount).toBe(1);
  }));

  it('sollte luxTimeoutEvent nicht emittieren, wenn der Timer explizit zurückgesetzt wird', fakeAsync(() => {
    let timeoutFired = false;
    timerService.luxTimeoutEvent.subscribe(() => (timeoutFired = true));

    timerService.resetTimer(300);
    tick(100);
    timerService.resetTimer(0);
    tick(2000);

    expect(timeoutFired).toBeFalse();
  }));

  describe('BroadcastChannel Synchronisation', () => {
    let broadcastChannel: BroadcastChannel;

    beforeEach(() => {
      broadcastChannel = (timerService as any).broadcastChannel;
      spyOn(broadcastChannel, 'postMessage');
    });

    it('sollte einen BroadcastChannel erstellt haben', () => {
      expect(broadcastChannel).toBeTruthy();
    });

    it('sollte "dialog-closed" senden wenn timeoutUser aufgerufen wird', fakeAsync(() => {
      timerService.resetTimer(300);
      tick(0);

      timerService.timeoutUser();

      expect(broadcastChannel.postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.DECLINED });
    }));

    it('sollte "dialog-closed" senden wenn logoutUser aufgerufen wird', fakeAsync(() => {
      timerService.resetTimer(300);
      tick(0);

      timerService.logoutUser();

      expect(broadcastChannel.postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.DECLINED });
    }));

    it('sollte extendSessionTimer erfolgreich durchführen und Broadcast auslösen', fakeAsync(() => {
      const url = '/api/test/extend';
      timerService.url = url;
      timerService.resetTimer(300);
      tick(0);
      (broadcastChannel as any).postMessage.calls.reset();

      timerService.extendSessionTimer()?.subscribe();

      const req = httpController.expectOne(url);
      req.flush({});
      tick();

      // extendSessionTimer sendet broadcast in seinem map() Handler
      expect((broadcastChannel as any).postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.CONFIRMED });
    }));

    it('sollte extendSessionTimer mit HTTP-Fehler abfangen', fakeAsync(() => {
      const url = '/api/test/extend';
      timerService.url = url;
      timerService.resetTimer(300);
      tick(0);
      let errorCaught = false;

      timerService.extendSessionTimer()?.subscribe({
        error: () => {
          errorCaught = true;
        }
      });

      const req = httpController.expectOne(url);
      req.error(new ProgressEvent('error'));
      tick();

      expect(errorCaught).toBeTrue();
    }));

    it('sollte extendSessionTimer undefined zurückgeben wenn canExtendSession false ist', fakeAsync(() => {
      timerService.canExtendSession = false;
      timerService.resetTimer(300);
      tick(0);

      const result = timerService.extendSessionTimer();

      expect(result).toBeUndefined();
    }));

    it('sollte bei empfangener Nachricht den Dialog-Status zurücksetzen', fakeAsync(() => {
      (timerService as any).dialogIsOpen = true;
      (timerService as any).dialogWasClosed = false;

      (broadcastChannel as any).onmessage({ data: { type: LuxSessionTimerBroadcastType.DECLINED } });

      expect((timerService as any).dialogWasClosed).toBeTrue();
      expect((timerService as any).dialogIsOpen).toBeFalse();
    }));

    it('sollte nach einer bestätigten Verlängerung in einem anderen Tab wieder warnen', fakeAsync(() => {
      const openDialogSpy = spyOn(timerService, 'openDialog').and.callThrough();
      const dialogSpy = spyOn(TestBed.inject(LuxDialogService), 'openComponent').and.callThrough();

      timerService.resetTimer(110);
      tick(100);
      expect(openDialogSpy).toHaveBeenCalledTimes(1);
      dialogSpy.calls.mostRecent().returnValue.closeDialog();
      tick(1000);
      expect(openDialogSpy).toHaveBeenCalledTimes(1);

      broadcastChannel.onmessage?.call(
        broadcastChannel,
        new MessageEvent('message', { data: { type: LuxSessionTimerBroadcastType.CONFIRMED } })
      );
      tick(2000);
      expect(openDialogSpy).toHaveBeenCalledTimes(2);
    }));

    it('sollte den offenen Dialog mit "dismissed" schließen wenn "dialog-closed" empfangen wird', fakeAsync(() => {
      const mockDialogRef = jasmine.createSpyObj('dialogRef', ['closeDialog']);
      (timerService as any).currentDialogRef = mockDialogRef;
      (timerService as any).dialogIsOpen = true;

      (broadcastChannel as any).onmessage({ data: { type: LuxSessionTimerBroadcastType.DECLINED } });

      expect(mockDialogRef.closeDialog).toHaveBeenCalledWith('dismissed');
      expect((timerService as any).currentDialogRef).toBeNull();
    }));

    it('sollte clearTimer() aufgerufen können um Timer zu löschen', fakeAsync(() => {
      timerService.resetTimer(180);
      tick(100);
      expect(timerService.showSessionTimer()).toBeTrue();

      timerService.clearTimer();
      tick(100);

      expect(timerService.showSessionTimer()).toBeFalse();
      expect((timerService as any).endTime).toBe(0);
    }));
  });

  describe('Dialog Events', () => {
    it('sollte bei dialogClosed mit result !== "confirmed" broadcast auslösen', fakeAsync(() => {
      const broadcastChannel = (timerService as any).broadcastChannel;
      spyOn(broadcastChannel, 'postMessage');
      timerService.resetTimer(119);
      tick(100);
      fixture.detectChanges();
      (broadcastChannel as any).postMessage.calls.reset();

      const dialogRef = (timerService as any).currentDialogRef;
      expect(dialogRef).toBeTruthy();
      dialogRef.closeDialog('dismissed');
      tick(1000);

      expect((broadcastChannel as any).postMessage).toHaveBeenCalledWith({ type: LuxSessionTimerBroadcastType.DECLINED });
    }));

    it('sollte openNotExtendableDialog mit setNotExtendableDialog aufrufen', fakeAsync(() => {
      timerService.canExtendSession = false;
      spyOn(timerService, 'openNotExtendableDialog').and.callThrough();

      timerService.resetTimer(119);
      tick(100);
      fixture.detectChanges();

      expect(timerService.openNotExtendableDialog).toHaveBeenCalled();
    }));
  });
});

@Component({
  template: ` <lux-app-header-ac-session-timer></lux-app-header-ac-session-timer> `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [LuxAppHeaderAcSessionTimerComponent]
})
class MockSessionTimerComponent {}
