import { describe, it, beforeAll, beforeEach, afterEach, expect, vi } from 'vitest';
// noinspection DuplicatedCode

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, form, required } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { Observable, of } from 'rxjs';
import { LuxA11yTestHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { ValidatorFnType } from '../../lux-form/lux-form-model/lux-form-component-base.class';
import { LuxConsoleService } from '../../lux-util/lux-console.service';
import { LuxLookupCompareFn, luxLookupCompareKeyFn, luxLookupCompareKurzTextFn } from '../lux-lookup-model/lux-lookup-component';
import { LuxFieldValues, LuxLookupParameters } from '../lux-lookup-model/lux-lookup-parameters';
import { LuxLookupTableEntry } from '../lux-lookup-model/lux-lookup-table-entry';
import { LuxLookupHandlerService } from '../lux-lookup-service/lux-lookup-handler.service';
import { LuxLookupService } from '../lux-lookup-service/lux-lookup.service';
import { LuxLookupComboboxComponent } from './lux-lookup-combobox.component';

// Tag im Format yyyyMMdd aus Sicht des Nutzers (lokale Zeitzone), wie ihn isUngueltig() verwendet
const toLocalYYYYMMDD = (date: Date) =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="5"
      luxLookupId="loading"
      luxRenderProp="kurzText"
      [luxParameters]="params"
      [luxLabel]="'Label'"
      [luxLoading]="loading()"
      [luxEnableFilter]="enableFilter()"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxLoadingLookupComboboxComponent {
  params = new LuxLookupParameters({
    knr: 101,
    fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
  });
  loading = signal(false);
  enableFilter = signal(false);
}

describe('LuxLookupComboboxComponent', () => {
  describe('Loading-State', () => {
    let fixture: ComponentFixture<LuxLoadingLookupComboboxComponent>;

    const openPanel = () => {
      const combobox = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent)).componentInstance as LuxLookupComboboxComponent;
      combobox.matSelect()?.open();
    };

    afterEach(() => {
      fixture.destroy();
    });

    beforeAll(() => {
      LuxA11yTestHelper.addA11yMatchers();
    });

    beforeEach(async () => {
      // whenStable() wartet auf geplante Render-Callbacks, bevor LuxTestHelper Fake-Timer vorspult.
      vi.useRealTimers();
      fixture = TestBed.createComponent(LuxLoadingLookupComboboxComponent);
      await LuxTestHelper.wait(fixture);
    });

    afterEach(() => {
      fixture.destroy();
    });

    it('Sollte während des Ladens im geöffneten Panel drei Skeletons anzeigen und aria-busy setzen', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      const select = fixture.debugElement.query(By.css('mat-select'));
      expect(document.querySelectorAll('.lux-skeleton-option .lux-skeleton__item').length).toBe(3);
      expect(document.querySelectorAll('mat-option:not(.lux-skeleton-option)').length).toBe(0);
      expect(select.nativeElement.getAttribute('aria-busy')).toBe('true');
    });

    it('Sollte während des Ladens im geöffneten Panel einen zugänglichen Ladetext haben und keine A11y-Verstöße melden', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      expect(document.querySelector('.lux-skeleton-option')?.getAttribute('aria-label')).toBe('Optionen werden geladen.');
      await LuxA11yTestHelper.expectNoA11yViolations(document.querySelector('.cdk-overlay-container') as HTMLElement);
    });

    it('Sollte nach dem Laden die Skeletons entfernen und die Optionen anzeigen', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);
      expect(document.querySelector('.lux-skeleton-option')).not.toBeNull();

      fixture.componentInstance.loading.set(false);
      await LuxTestHelper.wait(fixture);

      const select = fixture.debugElement.query(By.css('mat-select'));
      expect(document.querySelector('.lux-skeleton-option')).toBeNull();
      expect(document.querySelectorAll('mat-option').length).toBeGreaterThan(0);
      expect(select.nativeElement.getAttribute('aria-busy')).toBeNull();
    });

    it('Sollte den ausgewählten Wert während des Ladens weiterhin anzeigen', async () => {
      openPanel();
      await LuxTestHelper.wait(fixture);
      // Optionen: 0 = Leereintrag, 1 = Afghanistan
      (document.querySelectorAll('.mat-mdc-select-panel mat-option')[1] as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      const valueText = () => fixture.debugElement.query(By.css('.mat-mdc-select-value-text'))?.nativeElement.textContent.trim() ?? '';
      expect(valueText()).toBe('Afghanistan');

      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      expect(valueText()).toBe('Afghanistan');

      openPanel();
      await LuxTestHelper.wait(fixture);
      const visibleOptions = Array.from(document.querySelectorAll<HTMLElement>('mat-option')).filter((o) => o.style.display !== 'none');
      expect(visibleOptions.length).toBe(1);
      expect(visibleOptions[0].classList).toContain('lux-skeleton-option');

      fixture.componentInstance.loading.set(false);
      await LuxTestHelper.wait(fixture);
      expect(valueText()).toBe('Afghanistan');
    });

    it('Sollte den Fokus des offenen Filters beim Wechsel des Ladezustands beibehalten', async () => {
      fixture.componentInstance.enableFilter.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      const filter = document.querySelector<HTMLInputElement>('input.lux-select-panel-filter-input')!;
      expect(document.activeElement).toBe(filter);

      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      expect(document.activeElement).toBe(filter);

      fixture.componentInstance.loading.set(false);
      await LuxTestHelper.wait(fixture);
      expect(document.activeElement).toBe(filter);
    });
  });

  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideLuxTranslocoTesting(),
        LuxLookupHandlerService,
        LuxConsoleService,
        { provide: LuxLookupService, useClass: MockLookupService }
      ]
    }).compileComponents();
  });

  afterEach(async () => {
    if (vi.isFakeTimers()) {
      await vi.runAllTimersAsync();
    }
    vi.useRealTimers();
  });

  describe('Außerhalb einer Form', () => {
    let fixture: ComponentFixture<LuxNoFormComponent>;
    let component: LuxNoFormComponent;
    let combobox: LuxLookupComboboxComponent;

    beforeEach(() => {
      fixture = TestBed.createComponent(LuxNoFormComponent);
      component = fixture.componentInstance;
      combobox = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent)).componentInstance;
      fixture.detectChanges();
    });

    it('isUngueltig sollte korrekt funktionieren', () => {
      const todayAsDate = new Date();

      const yesterdayAsDate = new Date();
      yesterdayAsDate.setDate(todayAsDate.getDate() - 1);

      const tomorrowAsDate = new Date();
      tomorrowAsDate.setDate(todayAsDate.getDate() + 1);

      const yesterday = toLocalYYYYMMDD(yesterdayAsDate);
      const today = toLocalYYYYMMDD(todayAsDate);
      const tomorrow = toLocalYYYYMMDD(tomorrowAsDate);

      const gueltigOhne: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland'
      };
      expect(combobox.isUngueltig(gueltigOhne)).toBe(false);

      const gueltigMin: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: '00000000'
      };
      expect(combobox.isUngueltig(gueltigMin)).toBe(false);

      const gueltigMax: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitBis: '99999999'
      };
      expect(combobox.isUngueltig(gueltigMax)).toBe(false);

      const gueltigMinMax: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: '00000000',
        gueltigkeitBis: '99999999'
      };
      expect(combobox.isUngueltig(gueltigMinMax)).toBe(false);

      const gueltigAbGestern: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: yesterday
      };
      expect(combobox.isUngueltig(gueltigAbGestern)).toBe(false);

      const gueltigAbGesternMax: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: yesterday,
        gueltigkeitBis: '99999999'
      };
      expect(combobox.isUngueltig(gueltigAbGesternMax)).toBe(false);

      const gueltigAbHeute: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: today
      };
      expect(combobox.isUngueltig(gueltigAbHeute)).toBe(false);

      const gueltigAbHeuteMax: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: today,
        gueltigkeitBis: '99999999'
      };
      expect(combobox.isUngueltig(gueltigAbHeuteMax)).toBe(false);

      const gueltigAbMorgen: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: tomorrow
      };
      expect(combobox.isUngueltig(gueltigAbMorgen)).toBe(true);

      const gueltigAbMorgenMax: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: tomorrow,
        gueltigkeitBis: '99999999'
      };
      expect(combobox.isUngueltig(gueltigAbMorgenMax)).toBe(true);

      const gueltigBisGestern: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitBis: yesterday
      };
      expect(combobox.isUngueltig(gueltigBisGestern)).toBe(true);

      const gueltigBisGesternMin: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: '00000000',
        gueltigkeitBis: yesterday
      };
      expect(combobox.isUngueltig(gueltigBisGesternMin)).toBe(true);

      const gueltigBisHeute: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitBis: today
      };
      expect(combobox.isUngueltig(gueltigBisHeute)).toBe(false);

      const gueltigBisHeuteMin: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: '00000000',
        gueltigkeitBis: today
      };
      expect(combobox.isUngueltig(gueltigBisHeuteMin)).toBe(false);

      const gueltigBisMorgen: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitBis: tomorrow
      };
      expect(combobox.isUngueltig(gueltigBisMorgen)).toBe(false);

      const gueltigBisMorgenMin: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: '00000000',
        gueltigkeitBis: tomorrow
      };
      expect(combobox.isUngueltig(gueltigBisMorgenMin)).toBe(false);
    });

    it('isUngueltig sollte kurz nach und kurz vor Mitternacht den lokalen Tag verwenden', () => {
      // Ein Eintrag, der nur am 25.09.2026 gültig ist
      const nurHeute: LuxLookupTableEntry = {
        key: '4',
        kurzText: 'Deutschland',
        langText1: 'Deutschland',
        gueltigkeitVon: '20260925',
        gueltigkeitBis: '20260925'
      };

      // In jeder Zeitzone außer UTC liegt einer der beiden Zeitpunkte an einem anderen UTC-Tag
      // (östlich von UTC: 00:30, westlich von UTC: 23:30). Maßgeblich ist aber der lokale Tag.
      [new Date(2026, 8, 25, 0, 30), new Date(2026, 8, 25, 23, 30)].forEach((now) => {
        vi.setSystemTime(now);
        expect(combobox.isUngueltig(nurHeute), now.toString()).toBe(false);
      });
    });

    it('Validatoren setzen und korrekte Fehlermeldung anzeigen', async () => {
      // Vorbedingungen testen
      let errorEl = fixture.debugElement.query(By.css('mat-error'));
      expect(errorEl).toBeNull();
      expect(combobox.formControl.valid).toBeTruthy();

      // Änderungen durchführen
      component.validators.set(Validators.compose([Validators.required]));
      await LuxTestHelper.wait(fixture);
      combobox.formControl.markAsTouched();
      combobox.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen testen
      errorEl = fixture.debugElement.query(By.css('mat-error'));
      expect(errorEl).toBeTruthy();
      expect(errorEl.nativeElement.innerText.trim()).toEqual('* Pflichtfeld');
      expect(combobox.formControl.valid).toBeFalsy();
    });

    it('Sollte aria-describedby nur auf den angezeigten Hinweis oder Fehler verweisen', async () => {
      await LuxTestHelper.wait(fixture);
      const selectEl: HTMLElement = fixture.debugElement.query(By.css(`[id="${combobox.uid()}"]`)).nativeElement;
      expect(selectEl.hasAttribute('aria-describedby')).toBe(false);

      component.hint.set('Ein Hinweis');
      await LuxTestHelper.wait(fixture);
      const hint: HTMLElement = fixture.debugElement.query(By.css('mat-hint')).nativeElement;
      expect(selectEl.getAttribute('aria-describedby')).toBe(hint.id);

      component.validators.set(Validators.compose([Validators.required]));
      await LuxTestHelper.wait(fixture);
      combobox.formControl.markAsTouched();
      combobox.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);
      const error: HTMLElement = fixture.debugElement.query(By.css('mat-error')).nativeElement;
      expect(selectEl.getAttribute('aria-describedby')).toBe(error.id);
    });

    it('Sollte den luxValue beibehalten, wenn luxRequired geändert wird', async () => {
      // Vorbedingungen testen
      component.value.set({ value: 'test', label: 'test' });
      await LuxTestHelper.wait(fixture);

      expect(combobox.luxValue()).toEqual(component.value());

      // Änderungen durchführen
      component.required.set(true);
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen testen
      expect(combobox.luxValue()).not.toBeNull();
      expect(component.value()).not.toBeNull();
    });

    it('Sollte die Optionen ausgeben wie sie geladen wurden', async () => {
      await LuxTestHelper.wait(fixture);
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement;

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option');
      expect(options?.length).toEqual(6);
      expect(options[1].querySelector('span')?.innerText).toEqual('Afghanistan');
      expect(options[2].querySelector('span')?.innerText).toEqual('Bellux');
      expect(options[3].querySelector('span')?.innerText).toEqual('Ägypten');
      expect(options[4].querySelector('span')?.innerText).toEqual('Deutschland');
      expect(options[5].querySelector('span')?.innerText).toEqual('Algerien');
    });

    it('Sollte die Optionen sortiert nach Kurztext ausgeben', async () => {
      component.compareFn.set(luxLookupCompareKurzTextFn);
      await LuxTestHelper.wait(fixture);
      fixture.debugElement.injector.get(LuxLookupHandlerService).reloadData('test');
      await LuxTestHelper.wait(fixture);
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement;

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option');
      expect(options?.length).toEqual(6);
      expect(options[1].querySelector('span')?.innerText).toEqual('Afghanistan');
      expect(options[2].querySelector('span')?.innerText).toEqual('Ägypten');
      expect(options[3].querySelector('span')?.innerText).toEqual('Algerien');
      expect(options[4].querySelector('span')?.innerText).toEqual('Bellux');
      expect(options[5].querySelector('span')?.innerText).toEqual('Deutschland');
    });

    it('Sollte die Optionen sortiert nach Schlüssel ausgeben', async () => {
      component.compareFn.set(luxLookupCompareKeyFn);
      await LuxTestHelper.wait(fixture);
      fixture.debugElement.injector.get(LuxLookupHandlerService).reloadData('test');
      await LuxTestHelper.wait(fixture);
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement;

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option');
      expect(options?.length).toEqual(6);
      expect(options[1].querySelector('span')?.innerText).toEqual('Afghanistan');
      expect(options[2].querySelector('span')?.innerText).toEqual('Bellux');
      expect(options[3].querySelector('span')?.innerText).toEqual('Ägypten');
      expect(options[4].querySelector('span')?.innerText).toEqual('Deutschland');
      expect(options[5].querySelector('span')?.innerText).toEqual('Algerien');
    });
  });

  describe('Nachladen', () => {
    let fixture: ComponentFixture<LuxScrollComponent>;
    let component: LuxScrollComponent;
    let combobox: LuxLookupComboboxComponent;

    beforeEach(() => {
      fixture = TestBed.createComponent(LuxScrollComponent);
      component = fixture.componentInstance;
      combobox = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent)).componentInstance;
      fixture.detectChanges();
    });

    it('Sollte die Optionen nachladen', async () => {
      await LuxTestHelper.wait(fixture);
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement;

      const spy = vi.spyOn(combobox, 'updateDisplayedEntries');

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option');
      expect(options?.length).toEqual(9); // 8 + Leereintrag
      expect(component.myEntries.length).toBe(mockResultTest.length);
      expect(combobox.entries.length).toEqual(mockResultTest.length);
      expect(combobox.displayedEntries.length).toEqual(8);
      expect(combobox.invisibleEntries.length).toEqual(2);

      const panel = fixture.debugElement.query(By.css('div.mat-mdc-select-panel'));
      expect(panel).toBeDefined();
      panel.nativeElement.scrollTop = 400;
      LuxTestHelper.dispatchFakeEvent(panel.nativeElement, 'scroll');
      await LuxTestHelper.wait(fixture);

      expect(spy).toHaveBeenCalledTimes(1);
      expect(component.myEntries.length).toBe(mockResultTest.length);
      expect(combobox.entries.length).toEqual(mockResultTest.length);
      expect(combobox.displayedEntries.length).toEqual(10);
      expect(combobox.invisibleEntries.length).toEqual(0);
    });

    it('Sollte solange Optionen nachladen bis der selektierte Eintrag geladen ist', () => {
      const spy = vi.spyOn(combobox, 'ensureSelectedEntriesLoaded');

      // Eintrag wählen, der initial nicht geladen ist
      const selectedKey = '1115';
      component.value.set({
        key: '1115',
        kurzText: 'Färöer',
        langText1: 'Färöer'
      });

      fixture.detectChanges();

      expect(component.combobox().displayedEntries.some((e) => e.key === selectedKey)).toBe(true);
      expect(component.combobox().luxValue()).toEqual(component.value());
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('mit aktivierter Filterfunktion', () => {
    it('rendert das Filterfeld nicht als deaktivierte mat-option', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      expect(document.querySelector('.mat-mdc-select-panel mat-option.lux-select-panel-filter-option')).toBeNull();
      expect(document.querySelector('lux-select-panel-filter')).not.toBeNull();
    });

    it('reicht placeholder, filterValue und clearAriaLabel an das Filterfeld durch', async () => {
      const fixture = TestBed.createComponent(LuxFilterInputBindingsComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('input.lux-select-panel-filter-input') as HTMLInputElement;
      expect(filterInput).toBeTruthy();
      expect(filterInput.getAttribute('aria-label')).toBe('Mein Filter');
      expect(filterInput.value).toBe('init');

      const clearBtn = document.querySelector('.lux-select-panel-filter-clear-btn button') as HTMLButtonElement;
      expect(clearBtn).toBeTruthy();
      expect(clearBtn.getAttribute('aria-label')).toBe('Filter leeren');
    });

    it('lädt bei initial aktivem Filter alle Einträge nach', async () => {
      const fixture = TestBed.createComponent(LuxFilterInitialLoadComponent);
      await LuxTestHelper.wait(fixture);

      const combobox = fixture.componentInstance.combobox();
      expect(combobox.displayedEntries.length).toBe(10);
      expect(combobox.invisibleEntries.length).toBe(0);
    });

    it('reduziert die Optionsliste anhand des Suchtexts', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'deu';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      expect(visibleOptions.length).toBe(1);
      expect(visibleOptions[0].querySelector('span')?.innerText).toBe('Deutschland');
    });

    it('navigiert mit Pfeiltasten fortlaufend über gefilterte Optionen', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'a';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;
      const activeItem = (luxLookup.matSelect() as any)?._keyManager?.activeItem;
      expect(activeItem?.value?.key).toBe('1100');
    });

    it('stoppt mit Pfeiltasten an der letzten gefilterten Option', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'a';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      for (let i = 0; i < 6; i++) {
        LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      }
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;
      const activeItem = (luxLookup.matSelect() as any)?._keyManager?.activeItem;
      expect(activeItem?.value?.key).toBe('1100');
    });

    it('navigiert mit PageUp und PageDown über sichtbare Optionen', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = '';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      LuxTestHelper.dispatchEvent(filterInput, new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
      await LuxTestHelper.wait(fixture);

      let keyManager = (
        luxLookup.matSelect() as unknown as {
          _keyManager?: {
            activeItem?: {
              value?: LuxLookupTableEntry;
            };
          };
        }
      )._keyManager;
      expect(keyManager?.activeItem?.value?.key).toBe('1100');

      LuxTestHelper.dispatchEvent(filterInput, new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
      await LuxTestHelper.wait(fixture);

      keyManager = (
        luxLookup.matSelect() as unknown as {
          _keyManager?: {
            activeItem?: {
              value?: LuxLookupTableEntry;
            };
          };
        }
      )._keyManager;
      expect(keyManager?.activeItem?.value?.key).toBe('1');
    });

    it('navigiert mit Home und End zur ersten bzw. letzten sichtbaren Option', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = '';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      LuxTestHelper.dispatchEvent(filterInput, new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await LuxTestHelper.wait(fixture);

      let keyManager = (
        luxLookup.matSelect() as unknown as {
          _keyManager?: {
            activeItem?: {
              value?: LuxLookupTableEntry;
            };
          };
        }
      )._keyManager;
      expect(keyManager?.activeItem?.value?.key).toBe('1100');

      LuxTestHelper.dispatchEvent(filterInput, new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await LuxTestHelper.wait(fixture);

      keyManager = (
        luxLookup.matSelect() as unknown as {
          _keyManager?: {
            activeItem?: {
              value?: LuxLookupTableEntry;
            };
          };
        }
      )._keyManager;
      expect(keyManager?.activeItem?.value?.key).toBe('1');
    });

    it('schließt im Single-Select bei Enter auf aktiver Option und erlaubt erneute Arrow-Navigation', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;
      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'a';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      await LuxTestHelper.wait(fixture);

      const activeBeforeEnter = (luxLookup.matSelect() as any)?._keyManager?.activeItem;
      const activeElement = document.activeElement as HTMLElement;
      LuxTestHelper.dispatchEvent(activeElement, LuxTestHelper.createKeyboardEvent('keydown', 13, activeElement, 'Enter'));
      await LuxTestHelper.wait(fixture);

      expect(activeBeforeEnter?.value?.key).toBe('100');
      expect(luxLookup.matSelect()?.panelOpen).toBe(false);

      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInputAfterReopen = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInputAfterReopen.value = 'a';
      LuxTestHelper.dispatchFakeEvent(filterInputAfterReopen, 'input');
      LuxTestHelper.dispatchEvent(
        filterInputAfterReopen,
        LuxTestHelper.createKeyboardEvent('keydown', 40, filterInputAfterReopen, 'ArrowDown')
      );
      await LuxTestHelper.wait(fixture);

      const activeAfterReopen = (luxLookup.matSelect() as any)?._keyManager?.activeItem;
      expect(activeAfterReopen).toBeTruthy();
    });

    it('aktiviert per Tab aus dem Filter die erste sichtbare Option', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;

      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 9, filterInput, 'Tab'));
      await vi.advanceTimersByTimeAsync(0);
      await LuxTestHelper.wait(fixture);

      const activeItem = (luxLookup.matSelect() as any)?._keyManager?.activeItem;
      expect(activeItem?.value?.key).toBe('1');
    });

    it('funktioniert mit Filterung und Auswahl kombiniert', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      const component = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'alg';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      (visibleOptions[0] as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      expect((component.value() as LuxLookupTableEntry)?.key).toBe('1100');
    });

    it('zeigt wieder alle Optionen bei leerem Suchfeld', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'bell';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      filterInput.value = '';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      expect(visibleOptions.length).toBe(5);
    });

    it('leert den Filter per Clear-Button', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'deu';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const clearButton = document.querySelector('.lux-select-panel-filter-clear-btn button') as HTMLButtonElement;
      clearButton.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      expect(visibleOptions.length).toBe(5);
    });

    it('ordnet selektierte Einträge nach oben (stabil)', async () => {
      const fixture = TestBed.createComponent(LuxFilterComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      const deutschlandOption = visibleOptions.find((opt) => opt.querySelector('span')?.innerText === 'Deutschland');
      expect(deutschlandOption).toBeDefined();

      (deutschlandOption as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      // Single-Select schließt das Panel nach Auswahl – erneut öffnen und Reihenfolge prüfen.
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const optionsAfter = Array.from(document.querySelectorAll('.mat-mdc-select-panel mat-option')) as HTMLElement[];
      const selectedOptions = optionsAfter.filter((opt) => opt.classList.contains('mdc-list-item--selected'));
      expect(selectedOptions.length).toBe(1);
      expect(selectedOptions[0].querySelector('span')?.innerText).toBe('Deutschland');
    });

    it('ordnet selektierte Einträge im Multiselect nach oben (stabil, unabhängig von Auswahlreihenfolge)', async () => {
      const fixture = TestBed.createComponent(LuxFilterMultipleComponent);
      const component = fixture.componentInstance;

      // Reihenfolge im Value ist absichtlich nicht die Originalreihenfolge.
      component.value.set([mockResultTest[3], mockResultTest[0]]);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      const texts = visibleOptions.map((opt) => opt.querySelector('span')?.innerText);

      expect(texts[0]).toBe('Afghanistan');
      expect(texts[1]).toBe('Deutschland');
    });

    it('funktioniert in Reactive Forms', async () => {
      const fixture = TestBed.createComponent(LuxFilterReactiveFormComponent);
      const component = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'afg';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      (visibleOptions[0] as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      expect(component.form.get('entry')?.value?.key).toBe('1');
    });

    it('funktioniert im Multiselect', async () => {
      const fixture = TestBed.createComponent(LuxFilterMultipleComponent);
      const component = fixture.componentInstance;
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'deu';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      (visibleOptions[0] as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      expect(document.activeElement).toBe(filterInput);

      // In Mehrfachauswahl bleibt das Panel nach der Auswahl typischerweise geöffnet.
      // Daher können wir direkt im selben Panel weiter filtern und selektieren.
      filterInput.value = 'alg';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options2 = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions2 = Array.from(options2).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      (visibleOptions2[0] as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      expect(document.activeElement).toBe(filterInput);
      const selectedEntries = component.value() as LuxLookupTableEntry[];
      expect(selectedEntries.length).toBe(2);
      expect(selectedEntries[0].key).toBe('100');
      expect(selectedEntries[1].key).toBe('1100');
    });

    it('sortiert im geöffneten Multiselect nicht sofort nach Auswahl', async () => {
      const fixture = TestBed.createComponent(LuxFilterMultipleComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      let options = Array.from(document.querySelectorAll('.mat-mdc-select-panel mat-option')) as HTMLElement[];
      let visibleOptions = options.filter((opt) => window.getComputedStyle(opt).display !== 'none');
      expect(visibleOptions[0].querySelector('span')?.innerText).toBe('Afghanistan');

      const deutschlandOption = visibleOptions.find((opt) => opt.querySelector('span')?.innerText === 'Deutschland');
      expect(deutschlandOption).toBeTruthy();
      (deutschlandOption as HTMLElement).click();
      await LuxTestHelper.wait(fixture);

      options = Array.from(document.querySelectorAll('.mat-mdc-select-panel mat-option')) as HTMLElement[];
      visibleOptions = options.filter((opt) => window.getComputedStyle(opt).display !== 'none');
      expect(visibleOptions[0].querySelector('span')?.innerText).toBe('Afghanistan');
    });

    it('hält im gefilterten Multiselect die Arrow-Navigation auf sichtbaren Optionen', async () => {
      const fixture = TestBed.createComponent(LuxFilterMultipleComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'deu';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      const visibleOptions = Array.from(options).filter((opt) => window.getComputedStyle(opt).display !== 'none');
      expect(visibleOptions.length).toBe(1);
      expect(visibleOptions[0].querySelector('span')?.innerText).toBe('Deutschland');

      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      await LuxTestHelper.wait(fixture);

      const luxLookup = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent))
        .componentInstance as LuxLookupComboboxComponent;
      const activeItem = (luxLookup.matSelect() as any)?._keyManager?.activeItem;
      expect(activeItem?.value?.key).toBe('100');
    });

    it('hält im gefilterten Multiselect nach Arrow den Fokus im Filter-Input', async () => {
      const fixture = TestBed.createComponent(LuxFilterMultipleComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const filterInput = document.querySelector('.lux-select-panel-filter-input') as HTMLInputElement;
      filterInput.value = 'deu';
      LuxTestHelper.dispatchFakeEvent(filterInput, 'input');
      await LuxTestHelper.wait(fixture);

      LuxTestHelper.dispatchEvent(filterInput, LuxTestHelper.createKeyboardEvent('keydown', 40, filterInput, 'ArrowDown'));
      await LuxTestHelper.wait(fixture);

      expect(document.activeElement).toBe(filterInput);
    });

    it('begrenzt die Panelhöhe unabhängig von luxEntryBlockSize', async () => {
      // jsdom hat keine Layout-Engine: getBoundingClientRect() liefert für Optionen und Filterzeile
      // immer 0, wodurch die Panelhöhen-Berechnung nicht sinnvoll geprüft werden könnte. Feste Höhen
      // bilden das reale Browser-Verhalten (Layout mit tatsächlicher Größe) nach.
      const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        if (this.classList.contains('mat-mdc-option')) {
          return { height: 40, width: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => {} } as DOMRect;
        }
        if (this.tagName.toLowerCase() === 'lux-select-panel-filter') {
          return { height: 56, width: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => {} } as DOMRect;
        }
        return originalGetBoundingClientRect.call(this);
      });

      const fixture = TestBed.createComponent(LuxVisibleOptionCountComponent);
      await LuxTestHelper.wait(fixture);

      const trigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
      trigger.click();
      await LuxTestHelper.wait(fixture);

      const panel = document.querySelector('.mat-mdc-select-panel') as HTMLElement;
      const filterHost = document.querySelector('lux-select-panel-filter') as HTMLElement;
      const options = Array.from(document.querySelectorAll('.mat-mdc-select-panel mat-option')) as HTMLElement[];
      const optionHeight = options[0].getBoundingClientRect().height;
      const filterHeight = filterHost.getBoundingClientRect().height;
      const maxHeight = parseFloat(panel.style.maxHeight);
      const combobox = fixture.componentInstance.combobox();

      expect(combobox.displayedEntries.length).toBe(5);
      expect(maxHeight).toBeCloseTo(filterHeight + optionHeight * 2, 0);
    });
  });

  describe('Signal Form ([formField])', () => {
    let fixture: ComponentFixture<LuxSignalFormComponent>;
    let component: LuxSignalFormComponent;
    let combobox: LuxLookupComboboxComponent;

    async function selectOption(index: number) {
      fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement.click();
      await LuxTestHelper.wait(fixture);
      const options = document.querySelectorAll('.mat-mdc-select-panel mat-option') as NodeListOf<HTMLElement>;
      options[index].click();
      await LuxTestHelper.wait(fixture);
    }

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxSignalFormComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
      combobox = fixture.debugElement.query(By.directive(LuxLookupComboboxComponent)).componentInstance;
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte nach der Auswahl eines Eintrags den Leereintrag wieder auswählen können', async () => {
      // Optionen: 0 = Leereintrag, 1 = Afghanistan, 2 = Bellux (ungültig), 3 = Ägypten, 4 = Deutschland, 5 = Algerien
      await selectOption(1);
      expect(component.model().lookupValue?.kurzText).toBe('Afghanistan');
      expect(combobox.value()?.kurzText).toBe('Afghanistan');

      await selectOption(0);
      // null statt undefined: Ein Signal Form entfernt Felder mit dem Wert undefined aus dem Feldbaum.
      expect(component.model().lookupValue).toBeNull();
      expect(combobox.value()).toBeNull();
      expect(fixture.debugElement.query(By.css('.mat-mdc-select-value-text'))?.nativeElement.textContent.trim() ?? '').toBe('');

      // Das Feld muss danach weiter bedienbar sein.
      await selectOption(4);
      expect(component.model().lookupValue?.kurzText).toBe('Deutschland');
    });
  });
});

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="5"
      [luxControlValidators]="validators()"
      [(luxValue)]="value"
      [luxCompareFn]="compareFn()"
      luxLookupId="test"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
      [luxRequired]="required()"
      [luxHint]="hint()"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxNoFormComponent {
  hint = signal('');
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );
  validators = signal<ValidatorFnType | undefined>(undefined);
  value = signal<any>(undefined);
  required = signal(false);
  compareFn = signal<LuxLookupCompareFn | undefined>(undefined);
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="5"
      luxLookupId="test"
      luxRenderProp="kurzText"
      [luxParameters]="params"
      luxLabel="Label"
      [formField]="signalForm.lookupValue"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent, FormField]
})
class LuxSignalFormComponent {
  readonly params = new LuxLookupParameters({
    knr: 101,
    fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
  });
  readonly model = signal<{ lookupValue: LuxLookupTableEntry | null }>({ lookupValue: null });
  readonly signalForm = form(this.model, (path) => {
    required(path.lookupValue, { when: () => false });
  });
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="11"
      [(luxValue)]="value"
      [luxEntryBlockSize]="8"
      luxLookupId="test"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
      (luxDataLoadedAsArray)="updateEntries($event)"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxScrollComponent {
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );
  value = signal<any>(undefined);

  readonly combobox = viewChild.required(LuxLookupComboboxComponent);

  myEntries: LuxLookupTableEntry[] = [];

  updateEntries(entries: LuxLookupTableEntry[]) {
    this.myEntries = entries;
  }
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="5"
      [(luxValue)]="value"
      [luxEnableFilter]="true"
      [luxWithEmptyEntry]="false"
      luxLookupId="filtercombo"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxFilterComponent {
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );
  value = signal<LuxLookupTableEntry | null | undefined>(undefined);
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="5"
      [(luxValue)]="value"
      [luxEnableFilter]="true"
      luxFilterPlaceholder="Mein Filter"
      luxFilterValue="init"
      luxFilterClearAriaLabel="Filter leeren"
      [luxWithEmptyEntry]="false"
      luxLookupId="filtercombobindings"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxFilterInputBindingsComponent {
  readonly combobox = viewChild.required(LuxLookupComboboxComponent);
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );
  value = signal<LuxLookupTableEntry | null | undefined>(undefined);
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="10"
      [(luxValue)]="value"
      [luxEnableFilter]="true"
      [luxEntryBlockSize]="5"
      luxFilterValue="init"
      [luxWithEmptyEntry]="false"
      luxLookupId="filtercomboloadall"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxFilterInitialLoadComponent {
  readonly combobox = viewChild.required(LuxLookupComboboxComponent);
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );
  value = signal<LuxLookupTableEntry | null | undefined>(undefined);
}

@Component({
  template: `
    <form [formGroup]="form">
      <lux-lookup-combobox
        luxTableNo="5"
        [luxEnableFilter]="true"
        [luxWithEmptyEntry]="false"
        luxLookupId="filtercomboform"
        luxRenderProp="kurzText"
        [luxParameters]="params()"
        luxControlBinding="entry"
      ></lux-lookup-combobox>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LuxLookupComboboxComponent]
})
class LuxFilterReactiveFormComponent {
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );

  form = new FormGroup({
    entry: new FormControl<LuxLookupTableEntry | null>(null)
  });
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="5"
      [(luxValue)]="value"
      [luxEnableFilter]="true"
      [luxMultiple]="true"
      luxLookupId="filtercombomulti"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxFilterMultipleComponent {
  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );
  value = signal<LuxLookupTableEntry[]>([]);
}

@Component({
  template: `
    <lux-lookup-combobox
      luxTableNo="11"
      [(luxValue)]="value"
      [luxEnableFilter]="true"
      [luxEntryBlockSize]="5"
      [luxVisibleOptionCount]="2"
      [luxWithEmptyEntry]="false"
      luxLookupId="visiblecountcombo"
      luxRenderProp="kurzText"
      [luxParameters]="params()"
      [luxLabel]="'Label'"
    ></lux-lookup-combobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupComboboxComponent]
})
class LuxVisibleOptionCountComponent {
  readonly combobox = viewChild.required(LuxLookupComboboxComponent);

  params = signal(
    new LuxLookupParameters({
      knr: 101,
      fields: [LuxFieldValues.kurz, LuxFieldValues.lang1, LuxFieldValues.lang2]
    })
  );

  value = signal<LuxLookupTableEntry | null | undefined>(undefined);
}

const mockResultTest = [
  {
    key: '1',
    kurzText: 'Afghanistan',
    langText1:
      'Lorem ipsum dolor \n sit amet consectetur adipisicing elit. Nulla officiis consectetur natus id iusto asperiores cum eum sint esse in?'
  },
  {
    key: '10',
    kurzText: 'Bellux',
    langText1: 'Belgien und Luxemburg',
    gueltigkeitVon: '19900101',
    gueltigkeitBis: '20090101'
  },
  {
    key: '11',
    kurzText: 'Ägypten',
    langText1: 'Ägypten'
  },
  {
    key: '100',
    kurzText: 'Deutschland',
    langText1: 'Deutschland'
  },
  {
    key: '1100',
    kurzText: 'Algerien',
    langText1: 'Algerien'
  },
  {
    key: '1111',
    kurzText: 'Finnland',
    langText1: 'Finnland'
  },
  {
    key: '1112',
    kurzText: 'Liechtenstein',
    langText1: 'Liechtenstein'
  },
  {
    key: '1113',
    kurzText: 'Österreich',
    langText1: 'Österreich'
  },
  {
    key: '1114',
    kurzText: 'Schweiz',
    langText1: 'Schweiz'
  },
  {
    key: '1115',
    kurzText: 'Färöer',
    langText1: 'Färöer'
  }
];

class MockLookupService {
  getLookupTable(tableNo: string, _parameters: LuxLookupParameters, _url: string): Observable<LuxLookupTableEntry[]> {
    return of(mockResultTest.slice(0, +tableNo));
  }
}
