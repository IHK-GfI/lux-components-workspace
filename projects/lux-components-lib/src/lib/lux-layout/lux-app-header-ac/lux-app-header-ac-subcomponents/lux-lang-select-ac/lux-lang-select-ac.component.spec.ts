import { describe, it, beforeEach, expect } from 'vitest';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { CookieService } from 'ngx-cookie-service';
import { provideLuxTranslocoTesting } from '../../../../../testing/transloco-test.provider';
import { LuxMenuItemComponent } from '../../../../lux-action/lux-menu/lux-menu-subcomponents/lux-menu-item.component';
import { LuxMenuComponent } from '../../../../lux-action/lux-menu/lux-menu.component';
import { LuxLangSelectAcComponent } from './lux-lang-select-ac.component';

describe('LuxLangSelectAcComponent', () => {
  let component: LuxLangSelectAcComponent;
  let fixture: ComponentFixture<LuxLangSelectAcComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideLuxTranslocoTesting(),
        { provide: CookieService, useClass: MockCookieService }
      ]
    }).compileComponents();
  });

  it('should create', async () => {
    fixture = TestBed.createComponent(LuxLangSelectAcComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('luxLocaleSupported', ['de', 'en']);
    fixture.detectChanges();
    await fixture.whenStable().then(() => {
      const transloco = TestBed.inject(TranslocoService);
      expect(component).toBeTruthy();
      expect(['de', 'en']).toContain(transloco.getActiveLang());
    });
  });

  it('Sollte dem Menü und den Einträgen eine luxTagId geben', () => {
    fixture = TestBed.createComponent(LuxLangSelectAcComponent);
    fixture.componentRef.setInput('luxLocaleSupported', ['de', 'en']);
    fixture.detectChanges();

    const menu = fixture.debugElement.query(By.directive(LuxMenuComponent)).componentInstance as LuxMenuComponent;
    // Die Einträge projiziert lux-menu nicht, deshalb über die Content-Query statt über By.directive lesen.
    const items: readonly LuxMenuItemComponent[] = menu.luxMenuItemComponentsQuery();
    expect(menu.luxTagId()).toEqual('lux-lang-select-menu');
    expect(items.map((item) => item.luxTagId())).toEqual(['lux-lang-select-de', 'lux-lang-select-en']);
  });
});

class MockCookieService {
  locale: string | undefined = 'de';

  get(name: string) {
    if (name === 'X-GFI-LANGUAGE') {
      return this.locale;
    }
    return '';
  }

  set(name: string, value: string) {
    this.locale = value;
  }
}
