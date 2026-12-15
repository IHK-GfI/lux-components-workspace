import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { FormField, disabled, form, readonly, required, validate } from '@angular/forms/signals';
import {
  LuxAutofocusDirective,
  LuxDateFilterFn,
  LuxDatepickerComponent,
  LuxFormHintComponent,
  LuxInputComponent,
  LuxSelectComponent,
  LuxStartView,
  LuxToggleComponent,
  LuxUtil,
  luxDateValue
} from '@ihk-gfi/lux-components';
import { ExampleBaseContentComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-content/example-base-content.component';
import { ExampleBaseAdvancedOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-advanced-options.component';
import { ExampleBaseSimpleOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-simple-options.component';
import { ExampleBaseStructureComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-structure/example-base-structure.component';
import {
  emptyErrorCallback,
  exampleErrorCallback,
  logResult,
  setRequiredValidatorForFormControl
} from '../../example-base/example-base-util/example-base-helper';
import { ExampleFormDisableComponent } from '../../example-base/example-form-disable/example-form-disable.component';
import { ExampleFormValueComponent } from '../../example-base/example-form-value/example-form-value.component';
import { ExampleSignalFormValueComponent } from '../../example-base/example-signal-form-value/example-signal-form-value.component';
import { ExampleValueComponent } from '../../example-base/example-value/example-value.component';
import { StatusMarkerComponent } from '../../base/status-marker/status-marker.component';
import { DemoMarkerType } from '../../base/status-marker/status-marker.model';

interface DatepickerDummyForm {
  datepickerExample: FormControl<string | null>;
}

@Component({
  selector: 'lux-datepicker-example',
  templateUrl: './datepicker-example.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LuxToggleComponent,
    LuxSelectComponent,
    LuxInputComponent,
    LuxFormHintComponent,
    LuxDatepickerComponent,
    LuxAutofocusDirective,
    ExampleBaseStructureComponent,
    ExampleBaseContentComponent,
    ExampleValueComponent,
    ReactiveFormsModule,
    ExampleFormValueComponent,
    ExampleBaseSimpleOptionsComponent,
    ExampleFormDisableComponent,
    ExampleBaseAdvancedOptionsComponent,
    ExampleSignalFormValueComponent,
    FormField,
    StatusMarkerComponent
  ]
})
export class DatepickerExampleComponent {
  readonly markerTypeNew = DemoMarkerType.New;

  // 1. Signal Form - der empfohlene Weg.
  readonly signalModel = signal<{ datepickerValue: string | null }>({ datepickerValue: '2020-05-28' });
  readonly signalForm = form(this.signalModel, (path) => {
    disabled(path.datepickerValue, { when: () => this.disabled() });
    readonly(path.datepickerValue, { when: () => this.readonly() });
    required(path.datepickerValue, { when: () => this.required() });
    // Prüft Format, Grenzen und Filter auch im Signal Form - die Komponente selbst kann das Feld nicht ungültig machen
    validate(
      path.datepickerValue,
      luxDateValue({ min: () => this.minDate(), max: () => this.maxDate(), filter: () => this.customFilter() })
    );
  });

  // 2. Freistehend, ohne jedes Formular.
  readonly plainValue = signal<string | null>('2020-05-28');

  readonly useCustomFilter = signal(false);
  readonly useErrorMessage = signal(true);
  readonly showOutputEvents = signal(false);
  readonly form = new FormGroup<DatepickerDummyForm>({
    // Ein Tag ohne Zeitzone, z.B. Java LocalDate oder .NET DateOnly
    datepickerExample: new FormControl<string | null>('2020-05-28')
  });
  readonly log = logResult;
  readonly validatorOptions = [
    { value: Validators.minLength(3), label: 'Validators.minLength(3)' },
    { value: Validators.maxLength(10), label: 'Validators.maxLength(10)' }
  ];
  readonly value = signal('2020-05-28');
  readonly controlBinding = 'datepickerExample';
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly required = signal(false);
  readonly label = signal('Label');
  readonly hint = signal('Optionaler Zusatztext');
  readonly hintShowOnlyOnFocus = signal(false);
  readonly noTopLabel = signal(false);
  readonly noBottomLabel = signal(false);
  readonly noLabels = signal(false);
  readonly placeholder = signal('Placeholder');
  readonly controlValidators = signal<ValidatorFn[]>([]);
  readonly errorMessage = signal('Das Feld enthält keinen gültigen Wert');
  readonly showToggle = signal(true);
  readonly opened = signal(false);
  readonly startDate = signal<string | null>(null);
  readonly minDate = signal<string | null>(null);
  readonly maxDate = signal<string | null>(null);
  readonly startView = signal<LuxStartView>('month');
  readonly touchUi = signal(false);
  readonly labelLongFormat = signal(false);
  readonly denseFormat = signal(false);
  readonly customFilterString = this.weekendFilterFn + '';
  readonly errorCallback = exampleErrorCallback;
  readonly emptyCallback = emptyErrorCallback;
  readonly errorCallbackString = this.errorCallback + '';
  readonly customFilter = computed<LuxDateFilterFn | undefined>(() => (this.useCustomFilter() ? this.weekendFilterFn : undefined));

  changeRequired(required: boolean) {
    this.required.set(required);
    setRequiredValidatorForFormControl(required, this.form, this.controlBinding);
  }

  pickValidatorValueFn(selected: any) {
    return selected.value;
  }

  weekendFilterFn(date: string) {
    // Der Tag kommt als "yyyy-MM-dd". Samstage (6) und Sonntage (0) als Auswahl unterbinden.
    const day = LuxUtil.getDayOfWeek(date);
    return day !== 0 && day !== 6;
  }
}
