import { HttpClient } from '@angular/common/http';
import { computed, DestroyRef, EventEmitter, inject, Injectable, NgZone, Signal, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map, switchMap, takeWhile, timer } from 'rxjs';
import { LuxComponentsConfigService } from '../../../../../lux-components-config/lux-components-config.service';
import {
  DIALOG_WIDTH_MEDIUM_PX,
  ILuxDialogConfig,
  minWidth
} from '../../../../../lux-popups/lux-dialog/lux-dialog-model/lux-dialog-config.interface';
import { LuxDialogService } from '../../../../../lux-popups/lux-dialog/lux-dialog.service';
import { LuxStorageService } from '../../../../../lux-util/lux-storage.service';
import {
  LuxAppHeaderAcSessionTimerDialogComponent,
  LuxSessionTimerDialogData
} from '../lux-app-header-ac-session-timer-dialog/lux-app-header-ac-session-timer-dialog';

export enum LuxSessionTimerBroadcastType {
  CONFIRMED = 'confirmed',
  DECLINED = 'declined'
}

@Injectable({
  providedIn: 'root'
})
export class LuxAppHeaderAcSessionTimerService {
  private readonly http = inject(HttpClient);
  private readonly dialogService = inject(LuxDialogService);
  private readonly configService = inject(LuxComponentsConfigService);
  private readonly storageService = inject(LuxStorageService);
  private readonly ngZone = inject(NgZone);

  private static readonly STORAGE_KEY = 'lux-components-session-endtime';
  private static readonly BROADCAST_CHANNEL_NAME = 'lux-session-timer';

  private readonly broadcastChannel: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(LuxAppHeaderAcSessionTimerService.BROADCAST_CHANNEL_NAME) : null;
  private fromBroadcast = false;

  luxLogoutEvent = new EventEmitter<void>();
  luxTimeoutEvent = new EventEmitter<void>();

  private dialogIsOpen = false;
  private dialogWasClosed = false;
  private currentDialogRef: any = null;
  private readonly dialogData: LuxSessionTimerDialogData = {
    extendSession: () => this.extendSessionTimer(),
    logout: () => this.logoutUser()
  };
  protected readonly startingSeconds = signal<number>(0);
  private endTime = 0;
  private urlValue = '';
  private canExtendSessionValue = true;

  get url(): string {
    return this.urlValue;
  }

  set url(value: string) {
    this.urlValue = value;
  }

  get canExtendSession(): boolean {
    return this.canExtendSessionValue;
  }

  set canExtendSession(value: boolean) {
    this.canExtendSessionValue = value;
  }

  // Observable for time remaining, based on synchronized endTime
  timeRemaining$ = toObservable(this.startingSeconds).pipe(
    switchMap((seconds) => {
      // Use endTime from LuxStorageService if available
      const storedEndTime = this.getStoredEndTime();
      if (storedEndTime && storedEndTime > Date.now()) {
        this.endTime = storedEndTime;
      } else {
        this.endTime = seconds > 0 ? Date.now() + seconds * 1000 : 0;
        this.setStoredEndTime(this.endTime);
      }
      return timer(0, 1000).pipe(
        map(() => Math.max(0, this.getStoredEndTime() - Date.now())),
        takeWhile((remaining) => remaining > 0, true)
      );
    })
  );

  timeRemaining = toSignal(this.timeRemaining$, { initialValue: 0 });

  formattedMinutes = computed(() => {
    const totalMinutes = Math.floor(this.timeRemaining() / 1000);
    return Math.floor(totalMinutes / 60);
  });

  formattedSeconds = computed(() => {
    const totalSeconds = Math.floor(this.timeRemaining() / 1000);
    return totalSeconds % 60;
  });

  showSessionTimer: Signal<boolean> = computed(() => {
    return this.timeRemaining() > 0;
  });

  showSeconds: Signal<boolean> = computed(() => {
    return this.timeRemaining() > 0 && this.timeRemaining() / 1000 < 60;
  });

  showHours: Signal<boolean> = computed(() => {
    return this.timeRemaining() / 1000 >= 3600;
  });

  dialogConfig: ILuxDialogConfig = {
    height: 'auto',
    width: 'auto',
    maxWidth: minWidth(DIALOG_WIDTH_MEDIUM_PX),
    disableClose: false,
    panelClass: ['session-timer-dialog-panel-class']
  };

  constructor() {
    this.timeRemaining$.pipe(takeUntilDestroyed()).subscribe((remainingMs: number) => {
      // Erst außerhalb der Warnphase erneut warnen: Timer-Updates unter zwei Minuten
      // dürfen einen bereits geschlossenen Dialog nicht wieder öffnen.
      if (remainingMs >= 120000) {
        this.dialogWasClosed = false;
      }

      if (remainingMs > 0 && remainingMs < 120000 && !this.dialogIsOpen && !this.dialogWasClosed) {
        this.openDialog();
      }

      // Timer ist natürlich abgelaufen (nicht durch explizites Zurücksetzen auf 0)
      // Ein Tick kann die letzte Sekunde überspringen (z.B. Tab im Hintergrund, Standby) und direkt 0 liefern.
      // Dann ist die Zeit abgelaufen, solange noch ein (abgelaufenes) Ende gespeichert ist. Bei explizitem Reset ist es gelöscht.
      const expiredWithoutLastSecondTick = remainingMs === 0 && this.getStoredEndTime() > 0;
      if ((remainingMs <= 1000 && remainingMs !== 0) || expiredWithoutLastSecondTick) {
        if (this.currentDialogRef) {
          this.currentDialogRef.closeDialog();
          this.currentDialogRef = null;
        }
        //Der Timeout ist notwendig, weil sonst der Fehler "Blocked aria-hidden in an element because its descendant retained focus...." auftritt.
        //Nachgestellt kann man das indem der normale Dialog geöffnet ist, dann der Timer ausläuft und der User abgemeldet wird. Weil die Dialoge kurz hintereinander geöffnet werden, taucht dieser Fehler auf.
        setTimeout(() => {
          this.dialogIsOpen = false;
          this.dialogWasClosed = false;
          this.timeoutUser();
        });
      }
    });

    // Listen for storage events to sync timer across tabs/apps using LuxStorageService observable
    this.storageService
      .getItemAsObservable(
        this.configService.currentConfig.sessionTimerConfig?.localStorageKeyName ?? LuxAppHeaderAcSessionTimerService.STORAGE_KEY
      )
      .pipe(
        takeUntilDestroyed(),
        map((value) => (value ? parseInt(value, 10) : 0)),
        distinctUntilChanged()
      )
      .subscribe((newEndTime) => {
        if (newEndTime !== this.endTime) {
          this.endTime = newEndTime;
          const seconds = Math.max(0, Math.floor((this.endTime - Date.now()) / 1000));
          this.startingSeconds.set(seconds);
          // Nur Timeout auslösen wenn Zeit tatsächlich abgelaufen ist (nicht bei explizitem Reset auf 0 durch Logout)
          if (newEndTime > 0 && newEndTime <= Date.now()) {
            this.timeoutUser();
          }
        }
      });

    this.url = this.configService.currentConfig.sessionTimerConfig?.url ?? '';

    if (this.broadcastChannel) {
      this.broadcastChannel.onmessage = (event: MessageEvent) => this.ngZone.run(() => this.handleBroadcastMessage(event));
      inject(DestroyRef).onDestroy(() => this.broadcastChannel?.close());
    }
  }

  extendSessionTimer() {
    if (!this.canExtendSession) {
      return;
    }

    // On successful extension, update endTime in LuxStorageService
    return this.http.post(this.url, null).pipe(
      map((res) => {
        const extensionSeconds = this.startingSeconds();
        const newEndTime = Date.now() + extensionSeconds * 1000;
        this.setStoredEndTime(newEndTime);
        this.endTime = newEndTime;
        this.startingSeconds.set(extensionSeconds);
        this.dialogWasClosed = false;
        this.broadcast(LuxSessionTimerBroadcastType.CONFIRMED);
        return res;
      })
    );
  }

  openDialog() {
    if (!this.canExtendSession) {
      this.openNotExtendableDialog();
      return;
    }

    this.dialogIsOpen = true;
    this.currentDialogRef = this.dialogService.openComponent(LuxAppHeaderAcSessionTimerDialogComponent, this.dialogConfig, this.dialogData);

    this.currentDialogRef.dialogClosed.subscribe((result: any) => {
      const confirmed = result === LuxSessionTimerBroadcastType.CONFIRMED;
      this.dialogIsOpen = false;
      this.dialogWasClosed = !confirmed;
      this.currentDialogRef = null;
      this.broadcast(confirmed ? LuxSessionTimerBroadcastType.CONFIRMED : LuxSessionTimerBroadcastType.DECLINED);
    });

    this.currentDialogRef.dialogDeclined.subscribe(() => {
      this.broadcast(LuxSessionTimerBroadcastType.DECLINED);
    });
  }

  openNotExtendableDialog() {
    this.dialogIsOpen = true;
    this.currentDialogRef = this.dialogService.openComponent(LuxAppHeaderAcSessionTimerDialogComponent, this.dialogConfig, this.dialogData);
    this.currentDialogRef.componentInstance.setNotExtendableDialog();

    this.currentDialogRef.dialogClosed.subscribe((result: any) => {
      this.dialogIsOpen = false;
      this.dialogWasClosed = true;
      this.currentDialogRef = null;
      this.broadcast(LuxSessionTimerBroadcastType.DECLINED);
    });
  }

  timeoutUser() {
    this.broadcast(LuxSessionTimerBroadcastType.DECLINED);
    this.resetTimer(0);
    this.luxTimeoutEvent.emit();
  }

  logoutUser() {
    this.broadcast(LuxSessionTimerBroadcastType.DECLINED);
    this.resetTimer(0);
    this.luxLogoutEvent.emit();
  }

  resetTimer(seconds: number) {
    if (seconds > 0 && this.endTime === 0) {
      this.dialogWasClosed = false;
    }
    this.startingSeconds.set(0);
    if (seconds > 0) {
      const newEndTime = Date.now() + seconds * 1000;
      this.setStoredEndTime(newEndTime);
      this.endTime = newEndTime;
    } else {
      this.clearStoredEndTime();
      this.endTime = 0;
    }
    this.startingSeconds.set(seconds);
  }

  /**
   * Get the shared endTime from LuxStorageService
   */
  private getStoredEndTime(): number {
    const value = this.storageService.getItem(
      this.configService.currentConfig.sessionTimerConfig?.localStorageKeyName ?? LuxAppHeaderAcSessionTimerService.STORAGE_KEY
    );
    return value ? parseInt(value, 10) : 0;
  }

  /**
   * Set the shared endTime in LuxStorageService
   */
  private setStoredEndTime(endTime: number) {
    if (endTime > 0) {
      this.storageService.setItem(
        this.configService.currentConfig.sessionTimerConfig?.localStorageKeyName ?? LuxAppHeaderAcSessionTimerService.STORAGE_KEY,
        endTime.toString(),
        false
      );
    }
  }

  /**
   * Remove the shared endTime from LuxStorageService
   */
  private clearStoredEndTime() {
    this.storageService.removeItem(
      this.configService.currentConfig.sessionTimerConfig?.localStorageKeyName ?? LuxAppHeaderAcSessionTimerService.STORAGE_KEY
    );
  }

  /**
   * Clear the timer and remove the stored endTime from LuxStorageService
   */
  clearTimer() {
    this.resetTimer(0);
  }

  private broadcast(type: LuxSessionTimerBroadcastType) {
    if (!this.fromBroadcast) {
      try {
        this.broadcastChannel?.postMessage({ type });
      } catch {
        // Der BroadcastChannel kann bereits geschlossen sein (z.B. wenn der Service parallel
        // zerstört wird, während noch eine Nachricht unterwegs ist). Das Senden ist dann obsolet.
      }
    }
  }

  //Wenn der Dialog confirmed wird, wird dialogWasClosed auf False gesetzt damit der Dialog wieder aufgeht. Bei Declined soll der Dialog nicht wieder aufgehen wenn die Zeit weniger als 2 Minuten hat.
  private handleBroadcastMessage(event: MessageEvent) {
    this.fromBroadcast = true;
    const type: LuxSessionTimerBroadcastType = event.data?.type;

    switch (type) {
      case LuxSessionTimerBroadcastType.CONFIRMED:
        if (this.currentDialogRef) {
          this.currentDialogRef.closeDialog('confirmed');
          this.currentDialogRef = null;
        }
        this.dialogIsOpen = false;
        this.dialogWasClosed = false;
        break;
      case LuxSessionTimerBroadcastType.DECLINED:
        if (this.currentDialogRef) {
          this.currentDialogRef.closeDialog('dismissed');
          this.currentDialogRef = null;
        }
        this.dialogIsOpen = false;
        this.dialogWasClosed = true;
        break;
    }

    this.fromBroadcast = false;
  }
}
