import { Component, DestroyRef, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import {
  LuxAccordionComponent,
  LuxAriaLabelDirective,
  LuxAutocompleteComponent,
  LuxBadgeColors,
  LuxButtonComponent,
  LuxCheckboxComponent,
  LuxChipGroupComponent,
  LuxChipsComponent,
  LuxFormHintComponent,
  LuxIconComponent,
  LuxInputComponent,
  LuxLinkComponent,
  LuxLinkPlainComponent,
  LuxListComponent,
  LuxListItemComponent,
  LuxListItemContentComponent,
  LuxListItemCustomHeaderComponent,
  LuxListItemIconComponent,
  LuxPanelComponent,
  LuxPanelContentComponent,
  LuxPanelHeaderTitleComponent,
  LuxRadioComponent,
  LuxSelectComponent,
  LuxToggleComponent
} from '@ihk-gfi/lux-components';
import { DemoMarkerType } from '../../base/status-marker/status-marker.model';
import { StatusMarkerComponent } from '../../base/status-marker/status-marker.component';
import { ExampleBaseContentComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-content/example-base-content.component';
import { ExampleBaseAdvancedOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-advanced-options.component';
import { ExampleBaseOptionsActionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-options-actions.component';
import { ExampleBaseSimpleOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-simple-options.component';
import { ExampleBaseStructureComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-structure/example-base-structure.component';
import { logResult } from '../../example-base/example-base-util/example-base-helper';

interface ListItem {
  title: string;
  subTitle: string;
  lineBreak: boolean;
  selected: boolean;
  iconName: string;
  chips: string[];
}

@Component({
  selector: 'app-list-example',
  templateUrl: './list-example.component.html',
  styleUrls: ['./list-example.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LuxIconComponent,
    LuxButtonComponent,
    LuxAccordionComponent,
    LuxPanelHeaderTitleComponent,
    LuxPanelContentComponent,
    LuxPanelComponent,
    LuxListComponent,
    LuxListItemContentComponent,
    LuxListItemIconComponent,
    LuxListItemComponent,
    LuxToggleComponent,
    LuxSelectComponent,
    LuxInputComponent,
    LuxCheckboxComponent,
    LuxRadioComponent,
    LuxFormHintComponent,
    ExampleBaseStructureComponent,
    ExampleBaseContentComponent,
    ExampleBaseSimpleOptionsComponent,
    ExampleBaseAdvancedOptionsComponent,
    ExampleBaseOptionsActionsComponent,
    LuxListItemCustomHeaderComponent,
    LuxAutocompleteComponent,
    LuxChipsComponent,
    LuxChipGroupComponent,
    LuxLinkComponent,
    LuxLinkPlainComponent,
    LuxAriaLabelDirective,
    StatusMarkerComponent
  ]
})
export class ListExampleComponent {
  readonly showCustomHeader = signal(false);
  readonly showOutputEvents = signal(false);
  readonly showInteractiveContent = signal(false);
  readonly showRow1 = signal(true);
  readonly showRow2 = signal(true);
  readonly showRow3 = signal(true);
  readonly loading = signal(true);
  readonly markerTypeNew = DemoMarkerType.New;
  log = logResult;
  readonly items = signal<ListItem[]>([]);
  colors = LuxBadgeColors;
  readonly emptyLabel = signal('Lade Daten...');
  readonly emptyIconName = signal('lux-interface-page-controller-loading-3');
  readonly emptyIconSize = signal('2x');
  readonly selectedPosition = signal(0);

  private destroyRef = inject(DestroyRef);

  constructor() {
    // setTimeout simuliert asynchrones Laden (z.B. aus einer API). Der Ladezustand dauert 5 Minuten,
    // damit das Skeleton in Ruhe betrachtet werden kann.
    const fillTimeout = setTimeout(
      () => {
        this.fill(30);
        this.loading.set(false);
        this.emptyLabel.set('Keine Daten vorhanden');
        this.emptyIconName.set('lux-exclamation-mark');
        this.emptyIconSize.set('5x');
      },
      5 * 60 * 1000
    );
    this.destroyRef.onDestroy(() => clearTimeout(fillTimeout));
  }

  clear() {
    this.items.set([]);
    this.selectedPosition.set(-1);
  }

  fill(amount: number) {
    this.clear();
    const newItems: ListItem[] = [];
    for (let i = 0; i < amount; i++) {
      newItems.push({
        title: `Item #${i + 1}`,
        subTitle: `Untertitel Item #${i + 1}`,
        lineBreak: false,
        selected: false,
        iconName: 'lux-interface-user-single',
        chips: ['Lorem ipsum', 'Dolor sit amet']
      });
    }
    this.items.set(newItems);
  }

  click(event: any) {
    this.log(this.showOutputEvents(), 'luxClicked', event);
  }
}
