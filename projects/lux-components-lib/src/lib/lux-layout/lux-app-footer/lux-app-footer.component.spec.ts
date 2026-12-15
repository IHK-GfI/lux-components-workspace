import { describe, it, beforeEach, expect } from 'vitest';
// noinspection DuplicatedCode

import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { LuxLinkComponent } from '../../lux-action/lux-link/lux-link.component';
import { LuxAppFooterButtonInfo } from './lux-app-footer-button-info';
import { LuxAppFooterButtonService } from './lux-app-footer-button.service';
import { LuxAppFooterLinkInfo } from './lux-app-footer-link-info';
import { LuxAppFooterLinkService } from './lux-app-footer-link.service';
import { LuxAppFooterComponent } from './lux-app-footer.component';

describe('LuxAppFooterComponent', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting(), provideLuxTranslocoTesting()]
    }).compileComponents();
  });

  describe('App-Footer-Buttons', () => {
    it('Sollte die Buttonreihenfolge beibehalten', async () => {
      const fixture = TestBed.createComponent(MockAppFooterButtonOrderComponent);
      const testComponent = fixture.componentInstance;
      fixture.detectChanges();

      let footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Weiter');
      expect(footerButtons[1].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[2].nativeElement.innerText).toContain('Abschließen');

      testComponent.nextBtn.alwaysVisible = true;
      testComponent.cancelBtn.alwaysVisible = true;
      testComponent.finishBtn.alwaysVisible = true;
      testComponent.refresh();
      fixture.detectChanges();

      footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Weiter');
      expect(footerButtons[1].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[2].nativeElement.innerText).toContain('Abschließen');

      testComponent.nextBtn.alwaysVisible = false;
      testComponent.cancelBtn.alwaysVisible = false;
      testComponent.finishBtn.alwaysVisible = false;
      testComponent.refresh();
      fixture.detectChanges();

      footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Weiter');
      expect(footerButtons[1].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[2].nativeElement.innerText).toContain('Abschließen');

      testComponent.nextBtn.prio = 3;
      testComponent.cancelBtn.prio = 2;
      testComponent.finishBtn.prio = 1;
      testComponent.refresh();
      fixture.detectChanges();

      footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Abschließen');
      expect(footerButtons[1].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[2].nativeElement.innerText).toContain('Weiter');

      testComponent.nextBtn.prio = 1;
      testComponent.cancelBtn.prio = 2;
      testComponent.finishBtn.prio = 3;
      testComponent.refresh();
      fixture.detectChanges();

      footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Weiter');
      expect(footerButtons[1].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[2].nativeElement.innerText).toContain('Abschließen');

      testComponent.nextBtn.prio = 2;
      testComponent.cancelBtn.prio = 1;
      testComponent.finishBtn.prio = 3;
      testComponent.refresh();
      fixture.detectChanges();

      footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[1].nativeElement.innerText).toContain('Weiter');
      expect(footerButtons[2].nativeElement.innerText).toContain('Abschließen');

      testComponent.nextBtn.alwaysVisible = true;
      testComponent.cancelBtn.alwaysVisible = false;
      testComponent.finishBtn.alwaysVisible = true;
      testComponent.nextBtn.prio = 1;
      testComponent.cancelBtn.prio = 2;
      testComponent.finishBtn.prio = 3;
      testComponent.refresh();
      fixture.detectChanges();

      footerButtons = fixture.debugElement.queryAll(By.css('button span.lux-button-label'));
      expect(footerButtons.length).toEqual(3);
      expect(footerButtons[0].nativeElement.innerText).toContain('Weiter');
      expect(footerButtons[1].nativeElement.innerText).toContain('Abbrechen');
      expect(footerButtons[2].nativeElement.innerText).toContain('Abschließen');
    });

    it('Sollte identische LuxAppFooterButtonInfos über den Konstruktor und die generateInfo-Method erzeugen', async () => {
      const label = 'Weiter';
      const cmd = 'next';
      const prio = 5;
      const color = 'primary';
      const disabled = false;
      const hidden = false;
      const raised = true;
      const flat = false;
      const stroked = false;
      const iconName = 'lux-interface-user-single';
      const alwaysVisible = true;
      const tooltip = 'Tooltip';
      const tooltipMenu = 'TooltipMenu';
      const onClick = () => {};

      const infoConstruktor = new LuxAppFooterButtonInfo(
        label,
        cmd,
        prio,
        color,
        disabled,
        hidden,
        raised,
        flat,
        stroked,
        iconName,
        alwaysVisible,
        tooltip,
        tooltipMenu,
        onClick
      );
      const infoMethod = LuxAppFooterButtonInfo.generateInfo({
        label,
        cmd,
        prio,
        color,
        disabled,
        hidden,
        raised,
        flat,
        stroked,
        iconName,
        alwaysVisible,
        tooltip,
        onClick
      });

      expect(infoConstruktor.label).toEqual(infoMethod.label);
      expect(infoConstruktor.cmd).toEqual(infoMethod.cmd);
      expect(infoConstruktor.prio).toEqual(infoMethod.prio);
      expect(infoConstruktor.color).toEqual(infoMethod.color);
      expect(infoConstruktor.disabled).toEqual(infoMethod.disabled);
      expect(infoConstruktor.hidden).toEqual(infoMethod.hidden);
      expect(infoConstruktor.raised).toEqual(infoMethod.raised);
      expect(infoConstruktor.iconName).toEqual(infoMethod.iconName);
      expect(infoConstruktor.alwaysVisible).toEqual(infoMethod.alwaysVisible);
      expect(infoConstruktor.tooltip).toEqual(infoMethod.tooltip);
      expect(infoConstruktor.onClick).toEqual(infoMethod.onClick);
    });

    it('Sollte eine LuxAppFooterButtonInfo über ein Teilobjekt erzeugen', async () => {
      const label = 'Weiter';
      const cmd = 'next';
      const disabled = false;
      const iconName = 'lux-interface-user-single';
      const onClick = () => {};

      const infoMethod = LuxAppFooterButtonInfo.generateInfo({ label, cmd, disabled, iconName, onClick });

      expect(infoMethod.label).toEqual(label);
      expect(infoMethod.cmd).toEqual(cmd);
      expect(infoMethod.prio).toEqual(0);
      expect(infoMethod.color).toBeUndefined();
      expect(infoMethod.disabled).toEqual(disabled);
      expect(infoMethod.hidden).toEqual(false);
      expect(infoMethod.raised).toEqual(true);
      expect(infoMethod.iconName).toEqual(iconName);
      expect(infoMethod.alwaysVisible).toEqual(false);
      expect(infoMethod.tooltip).toEqual('');
      expect(infoMethod.onClick).toEqual(onClick);
    });
  });

  describe('App-Footer-Links', () => {
    it('Sollte die Linkreihenfolge beibehalten', async () => {
      const fixture = TestBed.createComponent(MockAppFooterLinkOrderComponent);
      fixture.detectChanges();

      const footerLinks = fixture.debugElement.queryAll(By.css('a span.lux-button-label'));
      expect(footerLinks).toBeDefined();
      expect(footerLinks.length).toEqual(3);
      expect(footerLinks[0].nativeElement.innerText.trim()).toEqual('Link 1');
      expect(footerLinks[1].nativeElement.innerText.trim()).toEqual('Link 2');
      expect(footerLinks[2].nativeElement.innerText.trim()).toEqual('Link 3');
    });

    it('Sollte den Links das Label als luxTagId mitgeben', async () => {
      const fixture = TestBed.createComponent(MockAppFooterLinkOrderComponent);
      fixture.detectChanges();

      const links = fixture.debugElement.queryAll(By.directive(LuxLinkComponent));
      expect(links.map((link) => (link.componentInstance as LuxLinkComponent).luxTagId())).toEqual(['Link 1', 'Link 2', 'Link 3']);
    });
  });
});

@Component({
  template: ` <lux-app-footer luxVersion="0.1.2" /> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxAppFooterComponent]
})
class MockAppFooterButtonOrderComponent {
  private buttonService = inject(LuxAppFooterButtonService);

  nextBtn = LuxAppFooterButtonInfo.generateInfo({
    label: 'Weiter',
    cmd: 'next'
  });

  cancelBtn = LuxAppFooterButtonInfo.generateInfo({
    label: 'Abbrechen',
    cmd: 'cancel'
  });

  finishBtn = LuxAppFooterButtonInfo.generateInfo({
    label: 'Abschließen',
    cmd: 'finish'
  });

  constructor() {
    this.buttonService.buttonInfos = [this.nextBtn, this.cancelBtn, this.finishBtn];
  }

  // Unter OnPush wird der Footer nur bei einer neuen Emission des BehaviorSubject informiert
  // (markForCheck()) - eine reine Property-Mutation der bestehenden Button-Objekte reicht nicht.
  refresh() {
    this.buttonService.buttonInfos = [this.nextBtn, this.cancelBtn, this.finishBtn];
  }
}

@Component({
  selector: 'lux-mock-app-footer-link-order',
  template: ` <lux-app-footer luxVersion="0.1.3" /> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxAppFooterComponent]
})
class MockAppFooterLinkOrderComponent {
  private linkService = inject(LuxAppFooterLinkService);

  constructor() {
    // alwaysVisible=true, damit die Links unabhängig von der (unter jsdom nicht auswertbaren)
    // Breakpoint-Erkennung (desktopView) im Test sichtbar sind.
    this.linkService.linkInfos = [
      new LuxAppFooterLinkInfo('Link 1', 'path1', true),
      new LuxAppFooterLinkInfo('Link 2', 'path2', true),
      new LuxAppFooterLinkInfo('Link 3', 'path3', true)
    ];
  }
}
