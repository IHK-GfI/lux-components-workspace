import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';
import {
  LuxAutofocusDirective,
  LuxButtonComponent,
  LuxFormHintComponent,
  LuxInputComponent,
  LuxToggleComponent
} from '@ihk-gfi/lux-components';
import { ExampleBaseContentComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-content/example-base-content.component';
import { ExampleBaseAdvancedOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-advanced-options.component';
import { ExampleBaseOptionsActionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-options-actions.component';
import { ExampleBaseSimpleOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-simple-options.component';
import { ExampleBaseStructureComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-structure/example-base-structure.component';
import { emptyErrorCallback, exampleErrorCallback } from '../../example-base/example-base-util/example-base-helper';
import { ExampleFormDisableComponent } from '../../example-base/example-form-disable/example-form-disable.component';
import { ExampleFormValueComponent } from '../../example-base/example-form-value/example-form-value.component';
import { ExampleSignalFormValueComponent } from '../../example-base/example-signal-form-value/example-signal-form-value.component';
import { ExampleValueComponent } from '../../example-base/example-value/example-value.component';
import { StatusMarkerComponent } from '../../base/status-marker/status-marker.component';
import { DemoMarkerType } from '../../base/status-marker/status-marker.model';

interface ToggleDummyForm {
  toggleExample: FormControl<boolean | null>;
}

@Component({
  selector: 'lux-toggle-example',
  templateUrl: './toggle-example.component.html',
  styleUrls: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LuxButtonComponent,
    LuxToggleComponent,
    LuxInputComponent,
    LuxFormHintComponent,
    LuxAutofocusDirective,
    ExampleBaseStructureComponent,
    ExampleBaseContentComponent,
    ExampleValueComponent,
    ReactiveFormsModule,
    ExampleFormValueComponent,
    ExampleSignalFormValueComponent,
    ExampleBaseSimpleOptionsComponent,
    ExampleFormDisableComponent,
    ExampleBaseAdvancedOptionsComponent,
    ExampleBaseOptionsActionsComponent,
    FormField,
    StatusMarkerComponent
  ]
})
export class ToggleExampleComponent {
  readonly markerTypeNew = DemoMarkerType.New;

  // 1. Signal Form - der empfohlene Weg.
  readonly signalModel = signal({ toggleValue: false });
  readonly signalForm = form(this.signalModel, (path) => {
    disabled(path.toggleValue, { when: () => this.disabled() });
    readonly(path.toggleValue, { when: () => this.readonly() });
    required(path.toggleValue, { when: () => this.required() });
  });

  // 2. Freistehend, ohne jedes Formular.
  readonly plainChecked = signal(false);

  readonly useErrorMessage = signal(true);
  form: FormGroup<ToggleDummyForm>;
  readonly value = signal(false);
  controlBinding = 'toggleExample';
  readonly label = signal('Label');
  readonly hint = signal('Hint');
  readonly hintShowOnlyOnFocus = signal(false);
  readonly noTopLabel = signal(true);
  readonly noBottomLabel = signal(false);
  readonly noLabels = signal(false);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly required = signal(false);
  readonly denseFormat = signal(false);
  readonly errorMessage = signal('Das Feld enthält keinen gültigen Wert');
  errorCallback = exampleErrorCallback;
  emptyCallback = emptyErrorCallback;
  errorCallbackString = this.errorCallback + '';

  constructor() {
    this.form = new FormGroup<ToggleDummyForm>({
      toggleExample: new FormControl<boolean | null>(null)
    });
  }

  changeRequired(required: boolean) {
    this.required.set(required);
    if (required) {
      this.form.get(this.controlBinding)!.setValidators(Validators.requiredTrue);
    } else {
      this.form.get(this.controlBinding)!.setValidators(null);
    }
    this.form.get(this.controlBinding)!.updateValueAndValidity();
  }

  showErrors(...toggleComponents: LuxToggleComponent[]) {
    this.signalModel.set({ toggleValue: false });
    this.plainChecked.set(false);
    this.value.set(false);
    this.form.get(this.controlBinding)!.setValue(false);

    this.changeRequired(true);

    // Die Legacy-Brücke (formControl) steuert im Signal-Form-Betrieb nicht den echten Field-State.
    this.signalForm.toggleValue().markAsTouched();

    toggleComponents.forEach((comp: LuxToggleComponent) => {
      comp.formControl.markAsTouched();
    });
  }
}
