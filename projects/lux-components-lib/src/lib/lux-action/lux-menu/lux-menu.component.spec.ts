import { describe, it, beforeAll, beforeEach, expect, vi } from 'vitest';
import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LuxA11yTestHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { provideLuxTranslocoTesting } from '../../../testing/transloco-test.provider';
import { LuxDividerComponent } from '../../lux-layout/lux-divider/lux-divider.component';
import { LuxThemePalette } from '../../lux-util/lux-colors.enum';
import { LuxMenuItemComponent } from './lux-menu-subcomponents/lux-menu-item.component';
import { LuxMenuTriggerComponent } from './lux-menu-subcomponents/lux-menu-trigger.component';
import { LuxMenuComponent } from './lux-menu.component';

describe('LuxMenuComponent', () => {
  beforeAll(() => LuxA11yTestHelper.addA11yMatchers());
  let component: MockComponent;
  let fixture: ComponentFixture<MockComponent>;
  let menuComponent: LuxMenuComponent;
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting(), provideLuxTranslocoTesting()]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(MockComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    menuComponent = fixture.debugElement.query(By.directive(LuxMenuComponent)).componentInstance;
    overlayContainer = TestBed.inject(OverlayContainer);
  });

  it('Sollte erstellt werden', async () => {
    expect(component).toBeTruthy();
  });

  it('Sollte die MenuItems darstellen (nur im Menu und Extended)', async () => {
    // Vorbedingungen prüfen
    let menuItems = fixture.debugElement.queryAll(By.css('lux-menu-item'));
    expect(menuItems.length).toBe(0);
    expect(menuComponent.menuItems.length).toBe(0);
    expect(component.displayExtended()).toBe(true);

    // Änderungen durchführen
    component.generateItems(3);
    fixture.detectChanges();

    // Nachbedingungen prüfen
    menuItems = fixture.debugElement.queryAll(By.css('lux-button.lux-menu-item'));
    expect(menuItems.length).toBe(3);
    expect(menuComponent.menuItems.length).toBe(3);

    // Änderungen durchführen
    component.displayExtended.set(false);
    fixture.detectChanges();

    // Nachbedingungen prüfen
    const extendedMenuItems = fixture.debugElement.queryAll(By.css('lux-button.lux-menu-item'));
    expect(extendedMenuItems.length).toBe(3);
  });

  it('Sollte ohne Canvas-Kontext (z.B. jsdom ohne Mock) die Textbreite schätzen statt abzubrechen', async () => {
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    try {
      component.generateItems(3);
      await LuxTestHelper.wait(fixture);
      await updateExtendedMenuItems();

      expect(getContextSpy).toHaveBeenCalled();
      expect(fixture.debugElement.queryAll(By.css('lux-button.lux-menu-item')).length).toBe(3);
      expect(menuComponent.menuItems.every((item) => item.width() > 0)).toBe(true);
    } finally {
      getContextSpy.mockRestore();
    }
  });

  it('Sollte die MenuItems korrekt ausblenden wenn der Platz nicht mehr ausreicht', async () => {
    // Vorbedingungen testen
    component.generateItems(3);
    await updateExtendedMenuItems();
    expect(component.displayExtended()).toBe(true);

    const menuDebugEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    const offsetWidthSpy = vi.spyOn(menuDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
    const triggerDebugEl = fixture.debugElement.query(By.css('div.lux-menu-trigger'));
    vi.spyOn(triggerDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(190);
    await updateExtendedMenuItems();

    let extendedMenuItems = fixture.debugElement.queryAll(By.css('.lux-menu-item:not([style*=none])'));
    expect(extendedMenuItems.length).toBe(3);

    // Änderungen durchführen
    offsetWidthSpy.mockReturnValue(300);
    await updateExtendedMenuItems();

    // Nachbedingungen prüfen
    extendedMenuItems = fixture.debugElement.queryAll(By.css('.lux-menu-item:not([style*=none])'));
    expect(extendedMenuItems.length).toBeGreaterThan(0);
    expect(extendedMenuItems.length).toBeLessThan(3);
  });

  it('Zeigt Divider nur zwischen sichtbaren Aktionen in Button-Row und Overflow', async () => {
    component.generateItems(4);
    component.items()[0].dividerAfter = true;
    component.items()[2].dividerAfter = true;
    await LuxTestHelper.wait(fixture);

    const container = fixture.debugElement.query(By.css('.lux-menu-extended')).nativeElement as HTMLElement;
    vi.spyOn(container, 'offsetWidth', 'get').mockReturnValue(1200);
    vi.spyOn(menuComponent.menuTriggerElRef!.nativeElement, 'offsetWidth', 'get').mockReturnValue(50);
    await updateExtendedMenuItems();

    expect(menuComponent.extendedMenuEntries().length).toBe(6);

    expect(Array.from(container.querySelectorAll('lux-button.lux-menu-item, lux-divider')).map((element) => element.tagName)).toEqual([
      'LUX-BUTTON',
      'LUX-DIVIDER',
      'LUX-BUTTON',
      'LUX-BUTTON',
      'LUX-DIVIDER',
      'LUX-BUTTON'
    ]);
    expect(container.querySelectorAll('lux-divider[aria-hidden="true"]')).toHaveLength(2);
    expect(container.querySelectorAll('lux-divider mat-divider.mat-divider-vertical')).toHaveLength(2);
    expect(container.querySelector('lux-divider button, lux-divider[tabindex]')).toBeNull();

    component.maximumExtended.set(2);
    await updateExtendedMenuItems();
    expect(container.querySelectorAll('mat-divider')).toHaveLength(1);
    menuComponent.menuTriggerElRef!.nativeElement.click();
    await LuxTestHelper.wait(fixture);
    expect(
      Array.from(overlayContainer.getContainerElement().querySelectorAll('button.lux-menu-item, mat-divider')).map(
        (element) => element.tagName
      )
    ).toEqual(['BUTTON', 'MAT-DIVIDER', 'BUTTON']);
  });

  it('Unterdrueckt fuehrende, abschliessende und isolierte Divider nach Sichtbarkeitsaenderungen', async () => {
    component.generateItems(3);
    component.leadingDivider.set(true);
    component.trailingDivider.set(true);
    component.items()[0].dividerAfter = true;
    component.items()[1].dividerAfter = true;
    await LuxTestHelper.wait(fixture);
    vi.spyOn(fixture.debugElement.query(By.css('.lux-menu-extended')).nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
    vi.spyOn(menuComponent.menuTriggerElRef!.nativeElement, 'offsetWidth', 'get').mockReturnValue(50);
    await updateExtendedMenuItems();

    expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended mat-divider')).toHaveLength(2);
    component.items.update((items) => items.map((item, index) => (index === 1 ? { ...item, hidden: true } : item)));
    await updateExtendedMenuItems();
    expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended mat-divider')).toHaveLength(1);
    component.items.update((items) => items.map((item, index) => (index === 2 ? { ...item, hidden: true } : item)));
    await updateExtendedMenuItems();
    expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended mat-divider')).toHaveLength(0);

    component.displayExtended.set(false);
    await updateExtendedMenuItems();
    menuComponent.menuTriggerElRef!.nativeElement.click();
    await LuxTestHelper.wait(fixture);
    expect(overlayContainer.getContainerElement().querySelectorAll('mat-divider')).toHaveLength(0);
  });

  it('Zeigt konfigurierte Divider ohne weiteren Input in der Extended View und im Panel', async () => {
    component.generateItems(2);
    component.items()[0].dividerAfter = true;
    await LuxTestHelper.wait(fixture);
    vi.spyOn(fixture.debugElement.query(By.css('.lux-menu-extended')).nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
    vi.spyOn(menuComponent.menuTriggerElRef!.nativeElement, 'offsetWidth', 'get').mockReturnValue(50);
    await updateExtendedMenuItems();
    expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended mat-divider')).toHaveLength(1);
    component.displayExtended.set(false);
    await updateExtendedMenuItems();
    menuComponent.menuTriggerElRef!.nativeElement.click();
    await LuxTestHelper.wait(fixture);
    expect(overlayContainer.getContainerElement().querySelectorAll('mat-divider')).toHaveLength(1);
  });

  it('Beruecksichtigt die Divider-Breite beim Verschieben in das Overflow-Menue', async () => {
    component.generateItems(2);
    component.items()[0].dividerAfter = true;
    await LuxTestHelper.wait(fixture);
    const itemWidth = menuComponent.menuItems.reduce((width, item) => width + item.width(), 0);
    vi.spyOn(fixture.debugElement.query(By.css('.lux-menu-trigger')).nativeElement, 'offsetWidth', 'get').mockReturnValue(50);
    vi.spyOn(fixture.debugElement.query(By.css('.lux-menu-extended')).nativeElement, 'offsetWidth', 'get').mockReturnValue(itemWidth + 8);
    await updateExtendedMenuItems();

    expect(menuComponent.menuItems.filter((item) => item.extended())).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended mat-divider')).toHaveLength(0);
  });

  describe('Barrierefreiheit', () => {
    it('Hat mit vertikalem Divider in der erweiterten Button-Leiste keine Accessibility-Verstoesse', async () => {
      component.generateItems(2);
      component.items()[0].dividerAfter = true;
      fixture.detectChanges();
      vi.spyOn(fixture.debugElement.query(By.css('.lux-menu-extended')).nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
      vi.spyOn(menuComponent.menuTriggerElRef!.nativeElement, 'offsetWidth', 'get').mockReturnValue(50);
      menuComponent.updateExtendedMenuItems();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended button')).toHaveLength(2);
      expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended mat-divider')).toHaveLength(1);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
    });

    it('Hat im geoeffneten Menue mit horizontalem Divider keine Accessibility-Verstoesse', async () => {
      component.generateItems(2);
      component.items()[0].dividerAfter = true;
      component.displayExtended.set(false);
      fixture.detectChanges();
      menuComponent.menuTriggerElRef!.nativeElement.click();
      await LuxTestHelper.wait(fixture);

      const overlay = overlayContainer.getContainerElement();
      expect(overlay.querySelectorAll('button.lux-menu-item')).toHaveLength(2);
      expect(overlay.querySelectorAll('mat-divider')).toHaveLength(1);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
      await LuxA11yTestHelper.expectNoA11yViolations(overlay);
    });

    it('Hat mit deaktivierter und ladender Aktion im geoeffneten Menue keine Accessibility-Verstoesse', async () => {
      component.generateItems(2);
      component.displayExtended.set(false);
      component.items()[0].disabled = true;
      component.items()[1].loading = true;
      fixture.detectChanges();
      menuComponent.menuTriggerElRef!.nativeElement.click();
      await LuxTestHelper.wait(fixture);

      const overlay = overlayContainer.getContainerElement();
      expect(overlay.querySelectorAll('button.lux-menu-item')).toHaveLength(2);
      expect(overlay.querySelector('button.lux-menu-item[disabled]')).not.toBeNull();
      expect(overlay.querySelector('button.lux-menu-item[aria-disabled="true"] lux-progress')).not.toBeNull();
      await LuxA11yTestHelper.expectNoA11yViolations(overlay);
    });

    it('Hat bei teils erweiterten Aktionen und Overflow keine Accessibility-Verstoesse', async () => {
      component.generateItems(3);
      component.items()[0].dividerAfter = true;
      component.items()[1].dividerAfter = true;
      component.maximumExtended.set(1);
      fixture.detectChanges();
      vi.spyOn(fixture.debugElement.query(By.css('.lux-menu-extended')).nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
      menuComponent.updateExtendedMenuItems();
      fixture.detectChanges();
      menuComponent.menuTriggerElRef!.nativeElement.click();
      await LuxTestHelper.wait(fixture);

      const overlay = overlayContainer.getContainerElement();
      expect(fixture.nativeElement.querySelectorAll('.lux-menu-extended lux-button.lux-menu-item:not([style*=none])')).toHaveLength(1);
      expect(overlay.querySelectorAll('button.lux-menu-item')).toHaveLength(2);
      expect(overlay.querySelectorAll('mat-divider')).toHaveLength(1);
      await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
      await LuxA11yTestHelper.expectNoA11yViolations(overlay);
    });

    for (const large of [false, true]) {
      it(`Hat im geoeffneten ${large ? 'Large-' : 'Sektions-'}Panel keine Accessibility-Verstoesse`, async () => {
        component.generateItems(2);
        component.displayExtended.set(false);
        component.showSections.set(true);
        component.largePanel.set(large);
        component.items()[0].dividerAfter = true;
        fixture.detectChanges();
        menuComponent.menuTriggerElRef!.nativeElement.click();
        await LuxTestHelper.wait(fixture);

        const overlay = overlayContainer.getContainerElement();
        expect(overlay.querySelectorAll('button.lux-menu-item')).toHaveLength(2);
        expect(overlay.querySelectorAll('mat-divider')).toHaveLength(1);
        await LuxA11yTestHelper.expectNoA11yViolations(fixture.nativeElement);
        await LuxA11yTestHelper.expectNoA11yViolations(overlay);
      });
    }
  });

  it('Sollte einen eigenen Toggle-Button injecten', async () => {
    // Vorbedingungen testen
    component.generateItems(3);
    component.displayExtended.set(false);
    fixture.detectChanges();

    let defaultTriggerNode = fixture.debugElement.query(By.css('.lux-menu-trigger-default'));
    let mockTriggerNode = fixture.debugElement.query(By.css('.mock-trigger'));

    expect(defaultTriggerNode).not.toBeNull();
    expect(mockTriggerNode).toBeNull();

    // Änderungen durchführen
    component.showMockTrigger.set(true);
    fixture.detectChanges();

    // Nachbedingungen prüfen
    defaultTriggerNode = fixture.debugElement.query(By.css('.lux-menu-trigger-default'));
    mockTriggerNode = fixture.debugElement.query(By.css('.mock-trigger'));

    expect(defaultTriggerNode).toBeNull();
    expect(mockTriggerNode).not.toBeNull();
  });

  it('Sollte als Default-Trigger einen Icon-Button ohne sichtbares Label darstellen (luxMenuLabel nur für Screenreader)', async () => {
    component.generateItems(3);
    component.displayExtended.set(false);
    component.menuLabel.set('Aktionen');
    fixture.detectChanges();

    const triggerButton = fixture.debugElement.query(By.css('lux-button.lux-menu-trigger-default button')).nativeElement as HTMLElement;

    expect(triggerButton.classList).toContain('mat-mdc-icon-button');
    expect(triggerButton.querySelector('lux-icon')).not.toBeNull();
    expect(triggerButton.querySelector('.lux-button-label')).toBeNull();
    expect(triggerButton.textContent?.trim()).toBe('');
    expect(triggerButton.getAttribute('aria-label')).toBe('Aktionen');
  });

  it('Sollte die Klasse lux-menu-collapsed nur im Nicht-Extended-Modus setzen', async () => {
    let menuExtendedNode = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    expect(menuExtendedNode.nativeElement.classList).not.toContain('lux-menu-collapsed');

    component.displayExtended.set(false);
    fixture.detectChanges();

    menuExtendedNode = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    expect(menuExtendedNode.nativeElement.classList).toContain('lux-menu-collapsed');
  });

  it('Sollte nur n (n = luxMaximumExtend) Menu-Items darstellen', async () => {
    // Vorbedingungen testen
    component.generateItems(3);
    await updateExtendedMenuItems();

    const menuDebugEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    vi.spyOn(menuDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
    const triggerDebugEl = fixture.debugElement.query(By.css('div.lux-menu-trigger'));
    vi.spyOn(triggerDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(200);
    await updateExtendedMenuItems();

    let extendedMenuItems = fixture.debugElement.queryAll(By.css('.lux-menu-item:not([style*=none])'));
    expect(extendedMenuItems.length).toBe(3);

    // Änderungen durchführen
    component.maximumExtended.set(1);
    await updateExtendedMenuItems();

    // Nachbedingungen prüfen
    extendedMenuItems = fixture.debugElement.queryAll(By.css('.lux-menu-item:not([style*=none])'));
    expect(extendedMenuItems.length).toBe(1);

    // Änderungen durchführen
    component.maximumExtended.set(2);
    await updateExtendedMenuItems();

    // Nachbedingungen prüfen
    extendedMenuItems = fixture.debugElement.queryAll(By.css('.lux-menu-item:not([style*=none])'));
    expect(extendedMenuItems.length).toBe(2);
  });

  it('Sollte das extendedMenu rechtsbündig darstellen', async () => {
    // Vorbedingungen testen
    component.generateItems(3);
    component.maximumExtended.set(2);
    component.displayMenuLeft.set(true);
    await updateExtendedMenuItems();

    let menuExtendedEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    let children = menuExtendedEl.children;

    expect(children[0].nativeElement.classList).toContain('lux-menu-item');

    // Änderungen durchführen
    component.displayMenuLeft.set(false);
    await updateExtendedMenuItems();

    menuExtendedEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    children = menuExtendedEl.children;

    expect(children[0].nativeElement.classList).toContain('lux-menu-trigger');
  });

  it('Sollte luxIconShowRight nur auf erweiterten Menu-Buttons anwenden', async () => {
    component.generateItems(1);
    component.items()[0].iconName = 'lux-interface-setting-menu-1';
    component.items()[0].iconShowRight = true;
    component.items()[0].alwaysVisible = true;
    await updateExtendedMenuItems();

    // jsdom hat keine Layout-Engine (offsetWidth ist immer 0), daher Platz für erweiterte Items vorgeben
    const menuDebugEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
    vi.spyOn(menuDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
    const triggerDebugEl = fixture.debugElement.query(By.css('div.lux-menu-trigger'));
    vi.spyOn(triggerDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(200);
    await updateExtendedMenuItems();

    const extendedButton = fixture.debugElement.query(By.css('lux-button.lux-menu-item:not([style*=none]) button')).nativeElement;
    const extendedContent = extendedButton.querySelector('.lux-button-content-container') as HTMLElement;

    expect(extendedContent.children[0].classList).toContain('lux-button-label');
    expect(extendedContent.children[1].tagName).toBe('LUX-ICON');

    component.displayExtended.set(false);
    fixture.detectChanges();
    menuComponent.menuTriggerElRef!.nativeElement.click();
    fixture.detectChanges();

    const overlayEl = overlayContainer.getContainerElement();
    const menuItem = overlayEl.querySelector('button.lux-menu-item') as HTMLElement;
    const menuIcon = menuItem.querySelector('lux-icon') as HTMLElement;
    const menuLabel = menuItem.querySelector('.lux-button-label') as HTMLElement;

    expect(menuIcon.nextElementSibling).toBe(menuLabel);
  });

  it('Sollte Menu-Items deaktivieren', async () => {
    // Vorbedingungen testen
    component.generateItems(3);
    await updateExtendedMenuItems();

    menuComponent.menuTriggerElRef!.nativeElement.click();
    fixture.detectChanges();

    let disabledLength = fixture.debugElement.queryAll(By.css('.lux-menu-item:not(.lux-hidden) button[disabled]')).length;
    expect(disabledLength).toBe(0);

    // Änderungen durchführen
    component.items()[0].disabled = true;
    component.items()[1].disabled = true;
    component.items()[2].disabled = true;
    fixture.detectChanges();

    menuComponent.menuTriggerElRef!.nativeElement.click();
    fixture.detectChanges();

    // Nachbedingungen prüfen
    disabledLength = fixture.debugElement.queryAll(By.css('.lux-menu-item:not(.lux-hidden) button[disabled]')).length;
    expect(disabledLength).toBe(3);

    fixture.detectChanges();
  });

  it('Sollte zur Laufzeit weitere Menu-Items hinzufügen können', async () => {
    // Vorbedingungen testen
    component.generateItems(3);
    fixture.detectChanges();

    let items = fixture.debugElement.queryAll(By.css('.lux-menu-item:not(.lux-hidden)'));
    expect(items.length).toBe(3);

    // Änderungen durchführen
    component.pushItems(2);
    fixture.detectChanges();

    // Nachbedingungen prüfen
    items = fixture.debugElement.queryAll(By.css('.lux-menu-item:not(.lux-hidden)'));
    expect(items.length).toBe(5);
  });

  it('Sollte den Fokus auf den Custom-Trigger zurücksetzen nach dem Schließen des Menüs', async () => {
    // Vorbedingungen prüfen
    component.generateItems(3);
    component.showMockTrigger.set(true);
    fixture.detectChanges();

    const mockTriggerBtn = fixture.debugElement.query(By.css('.mock-trigger')).nativeElement as HTMLElement;
    const focusSpy = vi.spyOn(mockTriggerBtn, 'focus').mockReturnValue(undefined);

    // Menü schließen simulieren
    menuComponent.onMenuClosed();
    fixture.detectChanges();

    // Nachbedingungen prüfen
    expect(focusSpy).toHaveBeenCalled();
  });

  it('Sollte den Fokus auf den Default-Trigger zurücksetzen nach dem Schließen des Menüs (kein Custom-Trigger)', async () => {
    // Vorbedingungen prüfen
    component.generateItems(3);
    component.showMockTrigger.set(false);
    fixture.detectChanges();

    const defaultTriggerBtn = menuComponent.defaultTriggerElRef!.nativeElement.children.item(0) as HTMLElement;
    const focusSpy = vi.spyOn(defaultTriggerBtn, 'focus').mockReturnValue(undefined);

    // Menü schließen simulieren
    menuComponent.onMenuClosed();
    fixture.detectChanges();

    // Nachbedingungen prüfen
    expect(focusSpy).toHaveBeenCalled();
  });

  it('Sollte Panel-Items mit warn/accent Farbe die entsprechende Farbklasse vergeben', async () => {
    // Vorbedingungen
    component.generateItems(3);
    component.displayExtended.set(false);
    component.items()[0].color = 'warn';
    component.items()[1].color = 'accent';
    component.items()[2].color = 'primary';
    fixture.detectChanges();

    // Menü öffnen
    menuComponent.menuTriggerElRef!.nativeElement.click();
    fixture.detectChanges();

    // Nachbedingungen
    const overlayEl = overlayContainer.getContainerElement();
    const warnItems = overlayEl.querySelectorAll('button.lux-menu-item.lux-menu-item-color-warn');
    const accentItems = overlayEl.querySelectorAll('button.lux-menu-item.lux-menu-item-color-accent');
    const primaryItems = overlayEl.querySelectorAll('button.lux-menu-item:not(.lux-menu-item-color-warn):not(.lux-menu-item-color-accent)');

    expect(warnItems.length).toBe(1);
    expect(accentItems.length).toBe(1);
    expect(primaryItems.length).toBe(1);

    fixture.detectChanges();
  });

  describe('Attribut "luxLoading"', () => {
    it('Sollte am erweiterten Button einen Spinner anzeigen und Klicks unterdruecken', async () => {
      const clickedSpy = vi.spyOn(component, 'clicked').mockReturnValue(undefined);
      const notAllowedSpy = vi.spyOn(component, 'clickNotAllowed').mockReturnValue(undefined);
      component.generateItems(1);
      component.items()[0].loading = true;
      await updateExtendedMenuItems();

      // jsdom hat keine Layout-Engine (offsetWidth ist immer 0), daher Platz für erweiterte Items vorgeben
      const menuDebugEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
      vi.spyOn(menuDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
      const triggerDebugEl = fixture.debugElement.query(By.css('div.lux-menu-trigger'));
      vi.spyOn(triggerDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(200);
      await updateExtendedMenuItems();

      const button = fixture.debugElement.query(By.css('lux-button.lux-menu-item:not([style*=none]) button'));
      expect(button.nativeElement.querySelector('lux-progress')).not.toBeNull();
      expect(button.nativeElement.getAttribute('aria-disabled')).toBe('true');
      button.nativeElement.click();
      fixture.detectChanges();

      expect(clickedSpy).not.toHaveBeenCalled();
      expect(notAllowedSpy).toHaveBeenCalledTimes(1);

      component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, loading: false } : item)));
      fixture.detectChanges();
      expect(button.nativeElement.querySelector('lux-progress')).toBeNull();
      expect(button.nativeElement.getAttribute('aria-disabled')).toBeNull();
    });

    it('Sollte im Panel waehrend des Ladens aria-disabled setzen und Klicks unterdruecken', async () => {
      const clickedSpy = vi.spyOn(component, 'clicked').mockReturnValue(undefined);
      const notAllowedSpy = vi.spyOn(component, 'clickNotAllowed').mockReturnValue(undefined);
      component.generateItems(1);
      component.displayExtended.set(false);
      fixture.detectChanges();

      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      let button = overlayContainer.getContainerElement().querySelector('button.lux-menu-item') as HTMLButtonElement;
      expect(button.getAttribute('aria-disabled')).toBeNull();
      button.click();
      fixture.detectChanges();
      expect(clickedSpy).toHaveBeenCalledTimes(1);

      component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, loading: true } : item)));
      fixture.detectChanges();
      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      button = overlayContainer.getContainerElement().querySelector('button.lux-menu-item') as HTMLButtonElement;
      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(button.disabled).toBe(false);
      expect(button.querySelector('lux-progress')).not.toBeNull();
      button.click();
      fixture.detectChanges();
      expect(clickedSpy).toHaveBeenCalledTimes(1);
      expect(notAllowedSpy).toHaveBeenCalledTimes(1);

      fixture.detectChanges();
    });

    it('Sollte ein ladendes Panel-Item fokussierbar halten und beim Ende des Ladens den Fokus behalten', async () => {
      component.generateItems(1);
      component.displayExtended.set(false);
      component.items()[0].loading = true;
      fixture.detectChanges();

      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      const button = overlayContainer.getContainerElement().querySelector('button.lux-menu-item') as HTMLButtonElement;
      expect(button.disabled).toBe(false);
      expect(button.getAttribute('aria-disabled')).toBe('true');
      button.focus();
      expect(document.activeElement).toBe(button);

      component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, loading: false } : item)));
      fixture.detectChanges();

      expect(overlayContainer.getContainerElement().querySelector('button.lux-menu-item')).toBe(button);
      expect(button.getAttribute('aria-disabled')).toBeNull();
      expect(document.activeElement).toBe(button);

      fixture.detectChanges();
    });

    it('Sollte einen ladenden erweiterten Button fokussierbar halten und beim Ende des Ladens den Fokus behalten', async () => {
      component.generateItems(1);
      component.displayExtended.set(true);
      component.items()[0].loading = true;
      await updateExtendedMenuItems();

      // jsdom hat keine Layout-Engine (offsetWidth ist immer 0), daher Platz für erweiterte Items vorgeben
      const menuDebugEl = fixture.debugElement.query(By.css('div.lux-menu-extended'));
      vi.spyOn(menuDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(1200);
      const triggerDebugEl = fixture.debugElement.query(By.css('div.lux-menu-trigger'));
      vi.spyOn(triggerDebugEl.nativeElement, 'offsetWidth', 'get').mockReturnValue(200);
      await updateExtendedMenuItems();

      const button = fixture.debugElement.query(By.css('lux-button.lux-menu-item:not([style*=none]) button'))
        .nativeElement as HTMLButtonElement;
      expect(button.disabled).toBe(false);
      expect(button.getAttribute('aria-disabled')).toBe('true');
      button.focus();
      expect(document.activeElement).toBe(button);

      component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, loading: false } : item)));
      fixture.detectChanges();

      expect(fixture.debugElement.query(By.css('lux-button.lux-menu-item:not([style*=none]) button')).nativeElement).toBe(button);
      expect(button.getAttribute('aria-disabled')).toBeNull();
      expect(document.activeElement).toBe(button);
    });

    for (const large of [false, true]) {
      it(`Sollte im ${large ? 'Large-' : 'Sektions-'}Panel das Icon durch einen Spinner ersetzen`, async () => {
        component.generateItems(1);
        component.displayExtended.set(false);
        component.showSections.set(true);
        component.largePanel.set(large);
        component.items()[0].iconName = 'lux-interface-setting-menu-1';
        component.items()[0].loading = true;
        fixture.detectChanges();

        menuComponent.menuTriggerElRef!.nativeElement.click();
        fixture.detectChanges();

        const button = overlayContainer.getContainerElement().querySelector('button.lux-menu-item') as HTMLButtonElement;
        expect(button.querySelector('lux-progress')).not.toBeNull();
        expect(button.querySelector('lux-icon')).toBeNull();
        expect(button.getAttribute('aria-disabled')).toBe('true');

        component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, loading: false } : item)));
        fixture.detectChanges();
        expect(button.querySelector('lux-progress')).toBeNull();
        expect(button.querySelector('lux-icon')).not.toBeNull();

        fixture.detectChanges();
      });
    }
  });

  describe('Attribut "luxDisabledAria"', () => {
    it('Sollte sichtbare Buttons als aria-disabled markieren (kein natives disabled)', async () => {
      // Vorbedingungen prüfen
      component.generateItems(3);
      component.items()[0].disabledAria = true;
      await updateExtendedMenuItems();

      // Nachbedingungen prüfen
      const ariaDisabledButtons = fixture.debugElement.queryAll(By.css('.lux-menu-item:not(.lux-hidden) button[aria-disabled="true"]'));
      expect(ariaDisabledButtons.length).toBe(1);
      expect(ariaDisabledButtons[0].nativeElement.hasAttribute('disabled')).toBe(false);
    });

    it('Sollte bei sichtbaren Buttons luxClickNotAllowed statt luxClicked emittieren', async () => {
      // Vorbedingungen prüfen
      const clickedSpy = vi.spyOn(component, 'clicked').mockReturnValue(undefined);
      const notAllowedSpy = vi.spyOn(component, 'clickNotAllowed').mockReturnValue(undefined);
      component.generateItems(1);
      component.items()[0].disabledAria = true;
      await updateExtendedMenuItems();

      // Änderungen durchführen
      const buttonEl = fixture.debugElement.query(By.css('.lux-menu-item:not(.lux-hidden) button'));
      buttonEl.nativeElement.click();
      fixture.detectChanges();

      // Nachbedingungen prüfen
      expect(notAllowedSpy).toHaveBeenCalledTimes(1);
      expect(clickedSpy).not.toHaveBeenCalled();
    });

    it('Sollte Panel-Items als aria-disabled markieren, ohne natives disabled (bleiben fokussierbar)', async () => {
      // Vorbedingungen prüfen
      component.generateItems(3);
      component.displayExtended.set(false);
      component.items()[1].disabledAria = true;
      fixture.detectChanges();

      // Änderungen durchführen
      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      // Nachbedingungen prüfen
      const overlayEl = overlayContainer.getContainerElement();
      const ariaDisabledItems = overlayEl.querySelectorAll('button.lux-menu-item[aria-disabled="true"]');
      expect(ariaDisabledItems.length).toBe(1);
      // Kein natives disabled: Item bleibt fokussierbar und wird von der
      // Pfeiltasten-Navigation des mat-menu nicht übersprungen.
      expect(ariaDisabledItems[0].hasAttribute('disabled')).toBe(false);

      fixture.detectChanges();
    });

    it('Sollte bei Panel-Items luxClickNotAllowed statt luxClicked emittieren', async () => {
      // Vorbedingungen prüfen
      const clickedSpy = vi.spyOn(component, 'clicked').mockReturnValue(undefined);
      const notAllowedSpy = vi.spyOn(component, 'clickNotAllowed').mockReturnValue(undefined);
      component.generateItems(2);
      component.displayExtended.set(false);
      component.items()[0].disabledAria = true;
      fixture.detectChanges();

      // Änderungen durchführen
      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      const overlayEl = overlayContainer.getContainerElement();
      const ariaDisabledItem = overlayEl.querySelector('button.lux-menu-item[aria-disabled="true"]') as HTMLElement;
      ariaDisabledItem.click();
      fixture.detectChanges();

      // Nachbedingungen prüfen
      expect(notAllowedSpy).toHaveBeenCalledTimes(1);
      expect(clickedSpy).not.toHaveBeenCalled();

      fixture.detectChanges();
    });

    it('Sollte aria-disabled behalten, wenn luxDisabled zur Laufzeit von true auf false wechselt', async () => {
      // Regression: Das MatMenuItem-Host-Binding (aria-disabled = disabled) schreibt das
      // Attribut bei einer eigenen Wertänderung neu und würde den Direktiven-Wert überschreiben.
      component.generateItems(2);
      component.displayExtended.set(false);
      component.items()[0].disabledAria = true;
      component.items()[0].disabled = true;
      fixture.detectChanges();

      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, disabled: false } : item)));
      fixture.detectChanges();

      const overlayEl = overlayContainer.getContainerElement();
      const ariaDisabledItems = overlayEl.querySelectorAll('button.lux-menu-item[aria-disabled="true"]');
      expect(ariaDisabledItems.length).toBe(1);
      expect(ariaDisabledItems[0].hasAttribute('disabled')).toBe(false);

      fixture.detectChanges();
    });

    it('Sollte aria-disabled entfernen, wenn luxDisabledAria zurückgesetzt wird', async () => {
      component.generateItems(2);
      component.displayExtended.set(false);
      component.items()[0].disabledAria = true;
      fixture.detectChanges();

      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      component.items.update((items) => items.map((item, index) => (index === 0 ? { ...item, disabledAria: false } : item)));
      fixture.detectChanges();

      const overlayEl = overlayContainer.getContainerElement();
      expect(overlayEl.querySelectorAll('button.lux-menu-item[aria-disabled="true"]').length).toBe(0);

      fixture.detectChanges();
    });

    it('Sollte luxHidden unverändert lassen (verstecktes Item erscheint trotz luxDisabledAria nicht im Panel)', async () => {
      component.generateItems(2);
      component.displayExtended.set(false);
      component.items()[0].disabledAria = true;
      component.items()[0].hidden = true;
      fixture.detectChanges();

      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      const overlayEl = overlayContainer.getContainerElement();
      expect(overlayEl.querySelectorAll('button.lux-menu-item').length).toBe(1);
      expect(overlayEl.querySelectorAll('button.lux-menu-item[aria-disabled="true"]').length).toBe(0);

      fixture.detectChanges();
    });

    it('Sollte luxDisabled unverändert lassen (natives disabled, kein luxClickNotAllowed)', async () => {
      // Vorbedingungen prüfen
      const notAllowedSpy = vi.spyOn(component, 'clickNotAllowed').mockReturnValue(undefined);
      component.generateItems(2);
      component.displayExtended.set(false);
      component.items()[0].disabled = true;
      fixture.detectChanges();

      // Änderungen durchführen
      menuComponent.menuTriggerElRef!.nativeElement.click();
      fixture.detectChanges();

      // Nachbedingungen prüfen
      const overlayEl = overlayContainer.getContainerElement();
      const disabledItems = overlayEl.querySelectorAll('button.lux-menu-item[disabled]');
      expect(disabledItems.length).toBe(1);
      expect(notAllowedSpy).not.toHaveBeenCalled();

      fixture.detectChanges();
    });
  });

  const updateExtendedMenuItems = async () => {
    fixture.detectChanges();
    menuComponent.updateExtendedMenuItems();
    fixture.detectChanges();
  };
});

interface MockMenuItem {
  label: string;
  cmd?: string;
  iconName?: string;
  iconShowRight?: boolean;
  tagId: string;
  alwaysVisible: boolean;
  disabled: boolean;
  disabledAria: boolean;
  loading: boolean;
  hidden: boolean;
  raised?: boolean;
  color: LuxThemePalette;
  dividerAfter?: boolean;
}

@Component({
  template: `<lux-menu
    luxTagId="mock-menu"
    [luxMenuLabel]="menuLabel()"
    [luxDisplayMenuLeft]="displayMenuLeft()"
    [luxDisplayExtended]="displayExtended()"
    [luxMaximumExtended]="maximumExtended()"
    [luxClassName]="className()"
    [luxShowSections]="showSections()"
    [luxMenuPanelLarge]="largePanel()"
    (luxMenuClosed)="closed()"
  >
    @if (leadingDivider()) {
      <lux-divider #menuSection></lux-divider>
    }
    @for (item of items(); track item.label) {
      <lux-menu-item
        [luxLabel]="item.label"
        [luxIconName]="item.iconName"
        [luxIconShowRight]="item.iconShowRight"
        [luxTagId]="item.label"
        [luxAlwaysVisible]="item.alwaysVisible"
        [luxDisabled]="item.disabled"
        [luxDisabledAria]="item.disabledAria"
        [luxLoading]="item.loading"
        [luxHidden]="item.hidden"
        [luxRaised]="item.raised"
        [luxColor]="item.color"
        (luxClicked)="clicked()"
        (luxClickNotAllowed)="clickNotAllowed()"
        #menuSection
      >
      </lux-menu-item>
      @if (item.dividerAfter) {
        <lux-divider #menuSection></lux-divider>
      }
    }
    @if (trailingDivider()) {
      <lux-divider #menuSection></lux-divider>
    }
    @if (showMockTrigger()) {
      <lux-menu-trigger>
        <button class="mock-trigger">Mock-Spock</button>
      </lux-menu-trigger>
    }
  </lux-menu>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxMenuComponent, LuxMenuItemComponent, LuxMenuTriggerComponent, LuxDividerComponent]
})
class MockComponent {
  menuLabel = signal('');
  displayMenuLeft = signal(true);
  displayExtended = signal(true);
  maximumExtended = signal(5);
  className = signal('');
  showSections = signal(false);
  largePanel = signal(false);
  showMockTrigger = signal(false);
  leadingDivider = signal(false);
  trailingDivider = signal(false);

  items = signal<MockMenuItem[]>([]);

  clicked() {}

  clickNotAllowed() {}

  closed() {}

  generateItems(amount: number) {
    this.items.set([]);
    this.pushItems(amount);
  }

  pushItems(amount: number) {
    const start = this.items().length;
    const newItems: MockMenuItem[] = [];
    for (let i = 0; i < amount; i++) {
      newItems.push({
        label: 'Label ' + (start + i),
        tagId: 'TagId ' + (start + i),
        alwaysVisible: false,
        disabled: false,
        disabledAria: false,
        loading: false,
        hidden: false,
        color: 'primary'
      });
    }
    this.items.update((items) => [...items, ...newItems]);
  }
}
