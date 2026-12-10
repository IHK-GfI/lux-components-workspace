import { describe, it, beforeAll, beforeEach, afterEach, expect, vi } from 'vitest';
// noinspection DuplicatedCode

import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Observable, of } from 'rxjs';
import { LuxA11yTestHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { ValidatorFnType } from '../../lux-form/lux-form-model/lux-form-component-base.class';
import { LuxInputPrefixComponent } from '../../lux-form/lux-input/lux-input-subcomponents/lux-input-prefix.component';
import { LuxInputSuffixComponent } from '../../lux-form/lux-input/lux-input-subcomponents/lux-input-suffix.component';
import { LuxConsoleService } from '../../lux-util/lux-console.service';
import { LuxLookupCompareFn, luxLookupCompareKeyFn, luxLookupCompareKurzTextFn } from '../lux-lookup-model/lux-lookup-component';
import { LuxFieldValues, LuxLookupParameters } from '../lux-lookup-model/lux-lookup-parameters';
import { LuxLookupTableEntry } from '../lux-lookup-model/lux-lookup-table-entry';
import { LuxLookupHandlerService } from '../lux-lookup-service/lux-lookup-handler.service';
import { LuxLookupService } from '../lux-lookup-service/lux-lookup.service';
import { LuxLookupAutocompleteComponent } from './lux-lookup-autocomplete.component';

describe('LuxLookupAutocompleteComponent', () => {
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

  describe('Loading-State', () => {
    let fixture: ComponentFixture<LuxLoadingLookupAutocompleteComponent>;

    const openPanel = () => {
      const autocomplete = fixture.debugElement.query(By.directive(LuxLookupAutocompleteComponent))
        .componentInstance as LuxLookupAutocompleteComponent;
      autocomplete.matAutocompleteTrigger()?.openPanel();
    };

    afterEach(() => {
      fixture.destroy();
    });

    beforeAll(() => {
      LuxA11yTestHelper.addA11yMatchers();
    });

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxLoadingLookupAutocompleteComponent);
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

      const wrapper = fixture.debugElement.query(By.css('lux-form-control-wrapper'));
      expect(document.querySelectorAll('.lux-skeleton-option .lux-skeleton__item').length).toBe(3);
      expect(wrapper.nativeElement.getAttribute('aria-busy')).toBe('true');
    });

    it('Sollte während des Ladens im geöffneten Panel einen zugänglichen Ladetext haben und keine A11y-Verstöße melden', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      expect(document.querySelector('.lux-skeleton-option')?.getAttribute('aria-label')).toBe('Optionen werden geladen.');
      await LuxA11yTestHelper.expectNoA11yViolations(document.querySelector('.cdk-overlay-container') as HTMLElement);
    });

    it('Sollte nach dem Laden die Skeletons entfernen', async () => {
      fixture.componentInstance.loading.set(true);
      await LuxTestHelper.wait(fixture);
      fixture.componentInstance.loading.set(false);
      await LuxTestHelper.wait(fixture);
      openPanel();
      await LuxTestHelper.wait(fixture);

      const wrapper = fixture.debugElement.query(By.css('lux-form-control-wrapper'));
      expect(document.querySelector('.lux-skeleton-option')).toBeNull();
      expect(wrapper.nativeElement.getAttribute('aria-busy')).toBeNull();
    });
  });

  describe('Außerhalb einer Form', () => {
    let fixture: ComponentFixture<LuxNoFormComponent>;
    let component: LuxNoFormComponent;
    let autocomplete: LuxLookupAutocompleteComponent;

    beforeEach(async () => {
      fixture = TestBed.createComponent(LuxNoFormComponent);
      component = fixture.componentInstance;
      autocomplete = fixture.debugElement.query(By.directive(LuxLookupAutocompleteComponent)).componentInstance;
      await LuxTestHelper.wait(fixture);
      // Ersatz für die reale setTimeout-Wartezeit: Bei aktiven Vitest-Fake-Timern (vi.useFakeTimers())
      // würde ein echter setTimeout-basierter Promise sonst nie auflösen (die virtuelle Uhr steht still).
      await vi.advanceTimersByTimeAsync(autocomplete.luxDebounceTime());
      await LuxTestHelper.wait(fixture);
    });

    it('Sollte aria-invalid dem angezeigten Fehler folgen lassen', async () => {
      const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;
      expect(inputEl.getAttribute('aria-invalid')).toEqual('false');

      component.validators.set(() => ({ min: { min: 5, actual: 1 } }));
      await LuxTestHelper.wait(fixture);
      autocomplete.formControl.markAsTouched();
      await LuxTestHelper.wait(fixture);
      expect(inputEl.getAttribute('aria-invalid')).toEqual('true');

      component.validators.set(() => null);
      await LuxTestHelper.wait(fixture);
      expect(inputEl.getAttribute('aria-invalid')).toEqual('false');
    });

    it('Validatoren setzen und korrekte Fehlermeldung anzeigen', async () => {
      // Vorbedingungen testen
      let errorEl = fixture.debugElement.query(By.css('mat-error'));
      expect(errorEl).toBeNull();
      expect(autocomplete.formControl.valid).toBeTruthy();

      // Änderungen durchführen
      component.validators.set(Validators.compose([Validators.required]));
      await LuxTestHelper.wait(fixture);
      autocomplete.formControl.markAsTouched();
      autocomplete.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);

      // Nachbedingungen testen
      errorEl = fixture.debugElement.query(By.css('mat-error'));
      expect(errorEl).toBeTruthy();
      expect(errorEl.nativeElement.innerText.trim()).toEqual('* Pflichtfeld');
      expect(autocomplete.formControl.valid).toBeFalsy();
    });

    it('Sollte aria-describedby nur auf den angezeigten Hinweis oder Fehler verweisen', async () => {
      const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;
      expect(inputEl.hasAttribute('aria-describedby')).toBe(false);

      component.hint.set('Ein Hinweis');
      await LuxTestHelper.wait(fixture);
      const hint: HTMLElement = fixture.debugElement.query(By.css('mat-hint')).nativeElement;
      expect(inputEl.getAttribute('aria-describedby')).toBe(hint.id);

      component.validators.set(Validators.compose([Validators.required]));
      await LuxTestHelper.wait(fixture);
      autocomplete.formControl.markAsTouched();
      autocomplete.formControl.updateValueAndValidity();
      await LuxTestHelper.wait(fixture);
      const error: HTMLElement = fixture.debugElement.query(By.css('mat-error')).nativeElement;
      expect(inputEl.getAttribute('aria-describedby')).toBe(error.id);
    });

    it('Sollte die Optionen ausgeben wie sie geladen wurden', async () => {
      expect(autocomplete.matInput()!.nativeElement.value).toEqual('');
      expect(autocomplete.formControl.dirty).toBe(false);

      // Änderungen durchführen
      LuxTestHelper.typeInElement(autocomplete.matInput()!.nativeElement, 'A');
      await LuxTestHelper.wait(fixture, autocomplete.luxDebounceTime());

      // Nachbedingungen testen
      expect(autocomplete.formControl.dirty).toBe(true);
      const options = document.querySelectorAll('mat-option');

      expect(options?.length).toEqual(5);
      expect(options[0].querySelector('span')?.innerText).toEqual('Afghanistan');
      expect(options[1].querySelector('span')?.innerText).toEqual('Armenien');
      expect(options[2].querySelector('span')?.innerText).toEqual('Angola');
      expect(options[3].querySelector('span')?.innerText).toEqual('Andorra');
      expect(options[4].querySelector('span')?.innerText).toEqual('Algerien');
    });

    it('Sollte die Optionen sortiert nach Kurztext ausgeben', async () => {
      expect(autocomplete.matInput()!.nativeElement.value).toEqual('');

      // Änderungen durchführen
      component.compareFn.set(luxLookupCompareKurzTextFn);
      await LuxTestHelper.wait(fixture);
      fixture.debugElement.injector.get(LuxLookupHandlerService).reloadData('test');
      await LuxTestHelper.wait(fixture);
      LuxTestHelper.typeInElement(autocomplete.matInput()!.nativeElement, 'A');
      await LuxTestHelper.wait(fixture, autocomplete.luxDebounceTime());

      // Nachbedingungen testen
      const options = document.querySelectorAll('mat-option');

      expect(options?.length).toEqual(5);
      expect(options[0].querySelector('span')?.innerText).toEqual('Afghanistan');
      expect(options[1].querySelector('span')?.innerText).toEqual('Algerien');
      expect(options[2].querySelector('span')?.innerText).toEqual('Andorra');
      expect(options[3].querySelector('span')?.innerText).toEqual('Angola');
      expect(options[4].querySelector('span')?.innerText).toEqual('Armenien');
    });

    it('Sollte die Optionen sortiert nach Schlüssel ausgeben', async () => {
      expect(autocomplete.matInput()!.nativeElement.value).toEqual('');

      // Änderungen durchführen
      component.compareFn.set(luxLookupCompareKeyFn);
      await LuxTestHelper.wait(fixture);
      fixture.debugElement.injector.get(LuxLookupHandlerService).reloadData('test');
      await LuxTestHelper.wait(fixture);
      LuxTestHelper.typeInElement(autocomplete.matInput()!.nativeElement, 'A');
      await LuxTestHelper.wait(fixture, autocomplete.luxDebounceTime());

      // Nachbedingungen testen
      const options = document.querySelectorAll('mat-option');

      expect(options?.length).toEqual(5);
      expect(options[0].querySelector('span')?.innerText).toEqual('Afghanistan');
      expect(options[1].querySelector('span')?.innerText).toEqual('Armenien');
      expect(options[2].querySelector('span')?.innerText).toEqual('Angola');
      expect(options[3].querySelector('span')?.innerText).toEqual('Andorra');
      expect(options[4].querySelector('span')?.innerText).toEqual('Algerien');
    });

    describe('Clear-Button', () => {
      beforeEach(async () => {
        component.clearable.set(true);
        await LuxTestHelper.wait(fixture);
      });

      it('Sollte den Wert über den Clear-Button zurücksetzen', async () => {
        expect(autocomplete.formControl.dirty).toBe(false);

        LuxTestHelper.typeInElement(autocomplete.matInput()!.nativeElement, 'A');
        await LuxTestHelper.wait(fixture, autocomplete.luxDebounceTime());

        expect(autocomplete.formControl.value as any).toEqual('A');
        expect(fixture.debugElement.query(By.css('.lux-input-clear-btn button'))).toBeTruthy();

        fixture.debugElement.query(By.css('.lux-input-clear-btn button')).nativeElement.click();
        await LuxTestHelper.wait(fixture);

        expect(autocomplete.formControl.value).toBeNull();
        expect(autocomplete.matInput()!.nativeElement.value).toEqual('');
        expect(autocomplete.formControl.dirty).toBe(true);
      });
    });
  });

  describe('Präfix und Suffix', () => {
    it('Sollte Präfix und Suffix vor bzw. nach dem Eingabefeld anzeigen', async () => {
      const fixture = TestBed.createComponent(LuxPrefixSuffixComponent);
      await LuxTestHelper.wait(fixture);

      const prefixContainer = fixture.debugElement.query(By.css('.lux-input-prefix-container'));
      const suffixContainer = fixture.debugElement.query(By.css('.lux-input-suffix-container'));
      expect(prefixContainer.nativeElement.textContent.trim()).toEqual('Präfix');
      expect(suffixContainer.nativeElement.textContent.trim()).toEqual('Suffix');

      const row: HTMLElement = fixture.debugElement.query(By.css('.lux-input-row-authentic')).nativeElement;
      const children = Array.from(row.children);
      const input = row.querySelector('input')!;
      expect(children.indexOf(prefixContainer.nativeElement)).toBeLessThan(children.indexOf(input));
      expect(children.indexOf(suffixContainer.nativeElement)).toBeGreaterThan(children.indexOf(input));
    });

    it('Sollte ohne Präfix und Suffix keine Container rendern', async () => {
      const fixture = TestBed.createComponent(LuxNoFormComponent);
      await LuxTestHelper.wait(fixture);

      expect(fixture.debugElement.query(By.css('.lux-input-prefix-container'))).toBeNull();
      expect(fixture.debugElement.query(By.css('.lux-input-suffix-container'))).toBeNull();
    });
  });
});

@Component({
  selector: 'lux-prefix-suffix-component',
  template: `
    <lux-lookup-autocomplete luxTableNo="1004" [luxParameters]="params" luxLookupId="test" luxLabel="Label">
      <lux-input-prefix>Präfix</lux-input-prefix>
      <lux-input-suffix>Suffix</lux-input-suffix>
    </lux-lookup-autocomplete>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupAutocompleteComponent, LuxInputPrefixComponent, LuxInputSuffixComponent]
})
class LuxPrefixSuffixComponent {
  params = new LuxLookupParameters({ knr: 101, fields: [LuxFieldValues.kurz] });
}

@Component({
  template: `
    <lux-lookup-autocomplete
      luxTableNo="1004"
      [luxParameters]="params"
      luxRenderProp="kurzText"
      luxLookupId="loading"
      [luxLabel]="'Label'"
      [luxLoading]="loading()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupAutocompleteComponent]
})
class LuxLoadingLookupAutocompleteComponent {
  params = new LuxLookupParameters({ knr: 101, fields: [LuxFieldValues.kurz] });
  loading = signal(false);
}

@Component({
  selector: 'lux-no-form-component',
  template: `
    <lux-lookup-autocomplete
      luxTableNo="1004"
      [luxParameters]="params()"
      luxRenderProp="kurzText"
      [luxCompareFn]="compareFn()"
      [luxControlValidators]="validators()"
      [luxClearable]="clearable()"
      [luxClearAriaLabel]="clearAriaLabel()"
      [(luxValue)]="value"
      luxLookupId="test"
      [luxLabel]="'Label'"
      [luxHint]="hint()"
    ></lux-lookup-autocomplete>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLookupAutocompleteComponent]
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
  compareFn = signal<LuxLookupCompareFn | undefined>(undefined);
  clearable = signal(false);
  clearAriaLabel = signal('Wert leeren');
}

class MockLookupService {
  getLookupTable(_tableNo: string, _parameters: LuxLookupParameters, _url: string): Observable<LuxLookupTableEntry[]> {
    return of([
      {
        key: '1',
        kurzText: 'Afghanistan',
        langText1:
          'Lorem ipsum dolor \n sit amet consectetur adipisicing elit. Nulla officiis consectetur natus id iusto asperiores cum eum sint esse in?'
      },
      {
        key: '10',
        kurzText: 'Armenien',
        langText1: 'Armenien'
      },
      {
        key: '11',
        kurzText: 'Angola',
        langText1: 'Angola'
      },
      {
        key: '100',
        kurzText: 'Andorra',
        langText1: 'Andorra'
      },
      {
        key: '1100',
        kurzText: 'Algerien',
        langText1: 'Algerien'
      }
    ]);
  }
}
