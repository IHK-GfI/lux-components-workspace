import { describe, it, beforeAll, beforeEach, afterEach, expect, vi } from 'vitest';
// noinspection DuplicatedCode

import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { LuxA11yTestHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { LuxChipColor } from '../../lux-util/lux-colors.enum';
import { LuxConsoleService } from '../../lux-util/lux-console.service';
import { LuxChipsComponent, LuxChipsOrientation } from './lux-chips.component';
import { LuxChipGroupComponent } from './lux-chips-subcomponents/lux-chip-group.component';
import { LuxChipComponent } from './lux-chips-subcomponents/lux-chip.component';

describe('LuxChipComponent-Authentic', () => {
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

  describe('Allgemein', () => {
    let fixture: ComponentFixture<ChipsComponent>;
    let testComponent: ChipsComponent;
    let chipsComponent: LuxChipsComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(ChipsComponent);
      testComponent = fixture.componentInstance;
      chipsComponent = fixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte Chips und ChipGroups darstellen', async () => {
      // Vorbedingungen testen
      let chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(0);

      // Änderungen durchführen
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(4);

      // Änderungen durchführen
      testComponent.addMockGroupLabels();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(7);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte die Farbklassen der Chips setzen (ohne Farbe und unbekannte Werte neutral)', async () => {
      // Änderungen durchführen
      testComponent.chips.set([
        { label: 'Ohne Farbe', color: undefined, removable: true, disabled: false, selected: false },
        { label: 'Primary', color: 'primary', removable: true, disabled: false, selected: false },
        { label: 'Warn', color: 'warn', removable: true, disabled: false, selected: false },
        { label: 'Accent', color: 'accent', removable: true, disabled: false, selected: false },
        { label: 'Neutral', color: 'neutral', removable: true, disabled: false, selected: false },
        { label: 'Unbekannt', color: 'gelb' as unknown as LuxChipColor, removable: true, disabled: false, selected: false }
      ]);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      const chipElements: HTMLElement[] = fixture.debugElement.queryAll(By.css('mat-chip-row')).map((de) => de.nativeElement);
      const colorClasses = chipElements.map((chip) => Array.from(chip.classList).filter((c) => c.startsWith('lux-chip-color-')));
      expect(colorClasses).toEqual([
        ['lux-chip-color-neutral'],
        ['lux-chip-color-primary'],
        ['lux-chip-color-warn'],
        ['lux-chip-color-accent'],
        ['lux-chip-color-neutral'],
        ['lux-chip-color-neutral']
      ]);
      // Material kennt "neutral" nicht, die Klasse bleibt wie ohne Farbe bei mat-primary.
      expect(chipElements[4].classList).toContain('mat-primary');
      expect(chipElements[2].classList).toContain('mat-warn');
    });

    it('Sollte die Farbklasse der Chip-Group setzen', async () => {
      // Vorbedingungen testen
      testComponent.addMockGroupLabels();
      await LuxTestHelper.wait(fixture);

      let groupChips: HTMLElement[] = fixture.debugElement.queryAll(By.css('mat-chip-row')).map((de) => de.nativeElement);
      expect(groupChips.length).toBe(3);
      groupChips.forEach((chip) => expect(chip.classList).toContain('lux-chip-color-neutral'));

      // Änderungen durchführen
      testComponent.groupColor.set('accent');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      groupChips = fixture.debugElement.queryAll(By.css('mat-chip-row')).map((de) => de.nativeElement);
      groupChips.forEach((chip) => {
        expect(chip.classList).toContain('lux-chip-color-accent');
        expect(chip.classList).not.toContain('lux-chip-color-neutral');
      });

      // Änderungen durchführen
      testComponent.groupColor.set('neutral');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      groupChips = fixture.debugElement.queryAll(By.css('mat-chip-row')).map((de) => de.nativeElement);
      groupChips.forEach((chip) => expect(chip.classList).toContain('lux-chip-color-neutral'));
    });

    it('Sollte das Label ausblenden, wenn kein Input erlaubt ist', async () => {
      testComponent.inputAllowed.set(false);
      testComponent.inputLabelAlwaysVisible.set(false);
      await LuxTestHelper.wait(fixture);

      const labelElement = fixture.debugElement.query(By.css('.lux-form-label-authentic'));
      expect(labelElement).toBeNull();
    });

    it('Sollte das Label anzeigen, wenn luxInputLabelAlwaysVisible aktiv ist', async () => {
      testComponent.inputAllowed.set(false);
      testComponent.inputLabelAlwaysVisible.set(true);
      await LuxTestHelper.wait(fixture);

      const labelElement = fixture.debugElement.query(By.css('.lux-form-label-authentic'));
      expect(labelElement).not.toBeNull();
      expect(labelElement!.nativeElement.textContent).toContain('Neu');
    });

    it('Sollte das Label anzeigen, wenn luxInputAllowed aktiv ist', async () => {
      testComponent.inputAllowed.set(true);
      testComponent.inputLabelAlwaysVisible.set(false);
      await LuxTestHelper.wait(fixture);

      const labelElement = fixture.debugElement.query(By.css('.lux-form-label-authentic'));
      expect(labelElement).not.toBeNull();
      expect(labelElement!.nativeElement.textContent).toContain('Neu');
    });

    it('Sollte alle Chips deaktivieren', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      let disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-disabled'));
      expect(disabledChipElements.length).toBe(0);

      // Änderungen durchführen
      testComponent.disabled.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-disabled'));
      expect(disabledChipElements.length).toBe(7);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte alle Grouped-Chips deaktivieren', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      let disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-disabled'));
      expect(disabledChipElements.length).toBe(0);

      // Änderungen durchführen
      testComponent.groupDisabled.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-disabled'));
      expect(disabledChipElements.length).toBe(3);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte einzelne Chips deaktivieren', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      let disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-disabled'));
      expect(disabledChipElements.length).toBe(0);

      // Änderungen durchführen
      testComponent.chips.update((chips) => {
        chips[0].disabled = true;
        chips[1].disabled = true;
        return [...chips];
      });
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-disabled'));
      expect(disabledChipElements.length).toBe(2);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte alle Grouped-Chips unlöschbar machen', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      let disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-remove'));
      expect(disabledChipElements.length).toBe(7);

      // Änderungen durchführen
      testComponent.groupRemovable.set(false);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-remove'));
      expect(disabledChipElements.length).toBe(4);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte einzelne Chips unlöschbar machen', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      let disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-remove'));
      expect(disabledChipElements.length).toBe(7);

      // Änderungen durchführen
      testComponent.chips.update((chips) => {
        chips[0].removable = false;
        chips[1].removable = false;
        return [...chips];
      });
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      disabledChipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-remove'));
      expect(disabledChipElements.length).toBe(5);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte neue Chips über das Input hinzufügen', async () => {
      // Vorbedingungen testen
      const spy = vi.spyOn(testComponent, 'chipAdded');
      let chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(0);

      // Änderungen durchführen
      testComponent.inputAllowed.set(true);
      await LuxTestHelper.wait(fixture);
      chipsComponent.add('test');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(1);
      expect(spy).toHaveBeenCalledTimes(1);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte neue Grouped-Chips über das Input hinzufügen', async () => {
      // Vorbedingungen testen
      const spy = vi.spyOn(testComponent, 'groupChipAdded').mockReturnValue(undefined);
      let chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(0);

      // Änderungen durchführen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      testComponent.inputAllowed.set(true);
      await LuxTestHelper.wait(fixture);
      chipsComponent.add('test');
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      chipElements = fixture.debugElement.queryAll(By.css('mat-chip-row'));
      expect(chipElements.length).toBe(1);
      expect(spy).toHaveBeenCalledTimes(1);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte Chips bei Click auf Remove-Icon entfernen', async () => {
      // Vorbedingungen testen
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);

      let chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(4);

      // Änderungen durchführen
      const removeButtonElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-remove'));
      removeButtonElements[0].nativeElement.click();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(3);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte Grouped-Chips bei Click auf Remove-Icon entfernen', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      await LuxTestHelper.wait(fixture);

      let chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(3);

      // Änderungen durchführen
      const removeButtonElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip-remove'));
      removeButtonElements[0].nativeElement.click();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(2);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte Chips über Autocomplete hinzufügen', async () => {
      // Vorbedingungen testen
      testComponent.addMockChips();
      testComponent.inputAllowed.set(true);
      testComponent.autocomplete.set(true);
      testComponent.autocompleteOptions.set(['Option 1', 'Option 2', 'Option 3']);
      await LuxTestHelper.wait(fixture);

      let chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(4);

      // Änderungen durchführen
      const inputElement = fixture.debugElement.query(By.css('input'));
      await LuxTestHelper.typeInElementAsync('Option 1', fixture, inputElement.nativeElement, async () => {
        const optionElement = document.querySelector('mat-option') as HTMLElement;
        optionElement.click();
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen prüfen
        chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
        expect(chipElements.length).toBe(5);
        expect(inputElement.nativeElement.textContent).toBe('');
      });
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte eine einzelne FilteredOption als neuen Chip ergänzen', async () => {
      // Vorbedingungen testen
      testComponent.addMockChips();
      testComponent.inputAllowed.set(true);
      testComponent.autocomplete.set(true);
      testComponent.autocompleteOptions.set(['Option 1', 'Option 2', 'Option 3']);
      await LuxTestHelper.wait(fixture);

      let chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(4);

      // Änderungen durchführen
      const inputElement = fixture.debugElement.query(By.css('input'));
      chipsComponent.inputValue$.next('1');
      // Eigentlich muss ein "blur"-Event stattfinden, um die Options auszublenden, wir machen das im Test per Hand.
      vi.spyOn(chipsComponent.matAutocomplete()!, 'isOpen', 'get').mockReturnValue(false);

      await LuxTestHelper.typeInElementAsync('1', fixture, inputElement.nativeElement, async () => {
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        // Nachbedingungen prüfen
        chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
        expect(chipElements.length).toBe(5);
        expect(inputElement.nativeElement.textContent).toBe('');
        expect(chipElements[chipElements.length - 1].nativeElement.textContent.trim()).toContain('Option 1');
      });
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte die angeklickten Chips als Event ausgeben', async () => {
      // Vorbedingungen testen
      await LuxTestHelper.wait(fixture);
      testComponent.chipGroup.set(testComponent.chipGroupComponent());
      await LuxTestHelper.wait(fixture);
      testComponent.addMockGroupLabels();
      testComponent.addMockChips();
      await LuxTestHelper.wait(fixture);
      const spy = vi.spyOn(testComponent, 'chipClicked').mockReturnValue(undefined);

      const chipElements = fixture.debugElement.queryAll(By.css('.mat-mdc-chip'));
      expect(chipElements.length).toBe(7);

      // Änderungen durchführen
      chipElements[0].nativeElement.click();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen prüfen
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(0);
      await LuxTestHelper.wait(fixture);
    });
  });

  describe('Formular', () => {
    it('Sollte aria-invalid am Eingabefeld dem angezeigten Fehler folgen lassen', async () => {
      const localFixture = TestBed.createComponent(LuxFormRequiredValueComponent);
      const testComponent = localFixture.componentInstance;
      await LuxTestHelper.wait(localFixture);
      const inputEl: HTMLInputElement = localFixture.debugElement.query(By.css('input')).nativeElement;
      expect(inputEl.getAttribute('aria-invalid')).toEqual('false');

      testComponent.form.get('names')!.markAsTouched();
      await LuxTestHelper.wait(localFixture);
      expect(inputEl.getAttribute('aria-invalid')).toEqual('true');

      testComponent.form.get('names')!.setValue(['Emma']);
      await LuxTestHelper.wait(localFixture);
      expect(inputEl.getAttribute('aria-invalid')).toEqual('false');
    });

    it('Sollte die Fehlermeldung per aria-describedby mit dem Eingabefeld verknüpfen', async () => {
      const localFixture = TestBed.createComponent(LuxFormRequiredValueComponent);
      const testComponent = localFixture.componentInstance;
      await LuxTestHelper.wait(localFixture);
      const inputEl: HTMLInputElement = localFixture.debugElement.query(By.css('input')).nativeElement;
      expect(inputEl.hasAttribute('aria-describedby')).toBe(false);

      testComponent.form.get('names')!.markAsTouched();
      await LuxTestHelper.wait(localFixture);
      const errorEl: HTMLElement = localFixture.debugElement.query(By.css('mat-error')).nativeElement;
      expect(inputEl.getAttribute('aria-describedby')).toEqual(errorEl.id);

      testComponent.form.get('names')!.setValue(['Emma']);
      await LuxTestHelper.wait(localFixture);
      expect(inputEl.hasAttribute('aria-describedby')).toBe(false);
    });

    it('Sollte den Hinweis per aria-describedby mit dem Eingabefeld verknüpfen', async () => {
      const localFixture = TestBed.createComponent(LuxChipsHintComponent);
      await LuxTestHelper.wait(localFixture);

      const inputEl: HTMLInputElement = localFixture.debugElement.query(By.css('input')).nativeElement;
      const hintEl: HTMLElement = localFixture.debugElement.query(By.css('mat-hint')).nativeElement;
      expect(inputEl.getAttribute('aria-describedby')).toEqual(hintEl.id);
    });

    it('Sollte aria-invalid ohne Eingabefeld am Grid setzen', async () => {
      const localFixture = TestBed.createComponent(LuxChipsHintComponent);
      localFixture.componentInstance.inputAllowed.set(false);
      localFixture.componentInstance.required.set(true);
      await LuxTestHelper.wait(localFixture);
      const gridEl: HTMLElement = localFixture.debugElement.query(By.css('mat-chip-grid')).nativeElement;
      expect(gridEl.getAttribute('aria-invalid')).toEqual('false');

      const chipsComponent: LuxChipsComponent = localFixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsComponent.markAsTouched();
      await LuxTestHelper.wait(localFixture);
      expect(chipsComponent.showError()).toBe(true);
      expect(gridEl.getAttribute('aria-invalid')).toEqual('true');
    });

    it('Sollte aria-invalid auch bei einem schon berührten FormControl von Anfang an setzen', async () => {
      // z.B. wenn die Komponente in einem @if oder Tab neu aufgebaut wird
      const localFixture = TestBed.createComponent(LuxFormRequiredValueComponent);
      localFixture.componentInstance.form.get('names')!.markAsTouched();
      await LuxTestHelper.wait(localFixture);

      expect(localFixture.debugElement.query(By.css('input')).nativeElement.getAttribute('aria-invalid')).toEqual('true');
      expect(localFixture.debugElement.query(By.css('mat-chip-grid')).nativeElement.getAttribute('aria-invalid')).toEqual('true');
    });

    it('Sollte aria-describedby ohne Eingabefeld am Grid setzen', async () => {
      const localFixture = TestBed.createComponent(LuxChipsHintComponent);
      localFixture.componentInstance.inputAllowed.set(false);
      await LuxTestHelper.wait(localFixture);

      const gridEl: HTMLElement = localFixture.debugElement.query(By.css('mat-chip-grid')).nativeElement;
      const hintEl: HTMLElement = localFixture.debugElement.query(By.css('mat-hint')).nativeElement;
      expect(gridEl.getAttribute('aria-describedby')).toEqual(hintEl.id);
      // Das unsichtbare Ersatz-Input bleibt ohne Verknüpfung
      expect(localFixture.debugElement.query(By.css('input.lux-display-none')).nativeElement.hasAttribute('aria-describedby')).toBe(false);

      // Wird die Eingabe erlaubt, wandert die Verknüpfung an das sichtbare Eingabefeld
      localFixture.componentInstance.inputAllowed.set(true);
      await LuxTestHelper.wait(localFixture);

      expect(gridEl.hasAttribute('aria-describedby')).toBe(false);
      expect(localFixture.debugElement.query(By.css('input')).nativeElement.getAttribute('aria-describedby')).toEqual(hintEl.id);
    });

    it('Sollte die Werte aus dem initialen Array anzeigen', async () => {
      const localFixture = TestBed.createComponent(LuxFormInitValueComponent);
      const testComponent = localFixture.componentInstance;
      await LuxTestHelper.wait(localFixture);

      expect(testComponent.form.get('names')!.value?.length).toEqual(2);
      expect(testComponent.form.get('names')!.value![0]).toContain('Emma');
      expect(testComponent.form.get('names')!.value![1]).toContain('Marie');

      const chipElements = localFixture.debugElement.queryAll(By.css('mat-chip-row'));

      expect(chipElements.length).toEqual(2);
      await vi.advanceTimersByTimeAsync(0);
    });

    it('Sollte einen Chip löschen', async () => {
      const localFixture = TestBed.createComponent(LuxFormInitValueComponent);
      const testComponent = localFixture.componentInstance;
      await LuxTestHelper.wait(localFixture);

      expect(testComponent.form.get('names')!.value?.length).toEqual(2);
      expect(testComponent.form.get('names')!.value![0]).toContain('Emma');
      expect(testComponent.form.get('names')!.value![1]).toContain('Marie');

      const iconElement = localFixture.debugElement.query(By.css('lux-icon'));
      iconElement.nativeElement.click();
      await LuxTestHelper.wait(localFixture);

      expect(testComponent.form.get('names')!.value).toEqual(['Marie']);
    });

    it('Sollte die required-Fehlermeldung zeigen', async () => {
      const localFixture = TestBed.createComponent(LuxFormRequiredValueComponent);
      const testComponent = localFixture.componentInstance;
      await LuxTestHelper.wait(localFixture);

      expect(testComponent.form.get('names')!.value).toBeNull();

      testComponent.form.get('names')!.markAsTouched();
      await LuxTestHelper.wait(localFixture);

      const errorElement = localFixture.debugElement.query(By.css('mat-error'));

      expect(errorElement.nativeElement.innerHTML).toContain('* Pflichtfeld');
    });

    it('Sollte die Werte über das Formular ändern', async () => {
      const localFixture = TestBed.createComponent(LuxFormRequiredValueComponent);
      const testComponent = localFixture.componentInstance;
      await LuxTestHelper.wait(localFixture);

      expect(testComponent.form.get('names')!.value).toBeNull();

      testComponent.form.get('names')!.setValue(['Emma', 'Marie', 'Martha']);
      await LuxTestHelper.wait(localFixture);

      let chipElements = localFixture.debugElement.queryAll(By.css('mat-chip-row'));

      expect(chipElements.length).toEqual(3);

      testComponent.form.get('names')!.setValue(null);
      await LuxTestHelper.wait(localFixture);

      chipElements = localFixture.debugElement.queryAll(By.css('mat-chip-row'));

      expect(chipElements.length).toEqual(0);
    });

    it('Sollte required-Fehler auch ohne Group zeigen, wenn FormControl null ist', async () => {
      const fixture = TestBed.createComponent(LuxFormRequiredNoGroupInFormComponent);
      await LuxTestHelper.wait(fixture);
      await LuxTestHelper.wait(fixture);

      const chipsAcComponent: LuxChipsComponent = fixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsAcComponent.formControl.markAsTouched();
      await LuxTestHelper.wait(fixture);

      const errorElement = fixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).not.toBeNull();
    });

    it('Sollte keinen required-Fehler auch ohne Group zeigen, wenn FormControl Werte hat', async () => {
      const fixture = TestBed.createComponent(LuxFormRequiredNoGroupInFormComponent);
      const testComponent = fixture.componentInstance;
      testComponent.form.controls['names'].setValue(['A']);
      await LuxTestHelper.wait(fixture);
      await LuxTestHelper.wait(fixture);

      const chipsAcComponent: LuxChipsComponent = fixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsAcComponent.formControl.markAsTouched();
      await LuxTestHelper.wait(fixture);

      const errorElement = fixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).toBeNull();
    });
  });

  describe('luxRequired (ohne Group)', () => {
    it('Sollte keinen required-Fehler zeigen, wenn Chips vorhanden sind', async () => {
      const localFixture = TestBed.createComponent(LuxRequiredNoGroupComponent);
      const testComponent = localFixture.componentInstance;
      testComponent.required.set(true);
      testComponent.chips.set([{ label: 'Chip #1', color: undefined, removable: true, disabled: false }]);
      await LuxTestHelper.wait(localFixture);
      await LuxTestHelper.wait(localFixture);

      const chipsAcComponent: LuxChipsComponent = localFixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsAcComponent.formControl.markAsTouched();
      await LuxTestHelper.wait(localFixture);

      const errorElement = localFixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).toBeNull();
    });

    it('Sollte den required-Fehler zeigen, wenn keine Chips vorhanden sind', async () => {
      const localFixture = TestBed.createComponent(LuxRequiredNoGroupComponent);
      const testComponent = localFixture.componentInstance;
      testComponent.required.set(true);
      testComponent.chips.set([]);
      await LuxTestHelper.wait(localFixture);
      await LuxTestHelper.wait(localFixture);

      const chipsAcComponent: LuxChipsComponent = localFixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsAcComponent.formControl.markAsTouched();
      await LuxTestHelper.wait(localFixture);

      const errorElement = localFixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).not.toBeNull();
      expect(errorElement.nativeElement.innerHTML).toContain('* Pflichtfeld');
    });

    it('Sollte den required-Fehler entfernen, wenn ein Chip hinzugefügt wird', async () => {
      const localFixture = TestBed.createComponent(LuxRequiredNoGroupComponent);
      const testComponent = localFixture.componentInstance;
      testComponent.required.set(true);
      testComponent.chips.set([]);
      await LuxTestHelper.wait(localFixture);
      await LuxTestHelper.wait(localFixture);

      const chipsAcComponent: LuxChipsComponent = localFixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsAcComponent.formControl.markAsTouched();
      await LuxTestHelper.wait(localFixture);

      let errorElement = localFixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).not.toBeNull();

      testComponent.chips.set([{ label: 'Neuer Chip', color: undefined, removable: true, disabled: false }]);
      await LuxTestHelper.wait(localFixture);

      errorElement = localFixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).toBeNull();
    });

    it('Sollte den required-Fehler anzeigen, wenn ein Chip wieder entfernt wird', async () => {
      const localFixture = TestBed.createComponent(LuxRequiredNoGroupComponent);
      const testComponent = localFixture.componentInstance;
      testComponent.required.set(true);
      testComponent.chips.set([{ label: 'Chip #1', color: undefined, removable: true, disabled: false }]);
      await LuxTestHelper.wait(localFixture);
      await LuxTestHelper.wait(localFixture);

      const chipsAcComponent: LuxChipsComponent = localFixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      chipsAcComponent.formControl.markAsTouched();
      await LuxTestHelper.wait(localFixture);

      // Vorbedingung: kein Fehler, da Chip vorhanden
      let errorElement = localFixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).toBeNull();

      // Chip entfernen
      testComponent.chips.set([]);
      await LuxTestHelper.wait(localFixture);

      // Nachbedingung: Fehler erscheint wieder
      errorElement = localFixture.debugElement.query(By.css('mat-error'));
      expect(errorElement).not.toBeNull();
      expect(errorElement.nativeElement.innerHTML).toContain('* Pflichtfeld');
    });
  });

  describe('luxStrict', () => {
    describe('außerhalb eines Formulars', () => {
      let fixture: ComponentFixture<LuxStrictNoFormComponent>;
      let testComponent: LuxStrictNoFormComponent;

      beforeEach(async () => {
        fixture = TestBed.createComponent(LuxStrictNoFormComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);
      });

      it('Sollte keine Option mehrfach hinzufügen', async () => {
        const inputElement = fixture.debugElement.query(By.css('input'));

        // Den strikten Modus aktivieren.
        testComponent.strict.set(true);
        await LuxTestHelper.wait(fixture);

        // Die Option "Emma" hinzufügen.
        LuxTestHelper.typeInElement(inputElement.nativeElement, 'Emma', false);
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        expect(testComponent.chips.length).toEqual(1);
        expect(testComponent.chips[0]).toContain('Emma');

        // Versuchen noch einmal die Option "Emma" hinzuzufügen.
        LuxTestHelper.typeInElement(inputElement.nativeElement, 'Emma', false);
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        expect(testComponent.chips.length).toEqual(1);
        expect(testComponent.chips[0]).toContain('Emma');

        // Eine andere Option hinzufügen
        LuxTestHelper.typeInElement(inputElement.nativeElement, 'Martha', false);
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        expect(testComponent.chips.length).toEqual(2);
        expect(testComponent.chips[0]).toContain('Emma');
        expect(testComponent.chips[1]).toContain('Martha');
      });
    });

    describe('innerhalb eines Formulars', () => {
      let fixture: ComponentFixture<LuxStrictFormComponent>;
      let testComponent: LuxStrictFormComponent;

      beforeEach(async () => {
        fixture = TestBed.createComponent(LuxStrictFormComponent);
        testComponent = fixture.componentInstance;
        await LuxTestHelper.wait(fixture);
      });

      it('Sollte keine Option mehrfach hinzufügen', async () => {
        const inputElement = fixture.debugElement.query(By.css('input'));

        // Den strikten Modus aktivieren.
        testComponent.strict.set(true);
        await LuxTestHelper.wait(fixture);

        // Die Option "Emma" hinzufügen.
        LuxTestHelper.typeInElement(inputElement.nativeElement, 'Emma', false);
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        expect(testComponent.form.get('names')!.value.length).toEqual(1);
        expect(testComponent.form.get('names')!.value[0]).toContain('Emma');

        // Versuchen noch einmal die Option "Emma" hinzuzufügen.
        LuxTestHelper.typeInElement(inputElement.nativeElement, 'Emma', false);
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        expect(testComponent.form.get('names')!.value.length).toEqual(1);
        expect(testComponent.form.get('names')!.value[0]).toContain('Emma');

        // Eine andere Option hinzufügen
        LuxTestHelper.typeInElement(inputElement.nativeElement, 'Martha', false);
        LuxTestHelper.dispatchEvent(inputElement.nativeElement, new Event('blur'));
        await LuxTestHelper.wait(fixture);

        expect(testComponent.form.get('names')!.value.length).toEqual(2);
        expect(testComponent.form.get('names')!.value[0]).toContain('Emma');
        expect(testComponent.form.get('names')!.value[1]).toContain('Martha');
      });
    });
  });

  describe('Loading-State', () => {
    let fixture: ComponentFixture<LuxLoadingChipsComponent>;

    const openPanel = () => {
      const chips = fixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance as LuxChipsComponent;
      chips.matAutocompleteTrigger()?.openPanel();
    };

    afterEach(() => {
      fixture.destroy();
    });

    beforeAll(() => {
      LuxA11yTestHelper.addA11yMatchers();
    });

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxLoadingChipsComponent);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte während des Ladens keine A11y-Verstöße haben', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);

      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('Sollte während des Ladens im geöffneten Panel drei Skeletons anzeigen und aria-busy setzen', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      const input = fixture.debugElement.query(By.css('.lux-chips-autocomplete-input'));
      expect(document.querySelectorAll('.lux-skeleton-option .lux-skeleton__item').length).toBe(3);
      expect(input.nativeElement.getAttribute('aria-busy')).toBe('true');
    });

    it('Sollte während des Ladens im geöffneten Panel einen zugänglichen Ladetext haben und keine A11y-Verstöße melden', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      expect(document.querySelector('.lux-skeleton-option')?.getAttribute('aria-label')).toBe('Optionen werden geladen.');
      await LuxA11yTestHelper.expectNoA11yViolations(document.querySelector('.cdk-overlay-container') as HTMLElement);
    });

    it('Sollte während des Ladens bei geöffnetem Panel einen Freitext-Chip per Enter hinzufügen', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      const chips = fixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance as LuxChipsComponent;
      expect(chips.matAutocomplete()?.isOpen).toBe(true);

      const input: HTMLInputElement = fixture.debugElement.query(By.css('.lux-chips-autocomplete-input')).nativeElement;
      input.value = 'Berlin';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
      await LuxTestHelper.wait(fixture);

      expect(fixture.componentInstance.added).toEqual(['Berlin']);
      expect(input.value).toBe('');
    });

    it('Sollte nach dem Laden die Skeletons entfernen', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      fixture.componentInstance.loading.set(false);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      const input = fixture.debugElement.query(By.css('.lux-chips-autocomplete-input'));
      expect(document.querySelector('.lux-skeleton-option')).toBeNull();
      expect(input.nativeElement.getAttribute('aria-busy')).toBeNull();
    });
  });

  describe('Nachladen', () => {
    let fixture: ComponentFixture<LuxScrollComponent>;
    let component: LuxScrollComponent;
    let autocomplete: LuxChipsComponent;
    const delay = 500;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxScrollComponent);
      component = fixture.componentInstance;
      autocomplete = fixture.debugElement.query(By.directive(LuxChipsComponent)).componentInstance;
      await LuxTestHelper.wait(fixture);
      await vi.advanceTimersByTimeAsync(delay);
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte die Optionen nachladen', async () => {
      LuxTestHelper.typeInElement(autocomplete.matInput()!.nativeElement, 'Lorem');
      await LuxTestHelper.wait(fixture, delay);

      let options = document.querySelectorAll('mat-option');
      expect(options?.length).toEqual(8);
      expect(autocomplete.luxAutocompleteOptions().length).toEqual(10);
      expect(autocomplete.displayedOptions().length).toEqual(8);
      expect(autocomplete.filteredOptions().length).toEqual(2);

      const spy = vi.spyOn(autocomplete, 'updateDisplayedEntries');
      const panel = fixture.debugElement.query(By.css('div.mat-mdc-autocomplete-panel'));
      expect(panel).toBeDefined();
      panel.nativeElement.scrollTop = 200;
      LuxTestHelper.dispatchFakeEvent(panel.nativeElement, 'scroll');
      await LuxTestHelper.wait(fixture);

      expect(spy).toHaveBeenCalledTimes(1);
      expect(autocomplete.luxAutocompleteOptions().length).toEqual(10);
      expect(autocomplete.displayedOptions().length).toEqual(10);
      expect(autocomplete.filteredOptions().length).toEqual(0);

      component.options.set([...component.options()]);
      await LuxTestHelper.wait(fixture);

      LuxTestHelper.typeInElement(autocomplete.matInput()!.nativeElement, 'Lorem ');
      await LuxTestHelper.wait(fixture, delay);

      options = document.querySelectorAll('mat-option');
      expect(options?.length).toEqual(8);
      expect(autocomplete.luxAutocompleteOptions().length).toEqual(10);
      expect(autocomplete.displayedOptions().length).toEqual(8);
      expect(autocomplete.filteredOptions().length).toEqual(2);
    });
  });

  describe('A11y', () => {
    let fixture: ComponentFixture<LuxChipsA11yComponent>;
    let testComponent: LuxChipsA11yComponent;

    beforeAll(() => {
      LuxA11yTestHelper.addA11yMatchers();
    });

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxChipsA11yComponent);
      await LuxTestHelper.wait(fixture);
      testComponent = fixture.componentInstance;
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
  });
});

@Component({
  template: `
    <lux-chips luxLabel="Label" [luxInputAllowed]="true" [luxLoading]="loading()" (luxChipAdded)="added.push($event)"></lux-chips>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxChipsComponent]
})
class LuxLoadingChipsComponent {
  loading = signal(false);
  added: string[] = [];
}

@Component({
  template: `
    <lux-chips luxLabel="Label" [luxInputAllowed]="true" [luxAutocompleteOptions]="options()" [luxOptionBlockSize]="8"></lux-chips>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxChipsComponent]
})
class LuxScrollComponent {
  options = signal<string[]>([
    'Lorem ipsum A',
    'Lorem ipsum B',
    'Lorem ipsum C',
    'Lorem ipsum D',
    'Lorem ipsum E',
    'Lorem ipsum F',
    'Lorem ipsum G',
    'Lorem ipsum H',
    'Lorem ipsum I',
    'Lorem ipsum J'
  ]);
}

@Component({
  template: `
    <lux-chips
      luxInputLabel="Strict"
      [luxNewChipGroup]="myChipGroup"
      [luxInputAllowed]="true"
      [luxStrict]="strict()"
      [luxAutocompleteOptions]="[]"
    >
      <lux-chip-group [luxRemovable]="true" luxColor="primary" [(luxLabels)]="chips" #myChipGroup> </lux-chip-group>
    </lux-chips>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxChipsComponent, LuxChipGroupComponent]
})
class LuxStrictNoFormComponent {
  strict = signal(false);
  chips: string[] = [];
}

@Component({
  selector: 'lux-chips-hint-component',
  template: `<lux-chips luxLabel="Label" luxHint="Hinweis" [luxInputAllowed]="inputAllowed()" [luxRequired]="required()"></lux-chips>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxChipsComponent]
})
class LuxChipsHintComponent {
  readonly inputAllowed = signal(true);
  readonly required = signal(false);
}

@Component({
  selector: 'lux-strict-form-component',
  template: `
    <div [formGroup]="form">
      <lux-chips
        luxInputLabel="Strict"
        [luxNewChipGroup]="myChipGroup"
        luxControlBinding="names"
        [luxInputAllowed]="true"
        [luxStrict]="strict()"
      >
        <lux-chip-group [luxRemovable]="true" luxColor="primary" #myChipGroup> </lux-chip-group>
      </lux-chips>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxChipsComponent, LuxChipGroupComponent]
})
class LuxStrictFormComponent {
  strict = signal(false);
  form = new FormGroup({
    names: new FormControl()
  });
}

@Component({
  template: `
    <div [formGroup]="form">
      <lux-chips
        luxInputLabel="Strict"
        [luxNewChipGroup]="myChipGroup"
        luxControlBinding="names"
        [luxInputAllowed]="true"
        [luxStrict]="strict"
      >
        <lux-chip-group [luxRemovable]="true" luxColor="primary" #myChipGroup> </lux-chip-group>
      </lux-chips>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxChipsComponent, LuxChipGroupComponent]
})
class LuxFormInitValueComponent {
  strict = false;
  form = new FormGroup({
    names: new FormControl(['Emma', 'Marie'])
  });
}

@Component({
  selector: 'lux-form-required-value-component',
  template: `
    <div [formGroup]="form">
      <lux-chips
        luxInputLabel="Strict"
        [luxNewChipGroup]="myChipGroup"
        luxControlBinding="names"
        [luxInputAllowed]="true"
        [luxStrict]="strict"
      >
        <lux-chip-group [luxRemovable]="true" luxColor="primary" #myChipGroup> </lux-chip-group>
      </lux-chips>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxChipsComponent, LuxChipGroupComponent]
})
class LuxFormRequiredValueComponent {
  strict = false;
  form = new FormGroup({
    names: new FormControl<string[] | null>(null, Validators.required)
  });
}

@Component({
  template: `
    <lux-chips
      [luxDisabled]="disabled()"
      [luxInputAllowed]="inputAllowed()"
      [luxInputLabelAlwaysVisible]="inputLabelAlwaysVisible()"
      [luxInputLabel]="inputLabel"
      [luxOrientation]="chipOrientation"
      [luxNewChipGroup]="chipGroup()"
      (luxChipAdded)="chipAdded($event)"
      [luxAutocompleteOptions]="autocompleteOptions()"
    >
      @for (chip of chips(); track chip.label; let i = $index) {
        <lux-chip
          [luxDisabled]="chip.disabled"
          [luxColor]="chip.color"
          [luxRemovable]="chip.removable"
          (luxChipClicked)="chipClicked($event)"
          (luxChipRemoved)="chipRemoved($event)"
        >
          {{ chip.label }}
        </lux-chip>
      }
      <lux-chip-group
        [luxRemovable]="groupRemovable()"
        [luxColor]="groupColor()"
        [(luxLabels)]="groupLabels"
        [luxDisabled]="groupDisabled()"
        (luxChipRemoved)="groupChipRemoved($event)"
        (luxChipAdded)="groupChipAdded($event)"
        (luxChipClicked)="groupChipClicked($event)"
      >
      </lux-chip-group>
    </lux-chips>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxChipComponent, LuxChipsComponent, LuxChipGroupComponent]
})
class ChipsComponent {
  disabled = signal(false);
  inputAllowed = signal(false);
  inputLabelAlwaysVisible = signal(false);
  inputLabel = 'Neu';
  chipOrientation: LuxChipsOrientation = 'horizontal';
  autocomplete = signal(false);
  autocompleteOptions = signal<string[]>([]);

  chips = signal<
    {
      label: string;
      color: LuxChipColor | undefined;
      removable: boolean;
      disabled: boolean;
      selected: boolean;
    }[]
  >([]);

  groupRemovable = signal(true);
  groupDisabled = signal(false);
  groupColor = signal<LuxChipColor | undefined>(undefined);
  groupLabels = signal<string[]>([]);

  chipGroup = signal<LuxChipGroupComponent | undefined>(undefined);
  readonly chipGroupComponent = viewChild.required(LuxChipGroupComponent);

  chipAdded(newChip: string) {
    this.chips.update((chips) => [
      ...chips,
      {
        label: newChip,
        color: 'warn',
        removable: true,
        disabled: false,
        selected: false
      }
    ]);
  }

  chipClicked(index: number) {}

  chipRemoved(chipIndex: number) {
    this.chips.update((chips) => chips.filter((value: any, index: number) => index !== chipIndex));
  }

  groupChipRemoved(_index: number) {}

  groupChipAdded(_newChip: string) {}

  groupChipClicked(_index: number) {}

  addMockChips() {
    this.chips.set([
      { label: 'Hallo Welt!', color: undefined, removable: true, disabled: false, selected: false },
      { label: 'Hello World!', color: 'primary', removable: true, disabled: false, selected: false },
      { label: 'Ciao Mundo!', color: 'warn', removable: true, disabled: false, selected: false },
      { label: 'Привет мир!', color: 'accent', removable: true, disabled: false, selected: false }
    ]);
  }

  addMockGroupLabels() {
    this.groupLabels.set(['Group Label 0', 'Group Label 1', 'Group Label 2']);
  }
}

@Component({
  template: `
    <lux-chips [luxRequired]="required()">
      @for (chip of chips(); track chip.label; let i = $index) {
        <lux-chip
          [luxDisabled]="chip.disabled"
          [luxColor]="chip.color"
          [luxRemovable]="chip.removable"
          (luxChipRemoved)="chipRemoved($event)"
        >
          {{ chip.label }}
        </lux-chip>
      }
    </lux-chips>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxChipComponent, LuxChipsComponent]
})
class LuxRequiredNoGroupComponent {
  required = signal(false);
  chips = signal<
    {
      label: string;
      color: LuxChipColor | undefined;
      removable: boolean;
      disabled: boolean;
    }[]
  >([]);

  chipRemoved(chipIndex: number) {
    this.chips.update((chips) => chips.filter((_value: unknown, index: number) => index !== chipIndex));
  }
}

@Component({
  template: `
    <div [formGroup]="form">
      <lux-chips luxControlBinding="names">
        @for (chip of chips; track chip.label; let i = $index) {
          <lux-chip
            [luxDisabled]="chip.disabled"
            [luxColor]="chip.color"
            [luxRemovable]="chip.removable"
            (luxChipRemoved)="chipRemoved($event)"
          >
            {{ chip.label }}
          </lux-chip>
        }
      </lux-chips>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxChipComponent, LuxChipsComponent]
})
class LuxFormRequiredNoGroupInFormComponent {
  form = new FormGroup({
    names: new FormControl<string[] | null>(null, Validators.required)
  });

  chips: {
    label: string;
    color: LuxChipColor | undefined;
    removable: boolean;
    disabled: boolean;
  }[] = [];

  chipRemoved(chipIndex: number) {
    this.chips = this.chips.filter((_value: unknown, index: number) => index !== chipIndex);
  }
}

@Component({
  template: `<lux-chips
    luxLabel="Chips"
    [luxInputAllowed]="true"
    [luxDisabled]="disabled()"
    [luxReadonly]="readonly()"
    [luxRequired]="required()"
  ></lux-chips>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxChipsComponent]
})
class LuxChipsA11yComponent {
  disabled = signal(false);
  readonly = signal(false);
  required = signal(false);
}
