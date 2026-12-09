import { describe, it, beforeAll, beforeEach, afterEach, expect, vi } from 'vitest';
// noinspection DuplicatedCode

import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AbstractControl, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { LuxA11yTestHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { TranslocoService } from '@jsverse/transloco';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { LuxConsoleService } from '../../lux-util/lux-console.service';
import { LuxFormControlWrapperComponent } from '../lux-form-control-wrapper/lux-form-control-wrapper.component';
import { ValidatorFnType } from '../lux-form-model/lux-form-component-base.class';
import { LuxInputPrefixComponent } from './lux-input-subcomponents/lux-input-prefix.component';
import { LuxInputSuffixComponent } from './lux-input-subcomponents/lux-input-suffix.component';
import { LuxInputComponent } from './lux-input.component';

const startsWithLuxValidator: ValidatorFn = (control: AbstractControl) => {
  const value = control.value as string | null;

  if (!value) {
    return null;
  }

  return value.startsWith('lux') ? null : { startsWithLux: true };
};

describe('LuxInputComponent', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        LuxConsoleService,
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideLuxTranslocoTesting()
      ]
    }).compileComponents();
  });

  afterEach(async () => {
    if (vi.isFakeTimers()) {
      await vi.runAllTimersAsync();
    }
    vi.useRealTimers();
  });

  describe('innerhalb eines Formulars', () => {
    let fixture: ComponentFixture<any>;
    let testComponent: any;

    beforeEach(() => {
      fixture = TestBed.createComponent(LuxInputInsideFormComponent);
      testComponent = fixture.componentInstance;
    });

    describe('type="text"', () => {
      it('Wert über das FormControl setzen', async () => {
        await LuxTestHelper.wait(fixture);
        expect(fixture.componentInstance.formGroup.get('text')!.value).toEqual(null);

        fixture.componentInstance.formGroup.get('text')!.setValue('abc');

        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('#text input'));
        expect('abc').toEqual(inputEl.nativeElement.value);
      });

      it('Wert (Kommazahl) über das Textfeld setzen', async () => {
        await LuxTestHelper.wait(fixture);
        expect(fixture.componentInstance.formGroup.get('amount0')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount1')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount2')!.value).toEqual(0);

        const luxInput1El = fixture.debugElement.query(By.css('#amount1 input'));
        await LuxTestHelper.setInputValue(luxInput1El.nativeElement, '1234.56', fixture);

        const plainInput2El = fixture.debugElement.query(By.css('#amount2'));
        await LuxTestHelper.setInputValue(plainInput2El.nativeElement, '123.456', fixture);
        await LuxTestHelper.wait(fixture);

        // Testen, ob der Wert stimmt und der Wert vom Typ 'number' ist.
        expect(1234.56).toEqual(fixture.componentInstance.formGroup.get('amount1')!.value);
        expect(123.456).toEqual(fixture.componentInstance.formGroup.get('amount2')!.value);
      });

      it('Wert über das Textfeld setzen', async () => {
        await LuxTestHelper.wait(fixture);
        expect(fixture.componentInstance.formGroup.get('text')!.value).toBeNull();

        const inputEl = fixture.debugElement.query(By.css('#text input'));
        await LuxTestHelper.setInputValue(inputEl.nativeElement, 'def', fixture);

        await LuxTestHelper.wait(fixture);

        expect(fixture.componentInstance.formGroup.get('text')!.value).toEqual('def');
      });

      it('Validatoren setzen und die Fehlermeldungen korrekt anzeigen', async () => {
        // Vorbedingungen testen
        testComponent.formGroup.get('text')!.setValidators(Validators.required);
        await LuxTestHelper.wait(fixture);
        const textInput = fixture.debugElement.query(By.css('#text')).componentInstance;
        let errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeFalsy();

        // Änderungen durchführen
        await LuxTestHelper.wait(fixture);
        textInput.formControl.markAsTouched();
        textInput.formControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeTruthy();
        expect(errorEl.nativeElement.innerText.trim()).toEqual('* Pflichtfeld');
        expect(textInput.formControl.valid).toBeFalsy();
      });

      it('Sollte die Fehlermeldung nach einem Sprachwechsel neu übersetzen', async () => {
        testComponent.formGroup.get('text')!.setValidators(Validators.required);
        await LuxTestHelper.wait(fixture);
        const textInput = fixture.debugElement.query(By.css('#text')).componentInstance;
        textInput.formControl.markAsTouched();
        textInput.formControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);
        expect(fixture.debugElement.query(By.css('mat-error')).nativeElement.innerText.trim()).toEqual('* Pflichtfeld');

        TestBed.inject(TranslocoService).setActiveLang('en');
        await LuxTestHelper.wait(fixture);

        expect(fixture.debugElement.query(By.css('mat-error')).nativeElement.innerText.trim()).toEqual('* required');
      });

      it('Sollte einen Startwert setzen', async () => {
        testComponent.formGroup.get('text')!.setValue('abc');
        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('#text input'));

        expect(inputEl.nativeElement.value).toEqual('abc');
      });

      it('Sollte required sein', async () => {
        // Vorbedingungen testen
        await LuxTestHelper.wait(fixture);
        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#text')).componentInstance;
        expect(testComponent.formGroup.get('text')!.valid).toBe(true);

        // Änderungen durchführen
        testComponent.formGroup.get('text')!.setValidators(Validators.required);
        await LuxTestHelper.wait(fixture);

        testComponent.formGroup.get('text')!.markAsTouched();
        testComponent.formGroup.get('text')!.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen prüfen
        expect(luxInput.formControl.valid).toBe(false);
        expect(luxInput.formControl.errors).not.toBeNull();
        expect(luxInput.formControl.errors!['required']).toBe(true);
        expect(luxInput.luxRequired()).toBe(true);

        // Änderungen durchführen
        testComponent.formGroup.get('text')!.setValue('Hallo Welt!');
        testComponent.formGroup.get('text')!.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen prüfen
        expect(luxInput.formControl.valid).toBe(true);
        expect(luxInput.formControl.errors).toBeNull();
      });

      it('Sollte bestehende Validatoren bei [luxRequired] in Reactive Forms nicht überschreiben', async () => {
        fixture = TestBed.createComponent(LuxInputRequiredReactiveFormComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;
        textControl.setValue('ab');
        textControl.markAsTouched();
        textControl.updateValueAndValidity();

        await LuxTestHelper.wait(fixture);

        expect(textControl.hasError('minlength')).toBe(true);
        expect(textControl.hasError('startsWithLux')).toBe(true);
        expect(textControl.hasError('required')).toBe(false);
      });

      it('Sollte required-Fehler der FormGroup bei leerem Wert anzeigen (Reactive Form)', async () => {
        fixture = TestBed.createComponent(LuxInputRequiredReactiveFormComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;
        textControl.setValue(null);
        textControl.markAsTouched();
        textControl.updateValueAndValidity();

        await LuxTestHelper.wait(fixture);

        // required-Fehler kommt vom FormGroup-Validator, nicht von [luxRequired]
        expect(textControl.hasError('required')).toBe(true);
        expect(textControl.hasError('minlength')).toBe(false);
        expect(textControl.hasError('startsWithLux')).toBe(false);
      });

      it('Sollte bei gültigem Wert keine Validierungsfehler haben (Reactive Form)', async () => {
        fixture = TestBed.createComponent(LuxInputRequiredReactiveFormComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;
        textControl.setValue('lux-test');
        textControl.markAsTouched();
        textControl.updateValueAndValidity();

        await LuxTestHelper.wait(fixture);

        expect(textControl.valid).toBe(true);
        expect(textControl.errors).toBeNull();
      });

      it('Sollte Validatoren nach [luxRequired]-Änderung (true → false) in Reactive Form erhalten', async () => {
        fixture = TestBed.createComponent(LuxInputRequiredReactiveFormComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        // luxRequired auf false ändern, nachdem die Komponente gerendert wurde
        testComponent.required.set(false);
        await LuxTestHelper.wait(fixture);
        await LuxTestHelper.wait(fixture);

        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;
        textControl.setValue('ab');
        textControl.markAsTouched();
        textControl.updateValueAndValidity();

        await LuxTestHelper.wait(fixture);

        // Eigene Validatoren der FormGroup müssen weiterhin aktiv sein
        expect(textControl.hasError('minlength')).toBe(true);
        expect(textControl.hasError('startsWithLux')).toBe(true);
      });

      it('Sollte required extern per addValidators/removeValidators an- und wieder abschaltbar sein (Reactive Form)', async () => {
        fixture = TestBed.createComponent(LuxInputExternalRequiredToggleComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#text')).componentInstance;
        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;

        // Initial: nicht required
        await LuxTestHelper.wait(fixture);
        expect(luxInput.luxRequired()).toBe(false);

        // Required extern hinzufügen (wie setRequiredValidatorForFormControl(true, ...))
        textControl.addValidators(Validators.required);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(true);
        textControl.markAsTouched();
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);
        expect(textControl.hasError('required')).toBe(true);

        // Required extern wieder entfernen (wie setRequiredValidatorForFormControl(false, ...)).
        // Regressionstest: Die native [required]-Bindung auf dem Input darf hierbei nicht dazu führen,
        // dass die Angular-eigene RequiredValidator-Direktive das Zurücksetzen verhindert (Issue #240).
        textControl.removeValidators(Validators.required);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(false);
        expect(textControl.hasError('required')).toBe(false);
        expect(textControl.valid).toBe(true);
      });

      it('Sollte required auch in einem Validators.compose erkennen (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputComposedRequiredComponent);
        fixture.detectChanges();
        await LuxTestHelper.wait(fixture);

        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#nachname')).componentInstance;
        const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('#nachname input')).nativeElement;
        const labelEl: HTMLElement = fixture.debugElement.query(By.css('#nachname label')).nativeElement;

        expect(luxInput.luxRequired()).toBe(true);
        expect(inputEl.required).toBe(true);
        expect(inputEl.getAttribute('aria-required')).toEqual('true');
        expect(labelEl.textContent).toContain('*');
      });

      it('Sollte ein Validators.compose ohne required nicht als required erkennen (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputExternalRequiredToggleComponent);
        testComponent = fixture.componentInstance;
        fixture.detectChanges();

        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#text')).componentInstance;
        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;

        textControl.addValidators(Validators.compose([Validators.minLength(3), startsWithLuxValidator])!);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(false);
      });

      it('Sollte required aus Validators.compose extern an- und wieder abschalten können (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputExternalRequiredToggleComponent);
        testComponent = fixture.componentInstance;
        fixture.detectChanges();

        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#text')).componentInstance;
        const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('#text input')).nativeElement;
        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;
        const composedRequired = Validators.compose([Validators.required, Validators.maxLength(30)])!;

        await LuxTestHelper.wait(fixture);
        expect(luxInput.luxRequired()).toBe(false);

        textControl.addValidators(composedRequired);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(true);
        expect(inputEl.required).toBe(true);

        // Regressionstest (Issue #240): Die native [required]-Bindung ist jetzt aktiv. Ihr
        // Angular-RequiredValidator darf nicht dazu führen, dass required erkannt bleibt.
        textControl.removeValidators(composedRequired);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(false);
        expect(inputEl.required).toBe(false);
        expect(textControl.hasError('required')).toBe(false);
        expect(textControl.valid).toBe(true);
      });

      it('Sollte required bei einem an zwei Komponenten gebundenen Control wieder abschalten können (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputSharedControlComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        const luxInputA: LuxInputComponent = fixture.debugElement.query(By.css('#textA')).componentInstance;
        const luxInputB: LuxInputComponent = fixture.debugElement.query(By.css('#textB')).componentInstance;
        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;

        textControl.addValidators(Validators.required);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInputA.luxRequired()).toBe(true);
        expect(luxInputB.luxRequired()).toBe(true);

        // Regressionstest: Die [required]-Bindungen beider Komponenten dürfen sich nicht gegenseitig
        // aktiv halten. Sonst bliebe das Control dauerhaft required und ungültig.
        textControl.removeValidators(Validators.required);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInputA.luxRequired()).toBe(false);
        expect(luxInputB.luxRequired()).toBe(false);
        expect(textControl.valid).toBe(true);
      });

      it('Sollte ein von Anfang an gesetztes Validators.required per removeValidators() abschalten können (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputInitialRequiredComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);

        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#text')).componentInstance;
        const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('#text input')).nativeElement;
        const textControl = testComponent.formGroup.get('text') as FormControl<string | null>;

        expect(luxInput.luxRequired()).toBe(true);
        expect(inputEl.required).toBe(true);

        // Regressionstest (Issue #240): Die [required]-Bindung ist von Anfang an aktiv. Die erste
        // Verhaltensprüfung läuft erst jetzt und darf deren RequiredValidator nicht mitzählen.
        textControl.removeValidators(Validators.required);
        textControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(false);
        expect(inputEl.required).toBe(false);
        expect(textControl.hasError('required')).toBe(false);
        expect(textControl.valid).toBe(true);
      });

      it('Sollte nicht abstürzen, wenn ein Validator bei der required-Prüfung einen Fehler wirft (Issue #318)', async () => {
        // Der Validator geht von einem String aus (nonNullable) und wirft bei der Prüfung mit null.
        expect(() => {
          fixture = TestBed.createComponent(LuxInputThrowingValidatorComponent);
          fixture.detectChanges();
        }).not.toThrow();
        await LuxTestHelper.wait(fixture);

        testComponent = fixture.componentInstance;
        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#text')).componentInstance;
        const textControl = testComponent.formGroup.get('text') as FormControl<string>;

        // required ist dann nicht erkennbar, die echte Validierung funktioniert weiterhin.
        expect(luxInput.luxRequired()).toBe(false);
        expect(textControl.valid).toBe(true);

        textControl.setValue('   ');
        await LuxTestHelper.wait(fixture);

        expect(textControl.hasError('blank')).toBe(true);
      });

      it('Sollte einen bedingten required-Validator nach updateValueAndValidity() neu bewerten (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputConditionalRequiredComponent);
        testComponent = fixture.componentInstance;
        fixture.detectChanges();
        await LuxTestHelper.wait(fixture);

        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#firma')).componentInstance;
        const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('#firma input')).nativeElement;
        const firmaControl = testComponent.formGroup.get('firma') as FormControl<string | null>;

        expect(luxInput.luxRequired()).toBe(false);

        testComponent.selbststaendig = true;
        firmaControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(true);
        expect(inputEl.required).toBe(true);

        testComponent.selbststaendig = false;
        firmaControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(luxInput.luxRequired()).toBe(false);
        expect(inputEl.required).toBe(false);
      });

      it('Sollte bei der required-Prüfung keine anderen Controls des Formulars verändern (Issue #318)', async () => {
        fixture = TestBed.createComponent(LuxInputSideEffectValidatorComponent);
        testComponent = fixture.componentInstance;
        fixture.detectChanges();
        await LuxTestHelper.wait(fixture);

        const passwordControl = testComponent.formGroup.get('password') as FormControl<string | null>;

        // Die required-Prüfung läuft mit dem Wert null. Hätte sie Zugriff auf das echte Formular,
        // würde der Validator am Bestätigungsfeld (zumindest zeitweise) einen mismatch-Fehler setzen.
        expect(testComponent.mismatchCount).toBe(0);

        // Jeder Statuswechsel löst eine neue required-Prüfung aus.
        passwordControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        expect(testComponent.mismatchCount).toBe(0);
      });
    });

    describe('type="number"', () => {
      it('Wert über das FormControl setzen', async () => {
        expect(fixture.componentInstance.formGroup.get('amount0')!.value).toEqual(0);

        fixture.componentInstance.formGroup.get('amount0')!.setValue(5);

        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('input'));

        expect(5).toEqual(+inputEl.nativeElement.value);
      });

      it('Wert über das Textfeld setzen', async () => {
        await LuxTestHelper.wait(fixture);
        expect(fixture.componentInstance.formGroup.get('amount0')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount1')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount2')!.value).toEqual(0);

        const luxInput0El = fixture.debugElement.query(By.css('#amount0 input'));
        await LuxTestHelper.setInputValue(luxInput0El.nativeElement, 10, fixture);

        const luxInput1El = fixture.debugElement.query(By.css('#amount1 input'));
        await LuxTestHelper.setInputValue(luxInput1El.nativeElement, 20, fixture);

        const plainInput2El = fixture.debugElement.query(By.css('#amount2'));
        await LuxTestHelper.setInputValue(plainInput2El.nativeElement, 30, fixture);

        await LuxTestHelper.wait(fixture);

        // Testen, ob der Wert stimmt und der Wert vom Typ 'number' ist.
        expect(10).toEqual(fixture.componentInstance.formGroup.get('amount0')!.value);
        expect(20).toEqual(fixture.componentInstance.formGroup.get('amount1')!.value);
        expect(30).toEqual(fixture.componentInstance.formGroup.get('amount2')!.value);
      });

      it('Sollte Komma-Strings nullen und Punkt-Strings zu Zahlen konvertieren (via input.value)', async () => {
        fixture = TestBed.createComponent(LuxInputWerteInsideFormComponent);
        testComponent = fixture.componentInstance;

        await LuxTestHelper.wait(fixture);

        expect(fixture.componentInstance.formGroup.get('amount01')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount02')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount03')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount04')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount05')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount06')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount07')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount08')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount09')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount10')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount11')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount12')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount13')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount14')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount15')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount16')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount17')!.value).toEqual(0);

        const luxInput01El = fixture.debugElement.query(By.css('#amount01 input'));
        await LuxTestHelper.setInputValue(luxInput01El.nativeElement, 0, fixture);
        const luxInput02El = fixture.debugElement.query(By.css('#amount02 input'));
        await LuxTestHelper.setInputValue(luxInput02El.nativeElement, 0.0, fixture);
        const luxInput03El = fixture.debugElement.query(By.css('#amount03 input'));
        await LuxTestHelper.setInputValue(luxInput03El.nativeElement, '0.0', fixture);
        const luxInput04El = fixture.debugElement.query(By.css('#amount04 input'));
        await LuxTestHelper.setInputValue(luxInput04El.nativeElement, '0,0', fixture);

        const luxInput05El = fixture.debugElement.query(By.css('#amount05 input'));
        await LuxTestHelper.setInputValue(luxInput05El.nativeElement, 1, fixture);
        const luxInput06El = fixture.debugElement.query(By.css('#amount06 input'));
        await LuxTestHelper.setInputValue(luxInput06El.nativeElement, 10, fixture);
        const luxInput07El = fixture.debugElement.query(By.css('#amount07 input'));
        await LuxTestHelper.setInputValue(luxInput07El.nativeElement, 1234567890, fixture);
        const luxInput08El = fixture.debugElement.query(By.css('#amount08 input'));
        await LuxTestHelper.setInputValue(luxInput08El.nativeElement, '0.3', fixture);

        const luxInput09El = fixture.debugElement.query(By.css('#amount09 input'));
        await LuxTestHelper.setInputValue(luxInput09El.nativeElement, '0.12', fixture);
        const luxInput10El = fixture.debugElement.query(By.css('#amount10 input'));
        await LuxTestHelper.setInputValue(luxInput10El.nativeElement, '0,123', fixture);
        const luxInput11El = fixture.debugElement.query(By.css('#amount11 input'));
        await LuxTestHelper.setInputValue(luxInput11El.nativeElement, '0.3', fixture);
        const luxInput12El = fixture.debugElement.query(By.css('#amount12 input'));
        await LuxTestHelper.setInputValue(luxInput12El.nativeElement, '0,2', fixture);

        const luxInput13El = fixture.debugElement.query(By.css('#amount13 input'));
        await LuxTestHelper.setInputValue(luxInput13El.nativeElement, '0.123', fixture);
        const luxInput14El = fixture.debugElement.query(By.css('#amount14 input'));
        await LuxTestHelper.setInputValue(luxInput14El.nativeElement, '123', fixture);
        const luxInput15El = fixture.debugElement.query(By.css('#amount15 input'));
        await LuxTestHelper.setInputValue(luxInput15El.nativeElement, '123,0', fixture);
        const luxInput16El = fixture.debugElement.query(By.css('#amount16 input'));
        await LuxTestHelper.setInputValue(luxInput16El.nativeElement, '123,00', fixture);
        const luxInput17El = fixture.debugElement.query(By.css('#amount17 input'));
        await LuxTestHelper.setInputValue(luxInput17El.nativeElement, '123,45', fixture);

        await LuxTestHelper.wait(fixture);

        // Testen, ob der Wert stimmt und der Wert vom Typ 'number' ist.
        //
        // Sonderbehandlung (z.B. [0.123, null]) für den Firefox:
        // Der Firefox wandelt z.B. den Wert 0,123 korrekt in 0.123 um.
        // Die anderen Browser wie z.B. Chrome und Edge liefern null zurück.
        // Wichtig ist, dass entweder "null" oder ein Wert vom Typ 'number' im
        // Formular steht.
        expect(0).toEqual(fixture.componentInstance.formGroup.get('amount01')!.value);
        expect(0).toEqual(fixture.componentInstance.formGroup.get('amount02')!.value);
        expect(0).toEqual(fixture.componentInstance.formGroup.get('amount03')!.value);
        expect([0, null]).toContain(fixture.componentInstance.formGroup.get('amount04')!.value);

        expect(1).toEqual(fixture.componentInstance.formGroup.get('amount05')!.value);
        expect(10).toEqual(fixture.componentInstance.formGroup.get('amount06')!.value);
        expect(1234567890).toEqual(fixture.componentInstance.formGroup.get('amount07')!.value);
        expect(0.3).toEqual(fixture.componentInstance.formGroup.get('amount08')!.value);

        expect(0.12).toEqual(fixture.componentInstance.formGroup.get('amount09')!.value);
        expect([0.123, null]).toContain(fixture.componentInstance.formGroup.get('amount10')!.value);
        expect(0.3).toEqual(fixture.componentInstance.formGroup.get('amount11')!.value);
        expect([0.2, null]).toContain(fixture.componentInstance.formGroup.get('amount12')!.value);

        expect(0.123).toEqual(fixture.componentInstance.formGroup.get('amount13')!.value);
        expect(123).toEqual(fixture.componentInstance.formGroup.get('amount14')!.value);
        expect([123.0, null]).toContain(fixture.componentInstance.formGroup.get('amount15')!.value);
        expect([123.0, null]).toContain(fixture.componentInstance.formGroup.get('amount16')!.value);
        expect([123.45, null]).toContain(fixture.componentInstance.formGroup.get('amount17')!.value);
      });

      it('Sollte eingegebene Strings nicht umformatieren (via formControl)', async () => {
        fixture = TestBed.createComponent(LuxInputWerteInsideFormComponent);
        testComponent = fixture.componentInstance;

        await LuxTestHelper.wait(fixture);

        expect(fixture.componentInstance.formGroup.get('amount01')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount02')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount03')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount04')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount05')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount06')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount07')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount08')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount09')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount10')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount11')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount12')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount13')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount14')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount15')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount16')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount17')!.value).toEqual(0);

        testComponent.formGroup.get('amount01')!.setValue(0);
        testComponent.formGroup.get('amount02')!.setValue(0.0);
        testComponent.formGroup.get('amount03')!.setValue('0.0');
        testComponent.formGroup.get('amount04')!.setValue('0,0');
        testComponent.formGroup.get('amount05')!.setValue(1);
        testComponent.formGroup.get('amount06')!.setValue(10);
        testComponent.formGroup.get('amount07')!.setValue(1234567890);
        testComponent.formGroup.get('amount08')!.setValue('0,3');
        testComponent.formGroup.get('amount09')!.setValue('0,12');
        testComponent.formGroup.get('amount10')!.setValue('0,123');
        testComponent.formGroup.get('amount11')!.setValue('0.3');
        testComponent.formGroup.get('amount12')!.setValue('0.12');
        testComponent.formGroup.get('amount13')!.setValue('0.123');
        testComponent.formGroup.get('amount14')!.setValue('123');
        testComponent.formGroup.get('amount15')!.setValue('123,0');
        testComponent.formGroup.get('amount16')!.setValue('123,00');
        testComponent.formGroup.get('amount17')!.setValue('123,45');

        await LuxTestHelper.wait(fixture);

        // Testen, ob der Wert stimmt und der Wert vom Typ 'number' ist.
        expect(0).toEqual(fixture.componentInstance.formGroup.get('amount01')!.value);
        expect(0).toEqual(fixture.componentInstance.formGroup.get('amount02')!.value);
        expect('0.0').toEqual(fixture.componentInstance.formGroup.get('amount03')!.value);
        expect('0,0').toEqual(fixture.componentInstance.formGroup.get('amount04')!.value);
        expect(1).toEqual(fixture.componentInstance.formGroup.get('amount05')!.value);
        expect(10).toEqual(fixture.componentInstance.formGroup.get('amount06')!.value);
        expect(1234567890).toEqual(fixture.componentInstance.formGroup.get('amount07')!.value);
        expect('0,3').toEqual(fixture.componentInstance.formGroup.get('amount08')!.value);
        expect('0,12').toEqual(fixture.componentInstance.formGroup.get('amount09')!.value);
        expect('0,123').toEqual(fixture.componentInstance.formGroup.get('amount10')!.value);
        expect('0.3').toEqual(fixture.componentInstance.formGroup.get('amount11')!.value);
        expect('0.12').toEqual(fixture.componentInstance.formGroup.get('amount12')!.value);
        expect('0.123').toEqual(fixture.componentInstance.formGroup.get('amount13')!.value);
        expect('123').toEqual(fixture.componentInstance.formGroup.get('amount14')!.value);
        expect('123,0').toEqual(fixture.componentInstance.formGroup.get('amount15')!.value);
        expect('123,00').toEqual(fixture.componentInstance.formGroup.get('amount16')!.value);
        expect('123,45').toEqual(fixture.componentInstance.formGroup.get('amount17')!.value);
      });

      it('Keine NaN-Werte setzen', async () => {
        await LuxTestHelper.wait(fixture);
        expect(fixture.componentInstance.formGroup.get('amount0')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount1')!.value).toEqual(0);
        expect(fixture.componentInstance.formGroup.get('amount2')!.value).toEqual(0);

        const luxInput0El = fixture.debugElement.query(By.css('#amount0 input'));
        await LuxTestHelper.setInputValue(luxInput0El.nativeElement, 'Hi', fixture);

        const luxInput1El = fixture.debugElement.query(By.css('#amount1 input'));
        await LuxTestHelper.setInputValue(luxInput1El.nativeElement, 'Ciao', fixture);

        const plainInput2El = fixture.debugElement.query(By.css('#amount2'));
        await LuxTestHelper.setInputValue(plainInput2El.nativeElement, 30, fixture);

        await LuxTestHelper.wait(fixture);

        expect(null).toEqual(fixture.componentInstance.formGroup.get('amount0')!.value);
        expect(null).toEqual(fixture.componentInstance.formGroup.get('amount1')!.value);
        expect(30).toEqual(fixture.componentInstance.formGroup.get('amount2')!.value);
      });

      it('Validatoren setzen und die Fehlermeldungen korrekt anzeigen', async () => {
        // Vorbedingungen testen
        testComponent.formGroup.get('amount1')!.setValidators(Validators.max(10));
        await LuxTestHelper.wait(fixture);
        const numberInput = fixture.debugElement.query(By.css('#amount1')).componentInstance;
        let errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeFalsy();

        // Änderungen durchführen
        await LuxTestHelper.wait(fixture);
        testComponent.formGroup.get('amount1')!.setValue(11);
        numberInput.formControl.markAsTouched();
        numberInput.formControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeTruthy();
        expect(errorEl.nativeElement.innerText.trim()).toEqual('Der Maximalwert ist 10');
        expect(numberInput.formControl.valid).toBeFalsy();
      });

      it('Sollte einen Startwert setzen', async () => {
        testComponent.formGroup.get('amount0')!.setValue(100);
        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('input'));

        expect(+inputEl.nativeElement.value).toEqual(100);
      });

      it('Sollte required sein', async () => {
        // Vorbedingungen testen
        await LuxTestHelper.wait(fixture);
        const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#amount0')).componentInstance;
        expect(testComponent.formGroup.get('amount0')!.valid).toBe(true);

        // Änderungen durchführen
        testComponent.formGroup.get('amount0')!.setValidators(Validators.required);
        testComponent.formGroup.get('amount0')!.setValue(null as any);
        await LuxTestHelper.wait(fixture);

        testComponent.formGroup.get('amount0')!.markAsTouched();
        testComponent.formGroup.get('amount0')!.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen prüfen
        expect(luxInput.formControl.valid).toBe(false);
        expect(luxInput.formControl.errors).not.toBeNull();
        expect(luxInput.formControl.errors!['required']).toBe(true);
        expect(luxInput.luxRequired()).toBe(true);

        // Änderungen durchführen
        testComponent.formGroup.get('amount0')!.setValue(100);
        testComponent.formGroup.get('amount0')!.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen prüfen
        expect(luxInput.formControl.valid).toBe(true);
        expect(luxInput.formControl.errors).toBeNull();
      });
    });
  });

  describe('außerhalb eines Formulars', () => {
    let fixture: ComponentFixture<LuxInputOutsideFormComponent>;
    let testComponent: LuxInputOutsideFormComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputOutsideFormComponent);
      await LuxTestHelper.wait(fixture);
      testComponent = fixture.componentInstance;
    });

    describe('type="text"', () => {
      it('Wert über die Component setzen', async () => {
        expect(fixture.componentInstance.myText()).toEqual('');

        fixture.componentInstance.myText.set('abc');

        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('#text input'));

        expect('abc').toEqual(inputEl.nativeElement.value);
      });

      it('Wert über das Textfeld setzen', async () => {
        expect(fixture.componentInstance.myText()).toEqual('');

        const inputEl = fixture.debugElement.query(By.css('#text input'));
        await LuxTestHelper.setInputValue(inputEl.nativeElement, 'def', fixture);

        await LuxTestHelper.wait(fixture);

        expect('def').toEqual(fixture.componentInstance.myText());
      });

      it('Validatoren setzen und die Fehlermeldungen korrekt anzeigen', async () => {
        // Vorbedingungen testen
        const textInput = fixture.debugElement.query(By.css('#text')).componentInstance;
        let errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeFalsy();
        expect(textInput.formControl.valid).toBeTruthy();

        // Änderungen durchführen
        testComponent.validators.set([Validators.required]);
        await LuxTestHelper.wait(fixture);
        textInput.formControl.markAsTouched();
        textInput.formControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeTruthy();
        expect(errorEl.nativeElement.innerText.trim()).toEqual('* Pflichtfeld');
        expect(textInput.formControl.valid).toBeFalsy();
      });

      it('Sollte einen Startwert setzen', async () => {
        testComponent.myText.set('abc');
        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('#text input'));

        expect(inputEl.nativeElement.value).toEqual('abc');
      });
    });

    describe('type="number"', () => {
      it('Wert über die Component setzen', async () => {
        expect(fixture.componentInstance.amount0()).toEqual(0);

        fixture.componentInstance.amount0.set(5);

        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('#amount0 input'));

        expect(5).toEqual(+inputEl.nativeElement.value);
      });

      it('Wert über das Textfeld setzen', async () => {
        expect(fixture.componentInstance.amount0()).toEqual(0);
        expect(fixture.componentInstance.amount1()).toEqual(0);
        expect(fixture.componentInstance.amount2).toEqual(0);

        const luxInput0El = fixture.debugElement.query(By.css('#amount0 input'));
        await LuxTestHelper.setInputValue(luxInput0El.nativeElement, 10, fixture);

        const luxInput1El = fixture.debugElement.query(By.css('#amount1 input'));
        await LuxTestHelper.setInputValue(luxInput1El.nativeElement, 20, fixture);

        const plainInput2El = fixture.debugElement.query(By.css('#amount2'));
        await LuxTestHelper.setInputValue(plainInput2El.nativeElement, 30, fixture);

        await LuxTestHelper.wait(fixture);

        // Testen, ob der Wert stimmt und der Wert vom Typ 'number' ist.
        expect(10).toEqual(fixture.componentInstance.amount0());
        expect(20).toEqual(fixture.componentInstance.amount1());
        expect(30).toEqual(fixture.componentInstance.amount2);
      });

      it('Validatoren setzen und die Fehlermeldungen korrekt anzeigen', async () => {
        // Vorbedingungen testen
        const numberInput = fixture.debugElement.query(By.css('#amount1')).componentInstance;
        let errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeFalsy();
        expect(numberInput.formControl.valid).toBeTruthy();

        // Änderungen durchführen
        testComponent.validators.set(Validators.compose([Validators.max(10)]));
        testComponent.amount1.set(11);
        await LuxTestHelper.wait(fixture);
        numberInput.formControl.markAsTouched();
        numberInput.formControl.updateValueAndValidity();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        errorEl = fixture.debugElement.query(By.css('mat-error'));
        expect(errorEl).toBeTruthy();
        expect(errorEl.nativeElement.innerText.trim()).toEqual('Der Maximalwert ist 10');
        expect(numberInput.formControl.valid).toBeFalsy();
      });

      it('Sollte einen Startwert setzen', async () => {
        testComponent.amount0.set(100);
        await LuxTestHelper.wait(fixture);

        const inputEl = fixture.debugElement.query(By.css('#amount0 input'));

        expect(+inputEl.nativeElement.value).toEqual(100);
      });

      it('Keine NaN-Werte setzen', async () => {
        await LuxTestHelper.wait(fixture);
        expect(testComponent.amount0()).toEqual(0);
        expect(testComponent.amount1()).toEqual(0);
        expect(testComponent.amount2).toEqual(0);

        const luxInput0El = fixture.debugElement.query(By.css('#amount0 input'));
        await LuxTestHelper.setInputValue(luxInput0El.nativeElement, 'Hi', fixture);

        const luxInput1El = fixture.debugElement.query(By.css('#amount1 input'));
        await LuxTestHelper.setInputValue(luxInput1El.nativeElement, 'Ciao', fixture);

        const plainInput2El = fixture.debugElement.query(By.css('#amount2'));
        await LuxTestHelper.setInputValue(plainInput2El.nativeElement, 30, fixture);

        await LuxTestHelper.wait(fixture);

        expect(testComponent.amount0() as any).toEqual(null);
        expect(testComponent.amount1() as any).toEqual(null);
        expect(testComponent.amount2 as any).toEqual(30);
      });
    });
  });

  describe('Pre- und Suffix', () => {
    let fixture: ComponentFixture<LuxInputWithPrefixComponent>;
    let testComponent: LuxInputWithPrefixComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputWithPrefixComponent);
      testComponent = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte sowohl Pre- als auch Suffix darstellen', async () => {
      // Vorbedingungen testen
      let suffix = fixture.debugElement.query(By.css('lux-input-suffix'));
      let prefix = fixture.debugElement.query(By.css('lux-input-prefix'));

      expect(prefix).toBeFalsy();
      expect(suffix).toBeFalsy();

      // Änderungen durchführen
      testComponent.showPrefix.set(true);
      testComponent.showSuffix.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      suffix = fixture.debugElement.query(By.css('lux-input-suffix'));
      prefix = fixture.debugElement.query(By.css('lux-input-prefix'));

      expect(prefix).toBeDefined();
      expect(prefix.nativeElement.innerText.trim()).toEqual('prefix');
      expect(suffix).toBeDefined();
      expect(suffix.nativeElement.innerText.trim()).toEqual('suffix');
    });
  });

  describe('LuxCounterLabel', () => {
    let fixture: ComponentFixture<LuxInputCounterLabelComponent>;
    let testComponent: LuxInputCounterLabelComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputCounterLabelComponent);
      testComponent = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('sollte Counter-Label bei focused=true anzeigen', async () => {
      // Vorbedingung
      testComponent.maxLength.set(50);
      await LuxTestHelper.wait(fixture);

      // Fokus aktivieren
      const formControlEl = fixture.debugElement.query(By.directive(LuxFormControlWrapperComponent))!;
      const formControlComponent = formControlEl.injector.get<LuxFormControlWrapperComponent>(LuxFormControlWrapperComponent);
      formControlComponent.focused.set(true);
      // Wert ändern
      const inputEL = fixture.debugElement.query(By.css('input'));
      LuxTestHelper.typeInElement(inputEL.nativeElement, 'Lorem ipsum');
      await LuxTestHelper.wait(fixture);
      // Prüfen
      let labelEl = fixture.debugElement.query(By.css('.lux-form-control-character-counter-authentic'));
      expect(labelEl.nativeElement.innerHTML.trim()).toContain('11/50');
      // Fokus deaktivieren
      formControlComponent.focused.set(false);
      await LuxTestHelper.wait(fixture);
      // Prüfen
      labelEl = fixture.debugElement.query(By.css('.lux-form-control-character-counter-authentic'));
      expect(labelEl.nativeElement.innerHTML.trim()).not.toContain('11/50');
    });

    it('sollte Counter-Label auch bei leerem Value anzeigen', async () => {
      // Vorbedingung
      testComponent.maxLength.set(50);
      await LuxTestHelper.wait(fixture);

      // Fokus aktivieren
      const formControlEl = fixture.debugElement.query(By.directive(LuxFormControlWrapperComponent))!;
      const formControlComponent = formControlEl.injector.get<LuxFormControlWrapperComponent>(LuxFormControlWrapperComponent);
      formControlComponent.focused.set(true);
      // Wert ändern
      const inputEL = fixture.debugElement.query(By.css('input'));
      LuxTestHelper.typeInElement(inputEL.nativeElement, '');
      await LuxTestHelper.wait(fixture);
      // Prüfen
      const labelEl = fixture.debugElement.query(By.css('.lux-form-control-character-counter-authentic'));
      expect(labelEl.nativeElement.innerHTML.trim()).toContain('0/50');
    });

    it('bei disabled sollte kein Wert gezeigt werden', async () => {
      // Vorbedingungen
      const inputEl = fixture.debugElement.query(By.css('input'));
      testComponent.maxLength.set(50);
      await LuxTestHelper.wait(fixture);

      // Fokus aktivieren
      const formControlEl = fixture.debugElement.query(By.directive(LuxFormControlWrapperComponent))!;
      const formControlComponent = formControlEl.injector.get<LuxFormControlWrapperComponent>(LuxFormControlWrapperComponent);
      formControlComponent.focused.set(true);

      // Input-Value setzen
      LuxTestHelper.typeInElement(inputEl.nativeElement, 'Lorem ipsum');
      await LuxTestHelper.wait(fixture);

      // Vorbedingungen testen
      let labelEl = fixture.debugElement.query(By.css('.lux-form-control-character-counter-authentic'));
      expect(labelEl.nativeElement.innerHTML.trim()).toContain('11/50');

      // TestComponent deaktivieren und Focus zurücksetzen
      formControlComponent.focused.set(false);
      testComponent.disabled.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      labelEl = fixture.debugElement.query(By.css('.lux-form-control-character-counter-authentic'));
      expect(inputEl.nativeElement.disabled).toBe(true);
      expect(labelEl.nativeElement.innerHTML.trim()).not.toContain('11/50');
    });
  });

  describe('luxClearable', () => {
    describe('innerhalb eines Formulars', () => {
      let fixture: ComponentFixture<LuxInputClearableInFormComponent>;
      let component: LuxInputClearableInFormComponent;
      let inputAc: LuxInputComponent;

      beforeEach(async () => {
        fixture = TestBed.createComponent(LuxInputClearableInFormComponent);
        await LuxTestHelper.wait(fixture);
        component = fixture.componentInstance;
        inputAc = fixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;
      });

      it('Sollte den Clear-Button anzeigen wenn ein Wert gesetzt ist', async () => {
        // Vorbedingungen testen
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeNull();

        // Änderungen durchführen
        component.formGroup.get('text')!.setValue('Hallo');
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeTruthy();
      });

      it('Sollte den Wert über den Clear-Button zurücksetzen', async () => {
        // Vorbedingungen testen
        component.formGroup.get('text')!.setValue('Hallo');
        await LuxTestHelper.wait(fixture);

        expect(component.formGroup.get('text')!.value).toEqual('Hallo');
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeTruthy();

        // Änderungen durchführen
        fixture.debugElement.query(By.css('.lux-input-clear-btn button')).nativeElement.click();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        expect(inputAc.formControl.value).toBeNull();
        expect(fixture.debugElement.query(By.css('input')).nativeElement.value).toEqual('');
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeNull();
      });

      it('Sollte den Clear-Button nicht anzeigen wenn readonly=true', async () => {
        // Änderungen durchführen
        component.formGroup.get('text')!.setValue('Hallo');
        component.readonly.set(true);
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeNull();
      });
    });

    describe('außerhalb eines Formulars', () => {
      let fixture: ComponentFixture<LuxInputClearableOutsideFormComponent>;
      let component: LuxInputClearableOutsideFormComponent;

      beforeEach(async () => {
        fixture = TestBed.createComponent(LuxInputClearableOutsideFormComponent);
        await LuxTestHelper.wait(fixture);
        component = fixture.componentInstance;
      });

      it('Sollte den Wert über den Clear-Button zurücksetzen', async () => {
        // Vorbedingungen testen
        component.value.set('Welt');
        await LuxTestHelper.wait(fixture);

        expect(component.value()).toEqual('Welt');
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeTruthy();

        // Änderungen durchführen
        fixture.debugElement.query(By.css('.lux-input-clear-btn button')).nativeElement.click();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen testen
        const inputAc: LuxInputComponent = fixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;
        expect(inputAc.formControl.value).toBeNull();
        expect(fixture.debugElement.query(By.css('input')).nativeElement.value).toEqual('');
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeNull();
      });
    });
  });

  describe('Input-Attribute', () => {
    let fixture: ComponentFixture<LuxInputAttributesComponent>;
    let testComponent: LuxInputAttributesComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputAttributesComponent);
      testComponent = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte im Label nicht "undefined" oder "null" anzeigen', async () => {
      // Vorbedingungen testen
      const label = fixture.debugElement.query(By.css('.lux-label-authentic'));
      expect(label.nativeElement.textContent.trim()).not.toEqual(undefined);
      expect(label.nativeElement.textContent.trim()).not.toEqual(null);

      // Änderungen durchführen
      testComponent.label.set(null);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(label.nativeElement.textContent.trim()).not.toEqual(undefined);
      expect(label.nativeElement.textContent.trim()).not.toEqual(null);

      // Änderungen durchführen
      testComponent.label.set(undefined);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(label.nativeElement.textContent.trim()).not.toEqual(undefined);
      expect(label.nativeElement.textContent.trim()).not.toEqual(null);
    });

    it('Sollte das Label anpassen', async () => {
      // Vorbedingungen testen
      let label = fixture.debugElement.query(By.css('.lux-label-authentic'));
      expect(label.nativeElement.textContent.trim()).toEqual('');

      // Änderungen durchführen
      testComponent.label.set('Lorem Ipsum');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      label = fixture.debugElement.query(By.css('.lux-label-authentic'));
      expect(label.nativeElement.textContent.trim()).toEqual('Lorem Ipsum');
    });

    it('Sollte den Hint anpassen', async () => {
      // Vorbedingungen testen
      let hint = fixture.debugElement.query(By.css('mat-hint'));
      expect(hint).toBeNull();

      // Änderungen durchführen
      testComponent.hint.set('Dolor Sit');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      hint = fixture.debugElement.query(By.css('mat-hint'));
      expect(hint.nativeElement.textContent.trim()).toEqual('Dolor Sit');
    });

    it('Sollte den Placeholder anpassen', async () => {
      // Vorbedingungen testen
      const input = fixture.debugElement.query(By.css('input'));
      expect(input.attributes['placeholder']).toBeFalsy();

      // Änderungen durchführen
      testComponent.placeholder.set('Amet');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(input.attributes['placeholder']).toEqual('Amet');
    });

    it('Sollte readonly sein', async () => {
      // Vorbedingungen testen
      const input = fixture.debugElement.query(By.css('input'));
      expect(input.attributes['readonly']).toBeFalsy();

      // Änderungen durchführen
      testComponent.readonly.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(input.attributes['readonly']).toEqual('true');
    });

    it('Sollte disabled sein', async () => {
      // Vorbedingungen testen
      const input = fixture.debugElement.query(By.css('input'));
      expect(input.nativeElement.disabled).toBe(false);

      // Änderungen durchführen
      testComponent.disabled.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(input.nativeElement.disabled).toBe(true);
    });

    it('Sollte den Fehler bei luxRequired=true nicht anzeigen, solange das Feld nicht touched ist', async () => {
      const luxInput: LuxInputComponent = fixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;

      testComponent.required.set(true);
      await LuxTestHelper.wait(fixture);

      expect(luxInput.formControl.touched).toBe(false);
      expect(fixture.debugElement.query(By.css('mat-error'))).toBeNull();
    });

    it('Sollte required sein', async () => {
      // Vorbedingungen testen
      const luxInput: LuxInputComponent = fixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;
      const input = fixture.debugElement.query(By.css('input'));
      expect(input.nativeElement.required).toEqual(false);

      // Änderungen durchführen
      testComponent.required.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(input.nativeElement.required).toEqual(true);

      // Änderungen durchführen
      luxInput.formControl.markAsTouched();
      luxInput.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(luxInput.formControl.valid).toBe(false);
      expect(luxInput.formControl.errors).not.toBeNull();
      expect(luxInput.formControl.errors!['required']).toBe(true);

      // Änderungen durchführen: luxRequired wieder deaktivieren (Issue #240 Regressionstest)
      testComponent.required.set(false);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(input.nativeElement.required).toEqual(false);
      luxInput.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);
      expect(luxInput.formControl.valid).toBe(true);
      expect(luxInput.formControl.errors).toBeNull();
    });

    it('Sollte CSS-Class für linksbündige Zahlen einbauen', async () => {
      // Vorbedingungen testen
      testComponent.type.set('number');
      await LuxTestHelper.wait(fixture);
      let inputLeftNumber = fixture.debugElement.query(By.css('input.lux-number-left'));
      expect(inputLeftNumber).toBeNull();

      // Änderungen durchführen
      testComponent.numberLeft.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      inputLeftNumber = fixture.debugElement.query(By.css('input.lux-number-left'));
      expect(inputLeftNumber).not.toBeNull();
    });

    it('Sollte luxValueChange angemessen oft aufrufen', async () => {
      // Vorbedingungen testen
      const spy = vi.spyOn(testComponent, 'valueChanged').mockReturnValue(undefined);
      await LuxTestHelper.wait(fixture);

      expect(spy).toHaveBeenCalledTimes(0);

      // Änderungen durchführen
      testComponent.value.set('a');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(spy).toHaveBeenCalledTimes(1);

      // Änderungen durchführen
      testComponent.value.set('b');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(spy).toHaveBeenCalledTimes(2);

      // Änderungen durchführen
      // Absichtlich denselben Wert nochmal, sollte nichts auslösen
      testComponent.value.set('b');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(spy).toHaveBeenCalledTimes(2);
    });
  });

  describe('luxMin, luxMax und luxStep (luxType="number")', () => {
    let fixture: ComponentFixture<LuxInputNumberLimitsComponent>;
    let testComponent: LuxInputNumberLimitsComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputNumberLimitsComponent);
      testComponent = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte min, max und step als Attribute am Zahlenfeld setzen', async () => {
      const input = fixture.debugElement.query(By.css('input[type="number"]'));
      expect(input.nativeElement.getAttribute('min')).toBeNull();
      expect(input.nativeElement.getAttribute('max')).toBeNull();
      expect(input.nativeElement.getAttribute('step')).toBeNull();

      testComponent.min.set(0);
      testComponent.max.set(100);
      testComponent.step.set(5);
      await LuxTestHelper.wait(fixture);

      expect(input.nativeElement.getAttribute('min')).toEqual('0');
      expect(input.nativeElement.getAttribute('max')).toEqual('100');
      expect(input.nativeElement.getAttribute('step')).toEqual('5');
    });

    it('Sollte die Attribute wieder entfernen, wenn die Grenzen aufgehoben werden', async () => {
      const input = fixture.debugElement.query(By.css('input[type="number"]'));
      testComponent.min.set(10);
      testComponent.max.set(20);
      testComponent.step.set(2);
      await LuxTestHelper.wait(fixture);
      expect(input.nativeElement.getAttribute('min')).toEqual('10');

      testComponent.min.set(undefined);
      testComponent.max.set(undefined);
      testComponent.step.set(undefined);
      await LuxTestHelper.wait(fixture);

      expect(input.nativeElement.getAttribute('min')).toBeNull();
      expect(input.nativeElement.getAttribute('max')).toBeNull();
      expect(input.nativeElement.getAttribute('step')).toBeNull();
    });

    it('Sollte bei einem Wert außerhalb von luxMin/luxMax keinen Angular-Validierungsfehler erzeugen', async () => {
      const luxInput: LuxInputComponent = fixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;
      const input = fixture.debugElement.query(By.css('input[type="number"]'));
      testComponent.min.set(0);
      testComponent.max.set(100);
      await LuxTestHelper.wait(fixture);

      await LuxTestHelper.setInputValue(input.nativeElement, '150', fixture);
      await LuxTestHelper.wait(fixture);

      expect(luxInput.formControl.value as unknown).toEqual(150);
      expect(luxInput.formControl.errors).toBeNull();
    });
  });

  describe('luxAriaDescribedby', () => {
    let fixture: ComponentFixture<LuxInputDescribedbyComponent>;
    let testComponent: LuxInputDescribedbyComponent;
    let luxInput: LuxInputComponent;
    let input: HTMLInputElement;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputDescribedbyComponent);
      testComponent = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);
      luxInput = fixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;
      input = fixture.debugElement.query(By.css('input')).nativeElement;
    });

    it('Sollte die externe Id vor die eigene Hinweis-Id stellen', async () => {
      testComponent.hint.set('Ein Hinweis');
      await LuxTestHelper.wait(fixture);
      expect(input.getAttribute('aria-describedby')).toEqual(luxInput.uid() + '-hint');

      testComponent.describedby.set('externe-meldung');
      await LuxTestHelper.wait(fixture);

      expect(input.getAttribute('aria-describedby')).toEqual('externe-meldung ' + luxInput.uid() + '-hint');
    });

    it('Sollte nur die externe Id liefern, wenn es weder Hinweis noch Fehler gibt', async () => {
      expect(input.getAttribute('aria-describedby')).toBeNull();

      testComponent.describedby.set('externe-meldung');
      await LuxTestHelper.wait(fixture);

      expect(input.getAttribute('aria-describedby')).toEqual('externe-meldung');
    });

    it('Sollte bei luxNoBottomLabel auf den nur für Screenreader sichtbaren Fehler verweisen, außer eine externe Id ersetzt ihn', async () => {
      testComponent.required.set(true);
      await LuxTestHelper.wait(fixture);
      luxInput.formControl.markAsTouched();
      luxInput.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);
      expect(luxInput.errorMessage()).toBeTruthy();
      expect(input.getAttribute('aria-describedby')).toEqual(luxInput.uid() + '-error');

      testComponent.noBottomLabel.set(true);
      await LuxTestHelper.wait(fixture);

      const error: HTMLElement = fixture.debugElement.query(By.css('mat-error.lux-sr-only')).nativeElement;
      expect(error.textContent?.trim()).toBe(luxInput.errorMessage());
      expect(fixture.debugElement.query(By.css('.lux-form-control-misc-authentic'))).toBeNull();
      expect(input.getAttribute('aria-describedby')).toBe(error.id);

      testComponent.describedby.set('externe-meldung');
      await LuxTestHelper.wait(fixture);

      expect(fixture.debugElement.query(By.css('mat-error'))).toBeNull();
      expect(input.getAttribute('aria-describedby')).toEqual('externe-meldung');

      testComponent.noBottomLabel.set(false);
      await LuxTestHelper.wait(fixture);

      const visibleError: HTMLElement = fixture.debugElement.query(By.css('mat-error')).nativeElement;
      expect(visibleError.classList).not.toContain('lux-sr-only');
      expect(input.getAttribute('aria-describedby')).toEqual('externe-meldung ' + visibleError.id);
    });

    it('Sollte bei luxNoLabels auf den nur für Screenreader sichtbaren Fehler und nicht auf den Hinweis verweisen', async () => {
      testComponent.hint.set('Ein Hinweis');
      testComponent.noLabels.set(true);
      await LuxTestHelper.wait(fixture);
      expect(fixture.debugElement.query(By.css('mat-hint'))).toBeNull();
      expect(input.hasAttribute('aria-describedby')).toBe(false);

      testComponent.required.set(true);
      await LuxTestHelper.wait(fixture);
      luxInput.formControl.markAsTouched();
      luxInput.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);

      const error: HTMLElement = fixture.debugElement.query(By.css('mat-error.lux-sr-only')).nativeElement;
      expect(error.textContent?.trim()).toBe(luxInput.errorMessage());
      expect(input.getAttribute('aria-describedby')).toBe(error.id);
    });

    it('Sollte bei luxReadonly nicht auf die ausgeblendete Fehlerzeile verweisen', async () => {
      testComponent.required.set(true);
      testComponent.hint.set('Ein Hinweis');
      await LuxTestHelper.wait(fixture);
      luxInput.formControl.markAsTouched();
      luxInput.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);
      expect(input.getAttribute('aria-describedby')).toEqual(luxInput.uid() + '-error');

      testComponent.readonly.set(true);
      await LuxTestHelper.wait(fixture);

      expect(fixture.debugElement.query(By.css('mat-error'))).toBeNull();
      expect(input.getAttribute('aria-describedby')).toEqual(luxInput.uid() + '-hint');
    });

    it('Sollte nach reset() eines fehlerhaften Feldes wieder auf den Hinweis verweisen', async () => {
      const resetFixture = TestBed.createComponent(LuxInputDescribedbyResetComponent);
      await LuxTestHelper.wait(resetFixture);
      const resetInput: HTMLInputElement = resetFixture.debugElement.query(By.css('input')).nativeElement;
      const resetLuxInput: LuxInputComponent = resetFixture.debugElement.query(By.directive(LuxInputComponent)).componentInstance;

      resetFixture.componentInstance.form.controls.name.markAsTouched();
      resetFixture.componentInstance.form.controls.name.updateValueAndValidity();
      await LuxTestHelper.wait(resetFixture);
      expect(resetInput.getAttribute('aria-describedby')).toEqual(resetLuxInput.uid() + '-error');
      expect(resetFixture.debugElement.query(By.css('mat-error'))).not.toBeNull();

      resetFixture.componentInstance.form.reset();
      await LuxTestHelper.wait(resetFixture);

      expect(resetFixture.debugElement.query(By.css('mat-error'))).toBeNull();
      expect(resetInput.getAttribute('aria-describedby')).toEqual(resetLuxInput.uid() + '-hint');
    });
  });

  describe('A11y', () => {
    let fixture: ComponentFixture<LuxInputA11yComponent>;
    let testComponent: LuxInputA11yComponent;

    beforeAll(() => {
      LuxA11yTestHelper.addA11yMatchers();
    });

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxInputA11yComponent);
      testComponent = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('sollte keine Barrierefreiheitsverletzungen haben (leer)', async () => {
      await LuxTestHelper.wait(fixture);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('sollte keine Barrierefreiheitsverletzungen haben (disabled)', async () => {
      testComponent.disabled.set(true);
      await LuxTestHelper.wait(fixture);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('sollte keine Barrierefreiheitsverletzungen haben (readonly)', async () => {
      testComponent.readonly.set(true);
      await LuxTestHelper.wait(fixture);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('sollte keine Barrierefreiheitsverletzungen haben (required)', async () => {
      testComponent.required.set(true);
      await LuxTestHelper.wait(fixture);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('sollte keine Barrierefreiheitsverletzungen haben (luxNoTopLabel, Label nur visuell versteckt)', async () => {
      testComponent.noTopLabel.set(true);
      await LuxTestHelper.wait(fixture);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('sollte aria-invalid erst setzen, wenn das ungültige Feld berührt wurde', async () => {
      const formFixture = TestBed.createComponent(LuxInputAriaInvalidFormComponent);
      await LuxTestHelper.wait(formFixture);
      const control = formFixture.componentInstance.formGroup.controls.text;
      const input: HTMLInputElement = formFixture.debugElement.query(By.css('input')).nativeElement;

      await LuxTestHelper.setInputValue(input, 'ab', formFixture);
      expect(control.invalid).toBe(true);
      expect(input.getAttribute('aria-invalid')).toEqual('false');

      control.markAsTouched();
      await LuxTestHelper.wait(formFixture);
      expect(input.getAttribute('aria-invalid')).toEqual('true');

      await LuxTestHelper.setInputValue(input, 'abcd', formFixture);
      expect(input.getAttribute('aria-invalid')).toEqual('false');
    });
  });
});

@Component({
  template: `
    <div [formGroup]="formGroup">
      <lux-input luxLabel="Text" luxControlBinding="text" />
    </div>
  `,
  imports: [ReactiveFormsModule, LuxInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
class LuxInputAriaInvalidFormComponent {
  readonly formGroup = new FormGroup({
    text: new FormControl<string | null>(null, Validators.minLength(3))
  });
}

// Bedingter required-Validator bei gefülltem Feld: Der Status bleibt beim Umschalten VALID. Damit markiert
// Angular kein Template über das Status-Signal, und ein OnPush-Host bzw. zoneless würde nicht geprüft.
describe('LuxInputComponent: bedingtes required ohne Statuswechsel (Issue #318)', () => {
  const providers = [
    LuxConsoleService,
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    provideHttpClientTesting(),
    provideLuxTranslocoTesting()
  ];

  function expectRequired(fixture: ComponentFixture<LuxInputConditionalRequiredOnPushComponent>, required: boolean) {
    const luxInput: LuxInputComponent = fixture.debugElement.query(By.css('#firma')).componentInstance;
    const labelEl: HTMLElement = fixture.debugElement.query(By.css('#firma label')).nativeElement;

    expect(fixture.componentInstance.formGroup.get('firma')!.valid).toBe(true);
    expect(luxInput.luxRequired()).toBe(required);
    expect(labelEl.textContent!.includes('*')).toBe(required);
  }

  describe('OnPush-Host', () => {
    beforeEach(() => TestBed.configureTestingModule({ providers }));

    it('Sollte den Stern ohne Event im Template aktualisieren', async () => {
      const fixture = TestBed.createComponent(LuxInputConditionalRequiredOnPushComponent);
      await LuxTestHelper.wait(fixture);
      expectRequired(fixture, false);

      fixture.componentInstance.setSelbststaendig(true);
      await LuxTestHelper.wait(fixture);
      expectRequired(fixture, true);

      fixture.componentInstance.setSelbststaendig(false);
      await LuxTestHelper.wait(fixture);
      expectRequired(fixture, false);
    });
  });

  describe('zoneless', () => {
    beforeEach(() => TestBed.configureTestingModule({ providers: [...providers, provideZonelessChangeDetection()] }));

    it('Sollte den Stern ohne Event im Template aktualisieren', async () => {
      const fixture = TestBed.createComponent(LuxInputConditionalRequiredOnPushComponent);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expectRequired(fixture, false);

      fixture.componentInstance.setSelbststaendig(true);
      await fixture.whenStable();
      expectRequired(fixture, true);

      fixture.componentInstance.setSelbststaendig(false);
      await fixture.whenStable();
      expectRequired(fixture, false);
    });
  });
});

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxControlBinding="text" [luxClearable]="true" [luxReadonly]="readonly()"></lux-input>
    </form>
  `,
  imports: [ReactiveFormsModule, LuxInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
class LuxInputClearableInFormComponent {
  readonly = signal(false);

  formGroup = new FormGroup({
    text: new FormControl<string | null>(null)
  });
}

@Component({
  template: ` <lux-input luxLabel="Text" [(luxValue)]="value" [luxClearable]="true"></lux-input> `,
  imports: [LuxInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
class LuxInputClearableOutsideFormComponent {
  value = signal<string | null>(null);
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <!-- Inputs vom Typ 'number' -->
      <lux-input [luxType]="fieldType" luxControlBinding="amount01" id="amount01"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount02" id="amount02"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount03" id="amount03"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount04" id="amount04"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount05" id="amount05"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount06" id="amount06"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount07" id="amount07"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount08" id="amount08"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount09" id="amount09"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount10" id="amount10"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount11" id="amount11"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount12" id="amount12"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount13" id="amount13"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount14" id="amount14"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount15" id="amount15"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount16" id="amount16"></lux-input>
      <lux-input [luxType]="fieldType" luxControlBinding="amount17" id="amount17"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputWerteInsideFormComponent {
  fieldType = 'number';

  formGroup = new FormGroup({
    amount01: new FormControl<number>(0, { nonNullable: true }),
    amount02: new FormControl<number>(0, { nonNullable: true }),
    amount03: new FormControl<number>(0, { nonNullable: true }),
    amount04: new FormControl<number>(0, { nonNullable: true }),
    amount05: new FormControl<number>(0, { nonNullable: true }),
    amount06: new FormControl<number>(0, { nonNullable: true }),
    amount07: new FormControl<number>(0, { nonNullable: true }),
    amount08: new FormControl<number>(0, { nonNullable: true }),
    amount09: new FormControl<number>(0, { nonNullable: true }),
    amount10: new FormControl<number>(0, { nonNullable: true }),
    amount11: new FormControl<number>(0, { nonNullable: true }),
    amount12: new FormControl<number>(0, { nonNullable: true }),
    amount13: new FormControl<number>(0, { nonNullable: true }),
    amount14: new FormControl<number>(0, { nonNullable: true }),
    amount15: new FormControl<number>(0, { nonNullable: true }),
    amount16: new FormControl<number>(0, { nonNullable: true }),
    amount17: new FormControl<number>(0, { nonNullable: true })
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <!-- Inputs vom Typ 'number' -->
      <lux-input [luxType]="fieldType" luxControlBinding="amount0" id="amount0"></lux-input>
      <lux-input luxType="number" luxControlBinding="amount1" id="amount1"></lux-input>
      <input matInput type="number" formControlName="amount2" id="amount2" />

      <!-- Inputs vom Typ 'text' -->
      <lux-input luxControlBinding="text" id="text"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputInsideFormComponent {
  fieldType = 'number';

  formGroup = new FormGroup({
    amount0: new FormControl<number>(0, { nonNullable: true }),
    amount1: new FormControl<number>(0, { nonNullable: true }),
    amount2: new FormControl<number>(0, { nonNullable: true }),
    text: new FormControl<string | null>(null)
  });
}

// Hinweis: Diese Testkomponente setzt [luxRequired] bewusst innerhalb einer Reactive Form.
// Das löst logger.error() aus (korrektes Framework-Verhalten), ist aber für den Regressionstest
// von Issue #240 notwendig, um sicherzustellen, dass bestehende FormControl-Validatoren nicht
// durch die luxRequired-Bindung überschrieben werden.
@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input [luxRequired]="required()" luxControlBinding="text" id="text"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputRequiredReactiveFormComponent {
  required = signal(true);

  formGroup = new FormGroup({
    text: new FormControl<string | null>(null, [Validators.required, Validators.minLength(3), startsWithLuxValidator])
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxControlBinding="text" id="text"></lux-input>
    </form>
  `,
  imports: [ReactiveFormsModule, LuxInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
class LuxInputExternalRequiredToggleComponent {
  formGroup = new FormGroup({
    text: new FormControl<string | null>(null)
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Text A" luxControlBinding="text" id="textA"></lux-input>
      <lux-input luxLabel="Text B" luxControlBinding="text" id="textB"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputSharedControlComponent {
  formGroup = new FormGroup({
    text: new FormControl<string | null>(null)
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Text" luxControlBinding="text" id="text"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputInitialRequiredComponent {
  formGroup = new FormGroup({
    text: new FormControl<string | null>(null, Validators.required)
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Text" luxControlBinding="text" id="text"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputThrowingValidatorComponent {
  formGroup = new FormGroup({
    text: new FormControl<string>('abc', {
      nonNullable: true,
      validators: (control: AbstractControl) => ((control.value as string).trim().length === 0 ? { blank: true } : null)
    })
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Nachname" luxControlBinding="nachname" id="nachname"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputComposedRequiredComponent {
  formGroup = new FormGroup({
    nachname: new FormControl<string | null>('', Validators.compose([Validators.required, Validators.maxLength(30)]))
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Firma" luxControlBinding="firma" id="firma"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputConditionalRequiredComponent {
  selbststaendig = false;

  formGroup = new FormGroup({
    firma: new FormControl<string | null>(null, (control: AbstractControl) => (this.selbststaendig ? Validators.required(control) : null))
  });
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Firma" luxControlBinding="firma" id="firma"></lux-input>
    </form>
  `,
  imports: [ReactiveFormsModule, LuxInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
class LuxInputConditionalRequiredOnPushComponent {
  private selbststaendig = false;

  formGroup = new FormGroup({
    firma: new FormControl<string | null>('ACME', (control: AbstractControl) => (this.selbststaendig ? Validators.required(control) : null))
  });

  // Umschalten ohne Event im Template, z.B. aus einer Subscription heraus.
  setSelbststaendig(selbststaendig: boolean) {
    this.selbststaendig = selbststaendig;
    this.formGroup.get('firma')!.updateValueAndValidity();
  }
}

@Component({
  template: `
    <form [formGroup]="formGroup">
      <lux-input luxLabel="Passwort" luxControlBinding="password" id="password"></lux-input>
      <lux-input luxLabel="Passwort bestätigen" luxControlBinding="confirm" id="confirm"></lux-input>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxInputComponent]
})
class LuxInputSideEffectValidatorComponent {
  mismatchCount = 0;

  formGroup = new FormGroup({
    // Validator mit Seiteneffekt auf ein anderes Control (Muster "Passwort bestätigen").
    password: new FormControl<string | null>('geheim', (control: AbstractControl) => {
      const confirm = control.parent?.get('confirm');
      const mismatch = !!confirm && confirm.value !== control.value;
      if (mismatch) {
        this.mismatchCount++;
      }
      confirm?.setErrors(mismatch ? { mismatch: true } : null);
      return null;
    }),
    confirm: new FormControl<string | null>('geheim')
  });
}

@Component({
  template: `
    <!-- Inputs vom Typ 'number' -->
    <lux-input
      luxLabel="amount0"
      luxPlaceholder="amount0"
      [luxType]="fieldType"
      [(luxValue)]="amount0"
      id="amount0"
      [luxControlValidators]="validators()"
    ></lux-input>
    <lux-input
      luxLabel="amount1"
      luxPlaceholder="amount1"
      luxType="number"
      [(luxValue)]="amount1"
      id="amount1"
      [luxControlValidators]="validators()"
    ></lux-input>
    <input matInput placeholder="amount2" type="number" [(ngModel)]="amount2" id="amount2" />

    <!-- Inputs vom Typ 'text' -->
    <lux-input luxLabel="myText" [(luxValue)]="myText" id="text" [luxControlValidators]="validators()"></lux-input>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ReactiveFormsModule, LuxInputComponent]
})
class LuxInputOutsideFormComponent {
  fieldType = 'number';

  amount0 = signal(0);
  amount1 = signal(0);
  amount2 = 0;
  myText = signal('');
  validators = signal<ValidatorFnType | undefined>(undefined);
}

@Component({
  template: `
    <lux-input luxLabel="amount0" luxPlaceholder="amount0">
      @if (showPrefix()) {
        <lux-input-prefix>prefix</lux-input-prefix>
      }
      @if (showSuffix()) {
        <lux-input-suffix>suffix</lux-input-suffix>
      }
    </lux-input>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent, LuxInputSuffixComponent, LuxInputPrefixComponent]
})
class LuxInputWithPrefixComponent {
  showPrefix = signal<boolean | undefined>(undefined);
  showSuffix = signal<boolean | undefined>(undefined);
}

@Component({
  template: `
    <lux-input
      [luxType]="type()"
      [luxLabel]="$any(label())"
      [luxHint]="hint()"
      [luxReadonly]="readonly()"
      [luxPlaceholder]="placeholder()"
      [luxDisabled]="disabled()"
      [luxRequired]="required()"
      [luxNumberAlignLeft]="numberLeft()"
      (luxValueChange)="valueChanged()"
      [luxValue]="value()"
    >
    </lux-input>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent]
})
class LuxInputAttributesComponent {
  type = signal('text');
  label = signal<string | null | undefined>(undefined);
  hint = signal<string>('');
  placeholder = signal<string>('');
  readonly = signal(false);
  disabled = signal<boolean>(false);
  required = signal(false);
  numberLeft = signal<boolean>(false);
  value = signal<string | undefined>(undefined);

  valueChanged() {}
}

@Component({
  template: `
    <lux-input [luxType]="type" luxLabel="Label" [luxHint]="hint" [luxDisabled]="disabled()" [luxMaxLength]="maxLength()"> </lux-input>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent]
})
class LuxInputCounterLabelComponent {
  type = 'text';
  hint = '';
  disabled = signal<boolean>(false);
  maxLength = signal<number>(0);
}

@Component({
  template: `
    <lux-input
      luxLabel="Label"
      [luxDisabled]="disabled()"
      [luxReadonly]="readonly()"
      [luxRequired]="required()"
      [luxNoTopLabel]="noTopLabel()"
    ></lux-input>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent]
})
class LuxInputA11yComponent {
  disabled = signal(false);
  readonly = signal(false);
  required = signal(false);
  noTopLabel = signal(false);
}

@Component({
  template: ` <lux-input luxType="number" luxLabel="Anzahl" [luxMin]="min()" [luxMax]="max()" [luxStep]="step()" /> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent]
})
class LuxInputNumberLimitsComponent {
  min = signal<number | undefined>(undefined);
  max = signal<number | undefined>(undefined);
  step = signal<number | undefined>(undefined);
}

@Component({
  template: `
    <lux-input
      luxLabel="Anzahl"
      [luxHint]="hint()"
      [luxRequired]="required()"
      [luxNoBottomLabel]="noBottomLabel()"
      [luxNoLabels]="noLabels()"
      [luxReadonly]="readonly()"
      [luxAriaDescribedby]="describedby()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent]
})
class LuxInputDescribedbyComponent {
  hint = signal('');
  required = signal(false);
  readonly = signal(false);
  noBottomLabel = signal(false);
  noLabels = signal(false);
  describedby = signal<string | undefined>(undefined);
}

@Component({
  template: `
    <form [formGroup]="form">
      <lux-input luxLabel="Name" luxHint="Ein Hinweis" luxControlBinding="name" />
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxInputComponent, ReactiveFormsModule]
})
class LuxInputDescribedbyResetComponent {
  form = new FormGroup({ name: new FormControl<string | null>(null, Validators.required) });
}
