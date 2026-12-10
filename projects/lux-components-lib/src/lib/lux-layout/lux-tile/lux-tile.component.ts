import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, OnDestroy, OnInit, output, signal } from '@angular/core';
import { MatCard, MatCardContent } from '@angular/material/card';
import { Subscription } from 'rxjs';
import { LuxBadgeNotificationDirective } from '../../lux-directives/lux-badge-notification/lux-badge-notification.directive';
import { LuxTagIdDirective } from '../../lux-directives/lux-tag-id/lux-tag-id.directive';
import { LuxTooltipDirective } from '../../lux-directives/lux-tooltip/lux-tooltip.directive';
import { LuxMediaQueryObserverService } from '../../lux-util/lux-media-query-observer.service';

@Component({
  selector: 'lux-tile',
  templateUrl: './lux-tile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCard, LuxTagIdDirective, NgClass, LuxBadgeNotificationDirective, MatCardContent, LuxTooltipDirective]
})
export class LuxTileComponent implements OnInit, OnDestroy {
  readonly luxLabel = input<string | undefined>();
  readonly luxLabelTruncateAfterOneLine = input(false);
  readonly luxLabelTruncateAfterTwoLines = input(false);
  readonly luxTagId = input<string | undefined>();
  readonly luxShowNotification = input<boolean | undefined>();
  readonly luxCounter = input<number | undefined>();
  readonly luxCounterCap = input(10);
  readonly luxShowShadow = input(true);

  readonly luxClicked = output<void>();

  readonly mobileView = signal(false);

  private queryService = inject(LuxMediaQueryObserverService);
  private subscription?: Subscription;

  // Wie bei lux-tile-ac: Der Zähler hat Vorrang, ohne Zähler zeigt luxShowNotification ein leeres Badge
  // an derselben Stelle (mittig über der Ecke, Issue #406).
  readonly luxBadgeContent = computed(() => {
    const counter = this.luxCounter();
    if (!counter) {
      return this.luxShowNotification() ? ' ' : '';
    }
    return '' + counter;
  });

  ngOnInit() {
    this.subscription = this.queryService.getMediaQueryChangedAsObservable().subscribe((query) => {
      this.mobileView.set(query === 'xs' || query === 'sm');
    });
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  clicked() {
    this.luxClicked.emit();
  }
}
