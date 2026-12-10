import { AfterViewInit, ChangeDetectionStrategy, Component, TemplateRef, input, model, output, viewChild } from '@angular/core';
import { LuxChipColor, LuxChipColors } from '../../../lux-util/lux-colors.enum';
import { LuxUtil } from '../../../lux-util/lux-util';

@Component({
  selector: 'lux-chip, lux-chip-ac',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template>
      <ng-content />
    </ng-template>
  `
})
export class LuxChipComponent implements AfterViewInit {
  /**
   * Wird von der umgebenden lux-chips-ac-Komponente mitgesetzt, wenn dort luxDisabled wechselt.
   */
  readonly luxDisabled = model(false);
  readonly luxRemovable = input(true);

  /**
   * Farbe des Chips. Ohne Farbe (undefined) oder bei einem unbekannten Wert wird der Chip neutral dargestellt.
   */
  readonly luxColor = input<LuxChipColor, LuxChipColor | undefined>('primary', {
    transform: (value: LuxChipColor | undefined) => LuxChipColors.find((entry) => entry === value) ?? 'neutral'
  });

  readonly luxChipRemoved = output<number>();
  readonly luxChipClicked = output<number>();

  readonly templateRef = viewChild.required(TemplateRef);

  private removeClicked = false;

  ngAfterViewInit() {
    LuxUtil.assertNonNull('templateRef', this.templateRef());
  }

  remove(index: number) {
    this.luxChipRemoved.emit(index);
    this.removeClicked = true;
  }

  click(index: number) {
    if (!this.removeClicked) {
      this.luxChipClicked.emit(index);
    }
  }
}
