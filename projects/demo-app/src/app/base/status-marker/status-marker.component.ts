import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal
} from '@angular/core';
import { LuxBadgeComponent, LuxLabelComponent } from '@ihk-gfi/lux-components';
import { DemoMarkerType, getDemoMarkerLabel } from './status-marker.model';

@Component({
  selector: 'app-status-marker',
  imports: [LuxBadgeComponent, LuxLabelComponent],
  templateUrl: './status-marker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Eigene Typografie, damit der Marker überall gleich aussieht (sonst erbt er z. B. die Überschriften-Schrift).
  // In Überschriften steht der Marker mittig zur Textzeile, ohne die Zeile zu erhöhen:
  // Die Box hat die Höhe 0, das Badge ragt sichtbar darüber hinaus.
  styles: `
    :host {
      font-family: var(--lux-base-text-body-font-family);
      font-style: normal;
      font-weight: normal;
      line-height: normal;
      letter-spacing: normal;
    }

    :host-context(h1),
    :host-context(h2),
    :host-context(h3),
    :host-context(h4),
    :host-context(h5),
    :host-context(h6) {
      display: inline-flex;
      align-items: center;
      height: 0;
      vertical-align: middle;
    }
  `,
  host: {
    '[style.align-self]': "formControlOffset() === null ? null : 'flex-start'",
    '[style.margin-top.px]': 'formControlOffset()'
  }
})
export class StatusMarkerComponent {
  private static globalCounter = 0;

  readonly markerType = input(DemoMarkerType.New);

  readonly counter = StatusMarkerComponent.globalCounter++;

  /**
   * Abstand nach oben, wenn der Marker direkt hinter einem FormControl steht: Der Marker wird dann
   * mittig zum eigentlichen Element ausgerichtet, nicht zur ganzen Komponente mit Label und Hinweistext.
   */
  readonly formControlOffset = signal<number | null>(null);

  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly badgeColor = computed(() => (this.markerType() === DemoMarkerType.New ? 'green' : 'lightblue'));
  readonly label = computed(() => getDemoMarkerLabel(this.markerType()));

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const host = this.elementRef.nativeElement;
      const formControl = host.previousElementSibling;
      const container = formControl?.querySelector<HTMLElement>('.lux-form-control-container-authentic');
      if (!formControl || !container) {
        return;
      }

      // Label- oder Hinweistext können umbrechen, Tabs blenden die Optionen erst später ein.
      const observer = new ResizeObserver(() => this.alignToFormControl(host, container));
      observer.observe(formControl);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private alignToFormControl(host: HTMLElement, container: HTMLElement) {
    const containerRect = container.getBoundingClientRect();
    const parent = host.parentElement;
    if (!parent || containerRect.height === 0) {
      return;
    }

    const offset = containerRect.top - parent.getBoundingClientRect().top + (containerRect.height - host.offsetHeight) / 2;
    this.formControlOffset.set(Math.max(0, Math.round(offset)));
  }
}
