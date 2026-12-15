import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { disabled, form, FormField, readonly, required, validate } from '@angular/forms/signals';
import {
  LuxAccordionComponent,
  LuxAutofocusDirective,
  LuxChipColor,
  LuxChipComponent,
  LuxChipGroupComponent,
  LuxChipsComponent,
  LuxChipsOrientation,
  LuxFormHintComponent,
  LuxInputComponent,
  LuxPanelComponent,
  LuxPanelContentComponent,
  LuxPanelHeaderTitleComponent,
  luxRequiredArray,
  LuxSelectComponent,
  LuxToggleComponent
} from '@ihk-gfi/lux-components';
import { ExampleBaseContentComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-content/example-base-content.component';
import { ExampleBaseAdvancedOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-advanced-options.component';
import { ExampleBaseSimpleOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-simple-options.component';
import { ExampleBaseStructureComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-structure/example-base-structure.component';
import { logResult, setRequiredValidatorForFormControl } from '../../example-base/example-base-util/example-base-helper';
import { ExampleSignalFormValueComponent } from '../../example-base/example-signal-form-value/example-signal-form-value.component';
import { StatusMarkerComponent } from '../../base/status-marker/status-marker.component';
import { DemoMarkerType } from '../../base/status-marker/status-marker.model';

@Component({
  selector: 'lux-chip-example',
  templateUrl: './chip-example.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LuxAccordionComponent,
    LuxPanelHeaderTitleComponent,
    LuxPanelContentComponent,
    LuxPanelComponent,
    LuxToggleComponent,
    LuxSelectComponent,
    LuxInputComponent,
    LuxFormHintComponent,
    LuxChipsComponent,
    LuxChipGroupComponent,
    LuxChipComponent,
    LuxAutofocusDirective,
    ExampleBaseStructureComponent,
    ExampleBaseContentComponent,
    ReactiveFormsModule,
    ExampleBaseSimpleOptionsComponent,
    ExampleBaseAdvancedOptionsComponent,
    ExampleSignalFormValueComponent,
    FormField,
    StatusMarkerComponent
  ]
})
export class ChipExampleComponent {
  // 1. Signal Form - der empfohlene Weg.
  readonly signalModel = signal<{ chipsValue: string[] }>({ chipsValue: [] });
  readonly signalForm = form(this.signalModel, (path) => {
    disabled(path.chipsValue, { when: () => this.disabled() });
    readonly(path.chipsValue, { when: () => this.readonly() });
    required(path.chipsValue, { when: () => this.required() });
    validate(path.chipsValue, luxRequiredArray({ when: () => this.required() }));
  });

  readonly showOutputEvents = signal(false);
  readonly log = logResult;
  readonly colors: LuxChipColor[] = ['neutral', 'warn', 'accent', 'primary'];
  readonly chips = signal<{ label: string; color: LuxChipColor | undefined; removable: boolean; disabled: boolean }[]>([
    { label: 'Chip #1', color: 'neutral', removable: true, disabled: false },
    { label: 'Chip #2', color: 'primary', removable: true, disabled: false },
    { label: 'Chip #3', color: 'warn', removable: true, disabled: false },
    { label: 'Chip #4', color: 'accent', removable: true, disabled: false }
  ]);
  readonly openedPanel = signal(0);
  readonly longOptionLabel = 'Lorem ipsum dolor \n sit amet consectetur adipisicing elit.  ';
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly inputAllowed = signal(true);
  readonly inputLabel = signal('Neu');
  readonly placeholder = signal('eingeben oder auswählen');
  readonly chipOrientation = signal<LuxChipsOrientation>('horizontal');
  readonly autocomplete = signal(true);
  readonly autocompleteOptions = signal(this.createOptions());
  readonly autocompleteNoGroupAllOptions = ['Neuer Chip #1', 'Neuer Chip #2', 'Neuer Chip #3'];
  readonly autocompleteNoGroupOptions = signal([...this.autocompleteNoGroupAllOptions]);
  readonly optionBlockSize = signal(50);
  readonly strict = signal(false);
  readonly required = signal(false);
  readonly form = new FormGroup({
    names: new FormControl(null)
  });
  readonly controlBinding = 'names';
  readonly requiredValidatorFn = Validators.required;
  readonly groupRemovable = signal(true);
  readonly groupDisabled = signal(false);
  readonly groupColor = signal<LuxChipColor | undefined>('neutral');
  readonly groupLabels = ['Group Chip #1', 'Group Chip #2', 'Group Chip #3'];
  readonly labelLongFormat = signal(false);
  readonly denseFormat = signal(false);
  readonly hideBorder = signal(false);
  readonly inputLabelAlwaysVisible = signal(false);
  readonly loading = signal(false);
  readonly markerTypeNew = DemoMarkerType.New;
  readonly markerTypeUpdated = DemoMarkerType.Updated;
  readonly noTopLabel = signal(false);
  readonly noBottomLabel = signal(false);
  readonly noLabels = signal(false);
  private readonly destroyRef = inject(DestroyRef);
  private loadingTimeoutId?: ReturnType<typeof setTimeout>;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.loadingTimeoutId));
  }

  setLoading(loading: boolean) {
    clearTimeout(this.loadingTimeoutId);
    this.loading.set(loading);

    if (loading) {
      this.loadingTimeoutId = setTimeout(() => this.loading.set(false), 5000);
    }
  }

  chipAdded(newChip: string) {
    const add = !this.strict() || this.shouldAddChip(newChip);

    if (add) {
      this.chips.update((chips) => [...chips, { label: newChip, color: 'warn', removable: true, disabled: false }]);
      this.log(this.showOutputEvents(), `Der Chip "${newChip}" wurde hinzugefügt.`);

      this.updateChipOptions();
    } else {
      if (this.hasChip(newChip)) {
        this.log(this.showOutputEvents(), `Der Chip "${newChip}" ist bereits ausgewählt.`);
      } else {
        this.log(
          this.showOutputEvents(),
          `Der Chip "${newChip}" kann nicht hinzugefügt werden, da dieser nicht Teil der Optionen ist (siehe luxStrict).`
        );
      }
    }
  }

  chipRemoved(chipIndex: number) {
    this.chips.update((chips) => chips.filter((_chip, index) => index !== chipIndex));
    this.log(this.showOutputEvents(), `Der Chip "${chipIndex}" wurde entfernt.`);
    this.updateChipOptions();
  }

  changeRequired(required: boolean) {
    this.required.set(required);
    setRequiredValidatorForFormControl(required, this.form, this.controlBinding);
  }

  updateChip(
    chipIndex: number,
    changes: Partial<{ label: string; color: LuxChipColor | undefined; removable: boolean; disabled: boolean }>
  ) {
    this.chips.update((chips) => chips.map((chip, index) => (index === chipIndex ? { ...chip, ...changes } : chip)));
  }

  private hasChip(newChip: string): boolean {
    const selectedChips = this.chips().map((chip) => chip.label);

    return !!selectedChips.find((chip) => chip === newChip);
  }

  private shouldAddChip(newChip: string): boolean {
    const selectedChips = this.chips().map((chip) => chip.label);
    const found = this.autocomplete() ? !!this.autocompleteNoGroupAllOptions.find((option) => option === newChip) : true;
    const foundLabel = !!selectedChips.find((label) => label === newChip);

    return found && !foundLabel;
  }

  private updateChipOptions() {
    const selectedChips = this.chips().map((chip) => chip.label);
    this.autocompleteNoGroupOptions.set(this.autocompleteNoGroupAllOptions.filter((option) => !selectedChips.includes(option)));
  }

  private createOptions() {
    const options = ['Neuer Chip #1', 'Neuer Chip #2', 'Neuer Chip #3', this.longOptionLabel];

    for (let i = 0; i < 20000; i++) {
      options.push('Chip #' + `${i}`.padStart(5, '0'));
    }

    return options;
  }
}
