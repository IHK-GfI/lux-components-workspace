import { NgClass, NgStyle, NgTemplateOutlet } from '@angular/common';
import {
  AfterContentInit,
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  OutputRefSubscription,
  contentChild,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { MatDivider } from '@angular/material/divider';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { TranslocoPipe } from '@jsverse/transloco';
import { LuxAriaDisabledDirective } from '../../lux-directives/lux-aria/lux-aria-disabled.directive';
import { LuxAriaLabelDirective } from '../../lux-directives/lux-aria/lux-aria-label.directive';
import { LuxTabIndexDirective } from '../../lux-directives/lux-tabindex/lux-tab-index.directive';
import { LuxTagIdDirective } from '../../lux-directives/lux-tag-id/lux-tag-id.directive';
import { LUX_TOOLTIP_HOST, LuxTooltipHost } from '../../lux-directives/lux-tooltip/lux-tooltip-host';
import { LuxTooltipDirective } from '../../lux-directives/lux-tooltip/lux-tooltip.directive';
import { LuxIconComponent } from '../../lux-icon/lux-icon/lux-icon.component';
import { LuxProgressComponent } from '../../lux-common/lux-progress/lux-progress.component';
import { LuxDividerComponent } from '../../lux-layout/lux-divider/lux-divider.component';
import { LuxThemeService } from '../../lux-theme/lux-theme.service';
import { LuxUtil } from '../../lux-util/lux-util';
import { LuxButtonComponent } from '../lux-button/lux-button.component';
import { LuxMenuItemComponent } from './lux-menu-subcomponents/lux-menu-item.component';
import { LuxMenuPanelHeaderComponent } from './lux-menu-subcomponents/lux-menu-panel-header.component';
import { LuxMenuSectionTitleComponent } from './lux-menu-subcomponents/lux-menu-section-title.component';
import { LuxMenuTriggerComponent } from './lux-menu-subcomponents/lux-menu-trigger.component';

@Component({
  selector: 'lux-menu',
  templateUrl: './lux-menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:resize)': 'windowResize()'
  },
  imports: [
    NgTemplateOutlet,
    LuxButtonComponent,
    LuxTabIndexDirective,
    LuxAriaDisabledDirective,
    LuxAriaLabelDirective,
    LuxTooltipDirective,
    NgClass,
    NgStyle,
    MatMenu,
    MatMenuItem,
    LuxTagIdDirective,
    MatMenuTrigger,
    LuxIconComponent,
    LuxProgressComponent,
    LuxDividerComponent,
    MatDivider,
    TranslocoPipe
  ],
  providers: [{ provide: LUX_TOOLTIP_HOST, useExisting: forwardRef(() => LuxMenuComponent) }]
})
export class LuxMenuComponent implements AfterViewInit, AfterContentInit, OnDestroy, OnInit, LuxTooltipHost {
  /**
   * Beschriftung des Default-Triggers für Screenreader (aria-label), wenn luxAriaMenuTriggerLabel nicht gesetzt ist.
   * Seit 22.0.0 (#404) ist der Default-Trigger ein runder Icon-Button, das Label ist nicht mehr sichtbar.
   * Trigger mit sichtbarem Text über <lux-menu-trigger> umsetzen.
   */
  readonly luxMenuLabel = input<string>('');
  readonly luxMenuIconName = input<string>('lux-interface-setting-menu-1');
  /**
   * @deprecated Seit 22.0.0 ohne Wirkung: Der Default-Trigger ist ein Icon-Button ohne sichtbares Label (#404).
   * Für einen Trigger mit Text und Icon rechts <lux-menu-trigger> mit lux-button und luxIconShowRight verwenden.
   */
  readonly luxMenuTriggerIconShowRight = input<boolean>(false);
  readonly luxMenuItemFixWidth = input<number>(0);
  readonly luxClassName = input<string>('');
  readonly luxTagId = input<string | undefined>(undefined);
  readonly luxToggleDisabled = input<boolean>(false);
  readonly luxAriaMenuTriggerLabel = input<string>('');
  readonly luxShowSections = input<boolean>(false);
  readonly luxMenuPanelLarge = input<boolean>(false);
  readonly luxDisplayExtended = input<boolean>(false);
  readonly luxDisplayMenuLeft = input<boolean>(true);
  readonly luxMaximumExtended = input<number>(5);

  luxMenuClosed = output<void>();
  luxMenuOpened = output<void>();

  readonly defaultTriggerComponentQuery = viewChild<LuxButtonComponent>('defaultTrigger');
  readonly menuTriggerElRefQuery = viewChild('menuTrigger');
  readonly menuExtendedContainerQuery = viewChild.required('menuExtendedContainer');
  readonly luxMenuItemComponentsQuery = contentChildren(LuxMenuItemComponent);
  readonly menuNotExtendedPanelQuery = contentChildren<
    LuxMenuItemComponent | LuxDividerComponent | LuxMenuPanelHeaderComponent | LuxMenuSectionTitleComponent
  >('menuSection');
  readonly luxMenuTriggerComponentQuery = contentChild(LuxMenuTriggerComponent);

  protected readonly elementRef = inject(ElementRef);

  hideToggle = signal(false);
  visibleMenuItems = signal<LuxMenuItemComponent[]>([]);
  extendedMenuEntries = signal<(LuxMenuItemComponent | LuxDividerComponent)[]>([]);
  panelMenuEntries = signal<(LuxMenuItemComponent | LuxDividerComponent)[]>([]);
  triggerButtonDivEl?: HTMLElement;
  customTriggerEl?: HTMLElement;

  get defaultTriggerElRef(): ElementRef | undefined {
    const el = this.elementRef.nativeElement.querySelector('.lux-menu-trigger-default');
    return el ? new ElementRef(el) : undefined;
  }

  get defaultTriggerComponent(): LuxButtonComponent | undefined {
    return this.defaultTriggerComponentQuery();
  }

  get menuTriggerElRef(): ElementRef | undefined {
    return this.menuTriggerElRefQuery() as ElementRef | undefined;
  }

  get menuExtendedContainer(): ElementRef {
    return this.menuExtendedContainerQuery() as ElementRef;
  }

  get luxMenuItemComponents(): LuxMenuItemComponent[] {
    return [...this.luxMenuItemComponentsQuery()];
  }

  get menuNotExtendedPanel(): (LuxMenuItemComponent | LuxDividerComponent | LuxMenuPanelHeaderComponent | LuxMenuSectionTitleComponent)[] {
    return [...this.menuNotExtendedPanelQuery()];
  }

  get luxMenuTriggerComponent(): LuxMenuTriggerComponent | undefined {
    return this.luxMenuTriggerComponentQuery();
  }

  get menuItems(): LuxMenuItemComponent[] {
    return this.menuItemsSignal();
  }

  set menuItems(menuItems: LuxMenuItemComponent[]) {
    this.menuItemSubscriptions.forEach((menuItemSubscription) => {
      menuItemSubscription.unsubscribe();
    });
    this.menuItemSubscriptions = [];

    const items = menuItems ? menuItems : [];
    items.sort((a, b) => (a.luxPrio() ? a.luxPrio() : 0) - (b.luxPrio() ? b.luxPrio() : 0));

    items.forEach((item) => {
      this.menuItemSubscriptions.push(
        item.luxHiddenChange.subscribe(() => {
          this.updateExtendedMenuItems();
        })
      );
      this.menuItemSubscriptions.push(
        item.luxAlwaysVisibleChange.subscribe(() => {
          this.updateExtendedMenuItems();
        })
      );
      this.menuItemSubscriptions.push(
        item.luxHideLabelIfExtendedChange.subscribe(() => {
          this.updateExtendedMenuItems();
        })
      );
    });

    this.menuItemsSignal.set(items);
  }

  get menuItemsNotExtended(): (LuxMenuItemComponent | LuxDividerComponent | LuxMenuPanelHeaderComponent | LuxMenuSectionTitleComponent)[] {
    return this.menuItemsNotExtendedSignal();
  }

  set menuItemsNotExtended(
    menuItems: (LuxMenuItemComponent | LuxDividerComponent | LuxMenuPanelHeaderComponent | LuxMenuSectionTitleComponent)[]
  ) {
    this.menuItemsNotExtendedSignal.set(menuItems ? menuItems : []);
  }

  private themeService = inject(LuxThemeService);

  // Diese Werte müssen angepasst werden, sollte das Styling dieser Component entsprechend geändert worden sein
  private readonly PADDING_PX: number;
  private readonly MARGIN_PX: number;
  private readonly ICON_PX: number; // 15px breite plus 8px gap zwischen icon - label
  private readonly FONT_SIZE: number;
  private readonly FONT_WEIGHT: number;
  private readonly FONT_FAMILY: string;
  private readonly BADGE_SIZE: number;
  private readonly EXTENDED_DIVIDER_WIDTH = 9;

  // Alle verfügbaren MenuItems als Array
  private readonly menuItemsSignal = signal<LuxMenuItemComponent[]>([]);
  private readonly menuItemsNotExtendedSignal = signal<
    (LuxMenuItemComponent | LuxDividerComponent | LuxMenuPanelHeaderComponent | LuxMenuSectionTitleComponent)[]
  >([]);

  // Das Canvas wird genutzt, um die Breite potenzieller MenuItem-Texte zu berechnen
  private readonly canvas: HTMLCanvasElement;

  private menuItemSubscriptions: OutputRefSubscription[] = [];
  private readonly onTriggerListener = () => this.onTrigger();
  private resizeObserver?: ResizeObserver;

  constructor() {
    this.canvas = document.createElement('canvas');

    // Ersetzt das frühere ngAfterViewChecked()-Polling (das bei JEDEM Change-Detection-Zyklus unconditional die
    // Item-Breiten per Canvas neu vermessen und die Extended-Berechnung inkl. Layout-Reads wiederholt hat).
    // effect() liest hier dieselben Signale wie zuvor calculateMenuItemWidths()/updateExtendedMenuItems() (Content-
    // Query der MenuItems, pro Item luxIconName/luxLabel/luxHideLabelIfExtended/luxButtonBadge/luxHidden/
    // luxAlwaysVisible, sowie luxShowSections/luxDisplayExtended/luxMaximumExtended/luxMenuItemFixWidth) und läuft
    // dadurch nur noch, wenn sich davon tatsächlich etwas ändert. Größenänderungen des Containers (die keine dieser
    // Signale betreffen) werden separat per ResizeObserver abgedeckt (siehe ngAfterViewInit).
    effect(() => {
      if (this.luxShowSections()) {
        this.addMenuElementsToArray();
      } else {
        this.menuItems = this.luxMenuItemComponents;
        this.calculateMenuItemWidths();
        this.updateExtendedMenuItems();
      }
    });

    // die folgenden Werte sind für die Berechnung der Breite der extended Menüitems
    // sie müssen entsprechend dem aktuellen Theme gesetzt werden.
    // Wird das Theme geändert müssen auch diese Werte angepasst werden.
    // aktuell wird für die Klasse ".lux-extended-menu" die Breite der Icons auf 15px gesetzt.
    // bei Änderungen es Icon-Sets muss dieser Wert eventuell angepasst werden

    switch (this.themeService.getTheme().name) {
      case 'green':
        this.PADDING_PX = 32;
        this.MARGIN_PX = 8;
        this.ICON_PX = 30; // 22px Breite plus 8px Gap zwischen Icon - Label
        this.FONT_SIZE = 16; // --lux-component-menu-button-item-font-size (Green 16 px seit #404)
        this.FONT_WEIGHT = 400;
        this.FONT_FAMILY = '"Blogger Sans", "Source Sans Pro","Helvetica","Arial","sans-serif"';
        this.BADGE_SIZE = 48; //max-width der Button-Badge
        break;

      case 'authentic':
        this.PADDING_PX = 16;
        this.MARGIN_PX = 8;
        this.ICON_PX = 30; // 22px Breite plus 8px Gap zwischen Icon - Label
        this.FONT_SIZE = 14; // --lux-component-menu-button-item-font-size
        this.FONT_WEIGHT = 400;
        this.FONT_FAMILY = '"Source Sans Pro","Helvetica","Arial","sans-serif"';
        this.BADGE_SIZE = 38;
        break;

      default: // 28px Breite plus 8px Gap zwischen Icon - Button-Label
        this.PADDING_PX = 16;
        this.MARGIN_PX = 8;
        this.ICON_PX = 30;
        this.FONT_SIZE = 14;
        this.FONT_WEIGHT = 400;
        this.FONT_FAMILY = '"Source Sans Pro","Helvetica","Arial","sans-serif"';
        this.BADGE_SIZE = 38;
    }
  }

  ngOnInit() {
    if (this.luxShowSections() && this.luxDisplayExtended()) {
      console.warn(
        'Das Menu mit den Abschnitten (LuxShowSections) kann nur angezeigt werden, wenn keine Buttons außerhalb des Menu angezeigt werden können.'
      );
    }
  }

  ngAfterContentInit() {
    if (this.luxShowSections()) {
      this.addMenuElementsToArray();
    } else {
      this.menuItems = this.luxMenuItemComponents;
      this.calculateMenuItemWidths();
      this.updateExtendedMenuItems();
    }
  }

  ngAfterViewInit(): void {
    this.triggerButtonDivEl = this.elementRef.nativeElement.querySelector('div.lux-menu-trigger');
    this.customTriggerEl = this.elementRef.nativeElement.querySelector('lux-menu-trigger');
    this.customTriggerEl?.addEventListener('click', this.onTriggerListener);

    // Deckt Größenänderungen ab, die keine der oben per effect() beobachteten Signale betreffen (z.B. Resize des
    // umgebenden Layouts ohne Fenster-Resize, etwa durch Ein-/Ausklappen einer Sidebar). Fensterweite Änderungen
    // fängt weiterhin der bestehende (window:resize)-Listener ab.
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateExtendedMenuItems());
      this.resizeObserver.observe(this.menuExtendedContainer.nativeElement);
      if (this.menuTriggerElRef) {
        this.resizeObserver.observe(this.menuTriggerElRef.nativeElement);
      }
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();

    if (this.customTriggerEl && this.triggerButtonDivEl) {
      this.customTriggerEl?.removeEventListener('click', this.onTriggerListener);
    }

    this.menuItemSubscriptions.forEach((menuItemSubscription) => {
      menuItemSubscription.unsubscribe();
    });
  }

  windowResize() {
    this.updateExtendedMenuItems();
  }

  onTrigger() {
    if (this.customTriggerEl && this.triggerButtonDivEl) {
      this.triggerButtonDivEl.click();
    }
  }

  addMenuElementsToArray() {
    this.menuItemsNotExtended = this.menuNotExtendedPanel.map((ref) => (ref instanceof ElementRef ? ref.nativeElement : ref));
  }

  /**
   * Wird beim Klick auf ein MenuItem aufgerufen.
   * @param menuItem
   * @param event
   */
  menuItemClicked(menuItem: LuxMenuItemComponent, event: Event) {
    // aria-disabled Items führen die Aktion nicht aus, bleiben aber sichtbar und
    // fokussierbar. Analog zum LuxButton wird stattdessen luxClickNotAllowed emittiert.
    if ((menuItem.luxDisabledAria() || menuItem.luxLoading()) && !menuItem.luxDisabled()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      menuItem.clickNotAllowed(event);
      return;
    }
    menuItem.clicked(event);
  }

  /**
   * Wird nach dem Schließen des Menus aufgerufen und emitted die Output-Property.
   * Setzt den Fokus auf den Custom-Trigger oder – falls kein Custom-Trigger vorhanden – auf den Default-Trigger.
   */
  onMenuClosed() {
    this.luxMenuClosed.emit();
    if (this.luxMenuTriggerComponent) {
      const triggerEl = (this.elementRef.nativeElement as HTMLElement).querySelector('lux-menu-trigger');
      const focusableEl = triggerEl?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      focusableEl?.focus();
    } else if (this.defaultTriggerElRef) {
      (this.defaultTriggerElRef.nativeElement.children.item(0) as HTMLElement | null)?.focus();
    }
  }

  /**
   * Wird nach dem Öffnen des Menus aufgerufen und emitted die Output-Property.
   */
  onMenuOpened() {
    this.luxMenuOpened.emit();
  }

  /**
   * Der Menü-Trigger in der Filterkomponente wird im Accordion-Panel eingesetzt.
   * Damit sich das Panel bei der Verwendung des Menüs nicht öffnet und schließt,
   * darf das Event nicht weiter gereicht werden.
   * @param event
   */
  menuTriggerStopPropagation(event: Event) {
    LuxUtil.stopEventPropagation(event);
  }

  /**
   * Berechnet anhand der verfügbaren Breite des Containers (CSS-Class: lux-menu-extended) und der maximalen Anzahl an
   * extended MenuItems die Anzahl an möglichen MenuItems, die außerhalb des eigentlichen Menus dargestellt werden können.
   */
  updateExtendedMenuItems() {
    if (!this.luxDisplayExtended()) {
      this.hideToggle.set(false);
      this.menuItems.forEach((menuItem: LuxMenuItemComponent) => {
        menuItem.extended.set(false);
      });
      this.updateMenuEntries();
      return;
    }

    const menuTriggerOffsetWidth = this.menuTriggerElRef?.nativeElement.offsetWidth;
    const menuTriggerWidth = Math.max(menuTriggerOffsetWidth ? menuTriggerOffsetWidth : 0, 50);

    let availableWidth: number = this.menuExtendedContainer.nativeElement.offsetWidth;
    const fittingItems = new Set<LuxMenuItemComponent>();

    availableWidth -= menuTriggerWidth;

    // mit condition sind hier die Zustände luxVisible = true || false gemeint
    const visibleMenuItems: LuxMenuItemComponent[] = []; // die sichtbaren Menüitems werden neu einsortiert
    for (const condition of [true, false]) {
      for (const menuItem of this.menuItems) {
        if (menuItem.luxAlwaysVisible() === condition && !menuItem.luxHidden()) {
          visibleMenuItems.push(menuItem);
        }
      }
    }
    for (const menuItem of visibleMenuItems) {
      // Wenn es das letzte sichtbare Menüitem ist, wird geprüft, ob es anstelle des
      // Menüitemtriggers dargestellt werden kann.
      if (menuItem === visibleMenuItems[visibleMenuItems.length - 1] && availableWidth + menuTriggerWidth >= menuItem.width()) {
        availableWidth += menuTriggerWidth;
      }

      availableWidth -= menuItem.width();

      if (availableWidth >= 0 && fittingItems.size < this.luxMaximumExtended()) {
        fittingItems.add(menuItem);
      }
    }

    // Jetzt müssen die sichtbaren Items noch nach der Priorität sortiert werden.
    //
    // Erklärung:
    // Das Array "visibleMenuItems" wurde initial wie folgt aufgebaut:
    // - zuerst alle Items mit "luxAlwaysVisible=true" und
    // - danach alle Items mit "luxAlwaysVisible=false".
    // Dies wurde gemacht, damit der zur Verfügung stehende Raum an die Items
    // verteilt wird, die nach Möglichkeit immer angezeigt werden sollten.
    // Bis zu diesem Zeitpunkt wurde bewusst auf die Berücksichtigung der
    // Priorität verzichtet. Nachdem aber jetzt festgelegt wurde, welche Items
    // überhaupt dargestellt werden, kann nach der Priorität sortiert werden.
    visibleMenuItems.sort((a, b) => (a.luxPrio() ? a.luxPrio() : 0) - (b.luxPrio() ? b.luxPrio() : 0));

    this.visibleMenuItems.set(visibleMenuItems);

    // Divider benötigen zusätzlich Platz. Reicht er nicht, wandern weitere Items in das Panel (zuerst die ohne
    // luxAlwaysVisible). Die Berechnung arbeitet lokal, da diese Methode im effect() läuft und ein Schreiben von
    // extended nach dem Lesen den effect() endlos neu auslösen würde.
    let extendedItems = visibleMenuItems.filter((item) => fittingItems.has(item));
    const orderedEntries = this.getOrderedMenuEntries();
    if (orderedEntries.some((entry) => entry instanceof LuxDividerComponent)) {
      extendedItems.sort((first, second) => Number(second.luxAlwaysVisible()) - Number(first.luxAlwaysVisible()));
      const fits = () =>
        extendedItems.reduce((width, item) => width + item.width(), 0) +
          this.getVisibleMenuEntries(orderedEntries, (item) => extendedItems.includes(item)).filter(
            (entry) => entry instanceof LuxDividerComponent
          ).length *
            this.EXTENDED_DIVIDER_WIDTH <=
        this.menuExtendedContainer.nativeElement.offsetWidth - (extendedItems.length === visibleMenuItems.length ? 0 : menuTriggerWidth);

      while (extendedItems.length && !fits()) {
        extendedItems = extendedItems.slice(0, -1);
      }
    }

    visibleMenuItems.forEach((item) => item.extended.set(extendedItems.includes(item)));
    this.updateMenuEntries();

    // wenn die Anzahl der extended dargestellten Items der Gesamtzahl entspricht blenden wir den Toggle aus
    this.hideToggle.set(extendedItems.length === visibleMenuItems.length);
  }

  hasVisibleMenuItems(): boolean {
    let hasVisibleMenuItems = false;

    if (!this.luxShowSections()) {
      for (const element of this.menuItems) {
        if (!element.luxHidden() && !element.extended()) {
          hasVisibleMenuItems = true;
          break;
        }
      }
    } else {
      for (const element of this.menuItemsNotExtended) {
        if (this.isItemMenuItem(element) && !element.luxHidden() && !element.extended()) {
          hasVisibleMenuItems = true;
          break;
        }
      }
    }

    return hasVisibleMenuItems;
  }

  isItemDivider(menuItem: any): menuItem is LuxDividerComponent {
    return menuItem instanceof LuxDividerComponent;
  }

  isItemMenuItem(menuItem: any): menuItem is LuxMenuItemComponent {
    return menuItem instanceof LuxMenuItemComponent;
  }

  isPanelHeader(menuItem: any): menuItem is LuxMenuPanelHeaderComponent {
    return menuItem instanceof LuxMenuPanelHeaderComponent;
  }

  isSectionTitle(menuItem: any): menuItem is LuxMenuSectionTitleComponent {
    return menuItem instanceof LuxMenuSectionTitleComponent;
  }

  registerTooltip(tooltip: LuxTooltipDirective) {
    const trigger = this.defaultTriggerComponent;
    if (trigger) {
      trigger.tooltipDirective = tooltip;
    }
  }

  private updateMenuEntries() {
    const orderedEntries = this.getOrderedMenuEntries();
    const hasDivider = orderedEntries.some((entry) => entry instanceof LuxDividerComponent);

    this.panelMenuEntries.set(
      hasDivider
        ? this.getVisibleMenuEntries(orderedEntries, (item) => !item.extended())
        : this.menuItems.filter((item) => !item.extended() && !item.luxHidden())
    );
    this.extendedMenuEntries.set(
      hasDivider ? this.getVisibleMenuEntries(orderedEntries, (item) => item.extended()) : this.visibleMenuItems()
    );
  }

  private getOrderedMenuEntries(): (LuxMenuItemComponent | LuxDividerComponent)[] {
    return this.menuNotExtendedPanel.filter(
      (item): item is LuxMenuItemComponent | LuxDividerComponent =>
        item instanceof LuxMenuItemComponent || item instanceof LuxDividerComponent
    );
  }

  /**
   * Liefert die sichtbaren Items eines Bereichs (extended bzw. Panel) in Template-Reihenfolge. Divider werden nur
   * übernommen, wenn sie zwischen zwei sichtbaren Items stehen.
   */
  private getVisibleMenuEntries(
    orderedEntries: (LuxMenuItemComponent | LuxDividerComponent)[],
    isInArea: (item: LuxMenuItemComponent) => boolean
  ): (LuxMenuItemComponent | LuxDividerComponent)[] {
    const isVisible = (entry: LuxMenuItemComponent | LuxDividerComponent) =>
      entry instanceof LuxMenuItemComponent && !entry.luxHidden() && isInArea(entry);

    const result: (LuxMenuItemComponent | LuxDividerComponent)[] = [];
    for (const [index, entry] of orderedEntries.entries()) {
      if (entry instanceof LuxMenuItemComponent) {
        if (isVisible(entry)) {
          result.push(entry);
        }
      } else if (result[result.length - 1] instanceof LuxMenuItemComponent && orderedEntries.slice(index + 1).some(isVisible)) {
        result.push(entry);
      }
    }
    return result;
  }

  /**
   * Berechnet die Breite für jedes Menuitem und speichert diese abhängig davon, ob das Item immer sichtbar sein soll oder nicht
   * in 2 verschiedenen Maps.
   */
  private calculateMenuItemWidths() {
    this.menuItems.forEach((menuItem: LuxMenuItemComponent) => {
      menuItem.extended.set(false);
      menuItem.width.set(this.luxMenuItemFixWidth() > 0 ? this.luxMenuItemFixWidth() : this.getMenuItemWidth(menuItem));
    });
  }

  /**
   * Gibt die berechnete Breite des MenuItems zurück.
   * Diese setzt sich aus dem Padding (links und rechts, je 16px), dem Icon (wenn vorhanden, 15px) und der berechneten
   * Textbreite zusammen + 25px Sicherheitspuffer.
   * @param menuItem
   */
  private getMenuItemWidth(menuItem: LuxMenuItemComponent): number {
    if (!menuItem) {
      return 0;
    }

    return (
      this.PADDING_PX +
      (menuItem.luxIconName() ? this.ICON_PX : 0) +
      (!menuItem.luxHideLabelIfExtended() ? this.getTextWidth(menuItem.luxLabel()) : 0) +
      this.MARGIN_PX +
      (menuItem.luxButtonBadge() ? this.BADGE_SIZE : 0) +
      25
    );
  }

  /**
   * Berechnet mithilfe eines Canvas-Objekts die Breite eines einzelnen Textes
   * @param text
   */
  private getTextWidth(text: string | null | undefined): number {
    if (!text) {
      return 0;
    }

    const letterSpacing = 1; // px
    // Letter-Spacing multipliziert mit der Anzahl der Zeichen
    const letterSpacingWidth = letterSpacing * text.length;
    const context = this.canvas.getContext('2d');
    if (!context) {
      // Ohne Canvas-Kontext (z.B. jsdom in Unit-Tests der Anwendungen) die Breite schätzen:
      // ca. 0,6 × Schriftgröße pro Zeichen.
      return text.length * this.FONT_SIZE * 0.6 + letterSpacingWidth;
    }
    context.font = `${this.FONT_WEIGHT} ${this.FONT_SIZE}px ${this.FONT_FAMILY}`;
    return context.measureText(text).width + letterSpacingWidth;
  }
}
