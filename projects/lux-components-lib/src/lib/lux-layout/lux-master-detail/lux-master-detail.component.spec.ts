import { describe, it, beforeAll, beforeEach, expect } from 'vitest';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LuxA11yTestHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { LuxDetailViewComponent } from './lux-detail-view/lux-detail-view.component';
import { LuxMasterListComponent } from './lux-master-list/lux-master-list.component';
import { LuxMasterDetailComponent } from './lux-master-detail.component';

@Component({
  template: `
    <lux-master-detail [luxMasterIsLoading]="loading()" [luxMasterList]="items()">
      <lux-master-list luxTitleProp="name" />
      <lux-detail-view>
        <ng-template>Detail</ng-template>
      </lux-detail-view>
    </lux-master-detail>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxMasterDetailComponent, LuxDetailViewComponent, LuxMasterListComponent]
})
class MockMasterDetailComponent {
  readonly loading = signal(false);
  readonly items = signal<object[]>([{ name: 'Eintrag 1' }]);
}

describe('LuxMasterDetailComponent', () => {
  let fixture: ComponentFixture<MockMasterDetailComponent>;

  // Über die Query statt das DOM, weil lux-list den Spinner bei leerer Liste nicht einhängt.
  const spinnerContainer = (): HTMLElement =>
    fixture.debugElement.query(By.directive(LuxMasterDetailComponent)).componentInstance.masterSpinnerCard().nativeElement;

  const setLoading = async (loading: boolean) => {
    fixture.componentInstance.loading.set(loading);
    await LuxTestHelper.wait(fixture);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting(), provideLuxTranslocoTesting()]
    });
    fixture = TestBed.createComponent(MockMasterDetailComponent);
  });

  describe('Ladestatus', () => {
    const setItems = async (items: object[]) => {
      fixture.componentInstance.items.set(items);
      await LuxTestHelper.wait(fixture);
    };

    it('Sollte bei leerer Liste während des Ladens Skeleton-Platzhalter anzeigen', async () => {
      await setItems([]);

      await setLoading(true);

      expect(fixture.nativeElement.querySelectorAll('lux-list .lux-list-skeleton')).toHaveLength(5);
      expect(fixture.nativeElement.querySelector('.lux-list-empty-container')).toBeNull();
      expect(fixture.nativeElement.querySelector('.lux-master-progress-container')).toBeNull();
    });

    it('Sollte bei gefüllter Liste während des Ladens den Spinner statt Skeleton anzeigen', async () => {
      await setLoading(true);

      expect(fixture.nativeElement.querySelector('.lux-skeleton__item')).toBeNull();
      expect(spinnerContainer()).toBeTruthy();
      expect(spinnerContainer().closest('[role="row"]')?.classList).not.toContain('lux-display-none');
    });

    it('Sollte ohne Laden die Zeile des Spinners ausblenden, damit das Grid keine leere Zeile enthält', async () => {
      await setLoading(false);

      expect(spinnerContainer().closest('[role="row"]')?.classList).toContain('lux-display-none');
    });
  });

  describe('A11y (Ladezustand)', () => {
    beforeAll(() => {
      LuxA11yTestHelper.addA11yMatchers();
    });

    it('Sollte bei leerer Liste während des Ladens keine Barrierefreiheitsverletzungen haben', async () => {
      fixture.componentInstance.items.set([]);
      await LuxTestHelper.wait(fixture);

      await setLoading(true);

      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('Sollte bei gefüllter Liste während des Nachladens keine Barrierefreiheitsverletzungen haben', async () => {
      await setLoading(true);

      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });
  });

  describe('Einblenden des Lade-Spinners', () => {
    it('Sollte beim ersten Rendern mit luxMasterIsLoading=true nicht einblenden', async () => {
      await setLoading(true);

      expect(spinnerContainer().classList).not.toContain('lux-spinner-hidden');
      expect(spinnerContainer().classList).not.toContain('lux-spinner-fade-in');
    });

    it('Sollte beim Wechsel von false auf true einblenden', async () => {
      await setLoading(false);
      expect(spinnerContainer().classList).toContain('lux-spinner-hidden');

      await setLoading(true);

      expect(spinnerContainer().classList).not.toContain('lux-spinner-hidden');
      expect(spinnerContainer().classList).toContain('lux-spinner-fade-in');
    });

    it('Sollte nach dem Laden wieder ausblenden', async () => {
      await setLoading(false);
      await setLoading(true);

      await setLoading(false);

      expect(spinnerContainer().classList).toContain('lux-spinner-hidden');
      expect(spinnerContainer().classList).not.toContain('lux-spinner-fade-in');
    });
  });
});
