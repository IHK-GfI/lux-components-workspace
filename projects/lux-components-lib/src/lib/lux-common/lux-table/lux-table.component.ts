import { LiveAnnouncer } from '@angular/cdk/a11y';
import { NgClass, NgStyle, NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  contentChildren,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  Input,
  model,
  OnDestroy,
  OnInit,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { MatSort, MatSortHeader, Sort } from '@angular/material/sort';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatFooterCell,
  MatFooterCellDef,
  MatFooterRow,
  MatFooterRowDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable
} from '@angular/material/table';
import { LuxPageEvent, LuxPaginatorComponent } from '@ihk-gfi/lux-components/lux-paginator';
import { LuxSkeletonComponent } from '@ihk-gfi/lux-components/lux-skeleton';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { of, Subject, Subscription } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, tap } from 'rxjs/operators';
import { LuxAriaLabelDirective } from '../../lux-directives/lux-aria/lux-aria-label.directive';
import { LuxTabIndexDirective } from '../../lux-directives/lux-tabindex/lux-tab-index.directive';
import { LuxTooltipDirective } from '../../lux-directives/lux-tooltip/lux-tooltip.directive';
import { LuxCheckboxComponent } from '../../lux-form/lux-checkbox/lux-checkbox.component';
import { LuxInputPrefixComponent } from '../../lux-form/lux-input/lux-input-subcomponents/lux-input-prefix.component';
import { LuxInputSuffixComponent } from '../../lux-form/lux-input/lux-input-subcomponents/lux-input-suffix.component';
import { LuxInputComponent } from '../../lux-form/lux-input/lux-input.component';
import { LuxSelectComponent } from '../../lux-form/lux-select/lux-select.component';
import { LuxIconComponent } from '../../lux-icon/lux-icon/lux-icon.component';
import { LuxConsoleService } from '../../lux-util/lux-console.service';
import { LuxMediaQueryObserverService } from '../../lux-util/lux-media-query-observer.service';
import { luxOutputObserved } from '../../lux-util/lux-output-observed';
import { LuxUtil } from '../../lux-util/lux-util';
import { LuxProgressComponent } from '../lux-progress/lux-progress.component';
import { ILuxTableColumnVisibilityStore, LuxTableLocalColumnVisibilityStore } from './lux-table-column-visibility-store';
import { ICustomCSSConfig } from './lux-table-custom-css-config.interface';
import { LuxTableDataSource } from './lux-table-data-source';
import { ILuxTableHttpDaoStructure } from './lux-table-http/lux-table-http-dao-structure.interface';
import { ILuxTableHttpDao } from './lux-table-http/lux-table-http-dao.interface';
import { LuxTableColumnComponent } from './lux-table-subcomponents/lux-table-column.component';

export interface LuxTableDoubleClickEventType<T> {
  event: MouseEvent;
  rowItem: T;
}

@Component({
  selector: 'lux-table',
  templateUrl: './lux-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LuxProgressComponent,
    LuxSkeletonComponent,
    NgClass,
    LuxInputComponent,
    LuxInputPrefixComponent,
    LuxInputSuffixComponent,
    LuxSelectComponent,
    NgStyle,
    MatTable,
    MatSort,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatSortHeader,
    MatCellDef,
    MatCell,
    LuxCheckboxComponent,
    LuxTabIndexDirective,
    LuxAriaLabelDirective,
    MatFooterCellDef,
    MatFooterCell,
    NgTemplateOutlet,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    MatFooterRowDef,
    MatFooterRow,
    LuxPaginatorComponent,
    LuxTooltipDirective,
    LuxIconComponent,
    TranslocoPipe
  ]
})
export class LuxTableComponent<T = any> implements OnInit, AfterViewInit, OnDestroy {
  static AUTO_PAGINATION_START = 100; // 100 Elemente bis automatisch die Pagination aktiviert wird

  readonly luxShowColumnSelector = input<boolean>(false);
  readonly luxShowProgress = input<boolean>(true);
  readonly luxColumnStorageKey = input<string | undefined>(undefined);
  readonly luxColumnVisibilityStore = input<ILuxTableColumnVisibilityStore>(inject(LuxTableLocalColumnVisibilityStore));
  readonly luxColWidthsPercent = input<number[]>([]);
  readonly luxFilterText = input('Filter');
  readonly luxNoDataText = input('Keine Daten gefunden.');
  readonly luxPageSize = input(10);
  readonly luxPageSizeOptions = input([5, 10, 25, 50]);
  readonly luxMinWidthPx = input(-1);
  readonly luxAutoPaginate = input(true);
  readonly luxHideBorders = input(false);
  readonly luxMultiSelectOnlyCheckboxClick = input(false);
  readonly luxMultiSelectDisabledProperty = input<string | undefined>(undefined);
  readonly luxPagerDisabled = input(false);
  readonly luxPagerTooltip = input('');
  readonly luxPagerFirstLastButton = input(true);
  readonly luxAlignElementsTop = input(false);

  readonly luxHttpDAO = input<ILuxTableHttpDao | undefined>(undefined);

  readonly luxClasses = input<ICustomCSSConfig[], ICustomCSSConfig | ICustomCSSConfig[]>([], {
    transform: (classes) => (classes && !Array.isArray(classes) ? [classes] : (classes ?? []))
  });

  // Wird zusätzlich intern gesetzt (Auto-Pagination bei großen Datenmengen), daher als model() statt input().
  readonly luxShowPagination = model(false);

  readonly luxShowFilter = input(false);

  readonly luxMultiSelect = input(false);

  // luxSelected bleibt als Getter (siehe unten) der intern abgeglichene Selektions-Set-Wert;
  // das Input-Signal muss daher unter einem anderen Property-Namen deklariert und auf den
  // externen Binding-Namen "luxSelected" aliasiert werden.
  // eslint-disable-next-line @angular-eslint/no-input-rename
  readonly luxSelectedInput = input<Set<T>>(new Set<T>(), { alias: 'luxSelected' });

  readonly luxPickValue = input<(o: any) => any, (o: any) => any>((o: any) => o, {
    transform: (pickFn: (o: any) => any) => {
      LuxUtil.assertNonNull('luxPickValue', pickFn);
      return pickFn;
    }
  });

  readonly luxCompareWith = input<(o1: any, o2: any) => boolean, (o1: any, o2: any) => boolean>((o1: any, o2: any) => o1 === o2, {
    transform: (compareFn: (o1: any, o2: any) => boolean) => {
      LuxUtil.assertNonNull('luxCompareWith', compareFn);
      return compareFn;
    }
  });

  readonly luxSelectedChange = output<Set<T>>();
  readonly luxSelectedAsArrayChange = output<T[]>();
  readonly luxSingleClicked = output<{ event: Event; rowItem: T; rowIndex: number }>();
  readonly luxDoubleClicked = output<{ event: MouseEvent; rowItem: T }>();
  readonly luxHiddenColumnsChange = output<string[]>();
  readonly luxLoadingChange = output<boolean>();

  private paginatorQuery = viewChild(LuxPaginatorComponent);
  private sortQuery = viewChild(MatSort);
  private paginatorElementQuery = viewChild('paginator', { read: ElementRef });
  private filterElementQuery = viewChild('filter', { read: ElementRef });
  private filterComponentQuery = viewChild<LuxInputComponent>('filter');
  private tableContainerElementQuery = viewChild('tableContainer', { read: ElementRef });
  private tableColumnsQuery = contentChildren(LuxTableColumnComponent);

  filtered$: Subject<string> = new Subject<string>();
  currentCustomClasses: { entry: any; classes: string }[] = [];
  hasHighlightedRows = false;
  // Muss vor isLoading deklariert werden, da Feld-Initialisierer in Deklarationsreihenfolge laufen.
  private readonly _isLoading = signal(false);
  /**
   * Gibt an, ob die Tabelle gerade Daten lädt bzw. filtert (inkl. Filter-Debounce).
   * Während dieser Zeit ist die Tabelle gesperrt. Kann genutzt werden, um bei
   * luxShowProgress = false einen eigenen Ladebalken anzuzeigen. Für einen globalen
   * Ladebalken außerhalb der Seite (z. B. im Header) eignet sich luxLoadingChange.
   */
  readonly isLoading = this._isLoading.asReadonly();
  allSelected = false;
  mediaQuery: string;
  movedTableColumns: LuxTableColumnComponent[] = [];
  hasMovedColumnsMap = new Map<string, boolean>();
  tableMinWidth?: string;
  tableHeightCSSCalc?: string;
  init = true;
  lastSelectedEventData = JSON.stringify([]);
  allColumnsForVisibility: { label: string; value: string }[] = [];
  hiddenColumns: string[] = [];
  columnVisibilityPickValueFN = (option: { label: string; value: string }) => option.value;

  /**
   * @deprecated Bitte das Signal isLoading verwenden.
   */
  get isLoadingResults(): boolean {
    return this._isLoading();
  }

  set isLoadingResults(isLoading: boolean) {
    this.setLoading(isLoading);
  }

  get paginator(): LuxPaginatorComponent | undefined {
    return this.paginatorQuery();
  }

  get sort(): MatSort | undefined {
    return this.sortQuery();
  }

  get paginatorElement(): ElementRef | undefined {
    return this.paginatorElementQuery();
  }

  get filterElement(): ElementRef | undefined {
    return this.filterElementQuery();
  }

  get filterComponent(): LuxInputComponent | undefined {
    return this.filterComponentQuery();
  }

  get tableContainerElement(): ElementRef | undefined {
    return this.tableContainerElementQuery();
  }

  get tableColumns(): LuxTableColumnComponent[] {
    return [...this.tableColumnsQuery()];
  }

  get dataColumnDefs(): string[] {
    return this._dataColumnDefs;
  }

  get dataSource(): LuxTableDataSource<any> {
    return this._dataSource;
  }

  get luxData(): any[] {
    return this.dataSource.data;
  }

  // Bleibt bewusst ein Decorator-Input: der Setter muss synchron (im selben CD-Zyklus wie
  // die Bindung) laufen, damit die noData-Zeile bei Signal-basierten Daten (z.B. rxResource)
  // korrekt ausgeblendet wird (Issue #217). Ein effect() auf ein input()-Signal würde
  // asynchron laufen und dieses Timing nicht mehr garantieren.
  @Input()
  set luxData(data: any[]) {
    data = data ? data : [];
    this.dataReceived.set(true);
    this.dataSource.data = data;
    if (this.dataSource) {
      // Sofort setzen, damit die noData-Zeile bereits im ersten CD-Zyklus korrekt
      // ausgeblendet wird, wenn Daten über Signals (z.B. rxResource) geladen werden (Issue #217).
      // updateDataSourceAttributes() setzt totalElements nach dem setTimeout ebenfalls
      // (dort wird auch Pagination/Sort berücksichtigt).
      if (!this.luxHttpDAO()) {
        this.dataSource.totalElements = data.length;
      }
      setTimeout(() => {
        this.updateDataSourceAttributes(data);
        this.handleSort();
        this.insertCustomCSSClasses();
        this.updateColumnsByMediaQuery();
        this.calculateProportions();
        this.updateSelection();
        // markForCheck() stellt sicher, dass Konsumenten mit OnPush nach dem Timeout
        // einen weiteren CD-Zyklus erhalten (zoneless-kompatibel).
        this.cdr.markForCheck();
      });
    }
  }

  get luxSelected(): Set<T> {
    return this._luxSelected;
  }

  private queryObserver = inject(LuxMediaQueryObserverService);
  private luxConsole = inject(LuxConsoleService);
  private liveAnnouncer = inject(LiveAnnouncer);
  private tService = inject(TranslocoService);
  private cdr = inject(ChangeDetectorRef);
  private injector = inject(Injector);

  private _dataColumnDefs: string[] = [];
  private _dataSource: LuxTableDataSource<any> = new LuxTableDataSource<any>([]);
  private _luxSelected = new Set<T>();

  private resizeObserver?: ResizeObserver;
  private httpRequestConf: { page?: number; pageSize?: number; filter?: string; sort?: string; order?: string } = {};

  private mediaQuerySubscription: Subscription;
  private httpDaoSubscription?: Subscription;
  private filterChangedSubscription?: Subscription;
  private columnSubscriptions: Subscription[] = [];
  private lastEmittedLoading = false;
  private loadingChangeScheduled = false;
  private readonly filterPending = signal(false);
  private readonly dataReceived = signal(false);
  // Das Skeleton ersetzt die Tabelle nur, solange noch keine Daten vorliegen (erstes Laden bzw. neues DAO) und nicht während des Filter-Debounce.
  // Beim Blättern, Sortieren und Filtern bleibt die Tabelle sichtbar, damit der Tastaturfokus (Paginator, Sort-Header) nicht verloren geht.
  protected readonly showSkeleton = computed(() => this._isLoading() && !this.filterPending() && !this.dataReceived());
  private tableColumnsChangedSubscription?: Subscription;
  private sortChangedSubscription?: Subscription;
  private selectedSubscription?: Subscription;

  /**
   * Eigene Implementierung der Filterung für diese Tabelle.
   * Iteriert über die Values des einzelnen Objektes und prüft dann, ob der Filter-Wert irgendwo vorkommt.
   * @param data
   * @param filter
   */
  private customFilterPredicate = (data: any, filter = '') => {
    for (const property in data) {
      if (Object.hasOwn(data, property)) {
        const dataEntry = data[property];
        if (LuxUtil.isDate(dataEntry)) {
          if (dataEntry.toLocaleString().toLowerCase().indexOf(filter) > -1) {
            return true;
          }
        } else {
          if ((dataEntry + '').toLowerCase().indexOf(filter) > -1) {
            return true;
          }
        }
      }
    }
    return false;
  };

  // Steuern sowohl die Cursor-Pointer-Darstellung der Row (siehe Template) als auch,
  // im Fall von luxDoubleClickedObserved, das Deaktivieren der Klick-Selektion in
  // changeSelectedEntry(), wenn extern auf Doppelklick reagiert wird.
  protected readonly luxDoubleClickedObserved = luxOutputObserved(this.luxDoubleClicked);
  protected readonly luxSingleClickedObserved = luxOutputObserved(this.luxSingleClicked);
  private readonly luxSelectedChangeOutputObserved = luxOutputObserved(this.luxSelectedChange);
  private readonly luxSelectedAsArrayChangeObserved = luxOutputObserved(this.luxSelectedAsArrayChange);
  protected readonly luxSelectedChangeObserved = computed(
    () => this.luxSelectedChangeOutputObserved() || this.luxSelectedAsArrayChangeObserved()
  );

  constructor() {
    // Datasource um eigene Filter-Funktionalität ergänzen
    this.dataSource.filterPredicate = this.customFilterPredicate;

    this.mediaQuery = this.queryObserver.activeMediaQuery;

    this.mediaQuerySubscription = this.queryObserver.getMediaQueryChangedAsObservable().subscribe((query: string) => {
      if (this.mediaQuery !== query) {
        this.mediaQuery = query;
        this.updateColumnsByMediaQuery();
      }
    });

    effect(() => {
      // Die folgende Zeile ist wichtig, damit der Effekt nur ausgelöst wird,
      // wenn sich luxShowColumnSelector ändert, andernfalls würde die Methode
      // bei jeder Änderung innerhalb der Komponente reagieren.
      const value = this.luxShowColumnSelector();

      // untracked(), da updateColumnsByMediaQuery() auch die Signal-Inputs der einzelnen
      // Columns (z.B. luxColumnDef, luxResponsiveAt) liest. Ohne untracked() würde dieser
      // Effekt zusätzlich bei jeder Änderung eines Column-Inputs erneut auslösen (siehe
      // Column-eigene change$-Subscription in updateColumnSubscriptions()).
      untracked(() => this.updateColumnsByMediaQuery());
    });

    effect(() => {
      const luxHttpDAO = this.luxHttpDAO();
      // untracked(), da loadHttpDAOData() u.a. den Ladezustand (Signal _isLoading) liest und setzt.
      // Ohne untracked() würde jeder Wechsel des Ladezustands die Daten erneut laden.
      untracked(() => {
        // Ein neues DAO liefert neue Daten: Beim Laden wieder das Skeleton anzeigen.
        // Ohne DAO (statische Daten über luxData) bleibt der Stand erhalten, sonst würde z. B.
        // isLoadingResults = true bereits angezeigte Zeilen durch das Skeleton ersetzen.
        if (luxHttpDAO) {
          this.dataReceived.set(false);
        }
        if (!this.init) {
          this.resetPaginatorToFirstPage();
          this.httpRequestConf.page = 0;
          this.clearSelected();
          this.emitSelectedEvent();
          this.loadHttpDAOData();
        }
      });
    });

    effect(() => {
      // Den Ladezustand über den LiveAnnouncer ansagen: Dessen Live-Region liegt außerhalb des
      // aria-busy-Containers und existiert bereits vor der Ansage, Screenreader lesen sie daher zuverlässig vor.
      if (this.showSkeleton()) {
        untracked(() => this.liveAnnouncer.announce(this.tService.translate('luxc.loading.busy'), 'polite'));
      }
    });

    effect(() => {
      this.luxClasses();
      this.insertCustomCSSClasses();
    });

    effect(() => {
      this.luxShowPagination();
      setTimeout(() => {
        this.handlePagination();
      });
    });

    effect(() => {
      this.luxShowFilter();
      // untracked(), da handleFilter() den Ladezustand (Signal _isLoading) liest und setzt.
      // Ohne untracked() würde jeder Wechsel des Ladezustands die Filter-Subscription neu aufbauen.
      untracked(() => this.handleFilter());
    });

    effect(() => {
      if (this.luxMultiSelect()) {
        this.clearSelected();
      }
      // updateColumnsByMediaQuery() baut _dataColumnDefs komplett neu auf (inkl. multiSelect-Spalte) und
      // läuft selbst asynchron als effect() (luxShowColumnSelector). Ein direktes unshift/filter hier würde
      // mit diesem Rebuild racen und zu doppelten Spalten-IDs führen (siehe MatSort-Fehler bei doppelter ID).
      // untracked(), s. Kommentar beim luxShowColumnSelector-Effekt weiter oben.
      untracked(() => this.updateColumnsByMediaQuery());

      setTimeout(() => {
        this.calculateProportions();
      });
    });

    effect(() => {
      const selected = this.luxSelectedInput();
      if (!selected && !this.luxSelected) {
        // Nothing to do
      } else if (selected && !this.luxSelected) {
        this.luxSelectedIntern(selected);
      } else if (!selected && this.luxSelected) {
        this.luxSelectedIntern(selected);
      } else if (selected && this.luxSelected) {
        if (this.luxSelected.size !== selected.size || !Array.from(selected).every((value) => this.luxSelected.has(value))) {
          this.luxSelectedIntern(selected);
        }
      }
    });

    effect(() => {
      // Ohne Progressbar entfällt deren Platz, daher muss die Tabellenhöhe neu berechnet werden.
      this.luxShowProgress();
      this.calculateProportions();
    });
  }

  ngOnInit() {
    this.loadHiddenColumnsFromStorage();
    setTimeout(() => {
      if (this.luxHttpDAO()) {
        this.loadHttpDAOData();
      } else {
        this.updateDataSourceAttributes(this.luxData);
        this.handleSort();
        this.insertCustomCSSClasses();
      }
      this.init = false;
    });
  }

  ngAfterViewInit() {
    if (this.tableColumns.length > 0) {
      // Für den Fall das Spalten wegfallen/dazu kommen
      this.tableColumnsChangedSubscription = toObservable(this.tableColumnsQuery, { injector: this.injector }).subscribe(() => {
        this.updateColumnsByMediaQuery();
        this.updateColumnSubscriptions();
        this.updateColumnVisibilityOptions();
      });

      // Nach dem Init sollten einmal die Spalten aktualisiert werden
      setTimeout(() => {
        this.updateColumnsByMediaQuery();
      });
    }

    if (this.luxShowPagination()) {
      this.handlePagination();
    }

    // ResizeObserver statt Polling in ngDoCheck (das bei jedem CD-Zyklus offsetWidth/offsetHeight gelesen und damit
    // potenziell einen synchronen Reflow erzwungen hat): berechnet die Proportionen nur noch bei tatsächlicher
    // Größenänderung des Table-Containers neu (analog zum ResizeObserver-Einsatz in LuxTooltipTruncationWatcher).
    const tableContainerElement = this.tableContainerElementQuery();
    if (tableContainerElement && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.calculateProportions());
      this.resizeObserver.observe(tableContainerElement.nativeElement);
    }
  }

  ngOnDestroy() {
    this.resizeObserver?.disconnect();

    // Einen laufenden Ladezustand beenden, damit z. B. ein globaler Ladebalken nicht hängen bleibt.
    // Hier synchron emittieren, da die Listener nach dem Zerstören nicht mehr erreichbar sind. Wird die Tabelle während
    // der Change Detection entfernt (z. B. per @if), sollte der Handler daher ein Signal oder einen Service nutzen.
    this._isLoading.set(false);
    this.emitLoadingChange();

    // Subscriptions auflösen
    this.columnSubscriptions.forEach((subscription: Subscription) => {
      subscription.unsubscribe();
    });
    if (this.httpDaoSubscription) {
      this.httpDaoSubscription.unsubscribe();
    }
    if (this.filterChangedSubscription) {
      this.filterChangedSubscription.unsubscribe();
    }
    if (this.tableColumnsChangedSubscription) {
      this.tableColumnsChangedSubscription.unsubscribe();
    }
    if (this.sortChangedSubscription) {
      this.sortChangedSubscription.unsubscribe();
    }
    if (this.selectedSubscription) {
      this.selectedSubscription.unsubscribe();
    }
  }

  /**
   * Zieht sich die aktuellen CSS-Klassen aus den zugewiesenen
   * CSS-Klassen.
   * @param row
   * @returns string
   */
  getCustomClassesForIndex(row: any): string {
    const customClasses = this.currentCustomClasses.find((value) => value.entry === row);
    return customClasses ? customClasses.classes : '';
  }

  /**
   * TrackBy-Funktion um die Tabelle etwas schneller zu machen.
   * @param index
   * @param item
   */
  trackFn(index: number, item: any) {
    return index;
  }

  onSingleClick(event: Event, rowItem: T, rowIndex: number) {
    if (!this.luxMultiSelect()) {
      this.luxSingleClicked.emit({ event, rowItem, rowIndex });
    }

    this.changeSelectedEntry(rowItem);
  }

  onDoubleClick(event: MouseEvent, rowItem: T) {
    if (!this.luxMultiSelect()) {
      this.luxDoubleClicked.emit({ event, rowItem });
    }
  }

  onPaginatorPageChange(pageEvent: LuxPageEvent): void {
    if (!this.luxHttpDAO()) {
      return;
    }

    this.httpRequestConf.page = pageEvent.pageIndex;
    this.httpRequestConf.pageSize = pageEvent.pageSize;
    this.loadHttpDAOData();
  }

  /**
   * Wird beim Klick auf eine Row aufgerufen und handelt das Sichern und Entfernen von
   * selektierten Einträgen.
   * @param entry
   * @param checkboxEvent
   */
  changeSelectedEntry(entry: any, checkboxEvent = false) {
    const luxMultiSelectDisabledProperty = this.luxMultiSelectDisabledProperty();
    if ((luxMultiSelectDisabledProperty && entry[luxMultiSelectDisabledProperty] === true) || this.luxDoubleClickedObserved()) {
      return;
    }

    if ((!this.luxMultiSelectOnlyCheckboxClick() && !checkboxEvent) || (this.luxMultiSelectOnlyCheckboxClick() && checkboxEvent)) {
      if (this.luxMultiSelect()) {
        if (this.luxSelected.has(entry)) {
          this.deleteSelected(entry);
        } else {
          this.addSelected(entry);
        }
      } else {
        if (this.luxSelected.has(entry)) {
          // Wenn der selektierte Eintrag erneut angeklickt wird,
          // wird die Selektion entfernt.
          this.clearSelected();
        } else {
          this.clearSelected();
          this.addSelected(entry);
        }
      }

      this.updateSelectedIntern();
    }
  }

  /**
   * Selektiert/Deselektiert alle Einträge in dieser Tabelle.
   *
   * Voraussetzung dafür ist, das Multiselect aktiv ist und keine Http-Table vorliegt.
   */
  changeSelectedEntries() {
    if (this.luxMultiSelect()) {
      // Bei HTTP-Tabellen selektieren wir nur die aktuell geladenen (gefilterten) Elemente
      // und nicht alle Elemente serverseitig.
      if (this.checkFilteredAllSelected()) {
        this.dataSource.filteredData.forEach((dataEntry: any) => {
          if (!this.isEntryDisabled(dataEntry)) {
            this.deleteSelected(dataEntry);
          }
        });
      } else {
        this.dataSource.filteredData.forEach((dataEntry: any) => {
          if (!this.isEntryDisabled(dataEntry)) {
            this.addSelected(dataEntry);
          }
        });
      }
      this.updateSelectedIntern();
    }
  }

  /**
   * Prüft, ob die aktuell angezeigten Einträge alle selektiert sind oder nicht.
   */
  checkFilteredAllSelected(): boolean {
    let result = true;
    if (this.luxSelected.size === 0) {
      result = false;
    } else {
      // Prüfen, ob die gefilterten Daten selected sind
      this.dataSource.filteredData.forEach((dataEntry: any) => {
        if (!this.isEntryDisabled(dataEntry) && !this.luxSelected.has(dataEntry)) {
          result = false;
        }
      });
    }

    return result;
  }

  /**
   * Gibt zurück, ob irgendein Footer-Element für diese Tabelle aktuell sichtbar ist.
   */
  anyFootersAvailable() {
    return this.luxMultiSelect() || !!this.tableColumns.find((column: LuxTableColumnComponent) => !!column.footer());
  }

  /**
   * Beschreibt die aktuell sichtbaren Spalten für das Skeleton, das beim Laden das Tabellen-Layout andeutet.
   */
  protected skeletonColumns(): { def: string; width: string | null; isMultiSelect: boolean; hasHeader: boolean; hasFooter: boolean }[] {
    const columns = this.tableColumns;
    const widths = this.luxColWidthsPercent();
    return this.dataColumnDefs.map((def) => {
      if (def === 'multiSelect') {
        // Die Breite der Multiselect-Spalte kommt aus dem CSS (128px).
        return { def, width: null, isMultiSelect: true, hasHeader: true, hasFooter: true };
      }
      const index = columns.findIndex((column) => column.luxColumnDef() === def);
      return {
        def,
        width: widths && widths[index] ? widths[index] + '%' : 'unset',
        isMultiSelect: false,
        hasHeader: !!columns[index]?.header(),
        hasFooter: !!columns[index]?.footer()
      };
    });
  }

  /**
   * Anzahl der Skeleton-Zeilen: bis zu 10 entsprechend der Seitengröße, ohne Paginator 5.
   */
  protected skeletonRows(): number[] {
    const rowCount = this.luxShowPagination() ? this.getPaginatorPageSize() : 5;
    return Array.from({ length: Math.min(10, Math.max(1, rowCount)) }, (_, i) => i);
  }

  /**
   * Gibt über den liveAnnouncer eine Nachricht aus, dass sich die Sortierung einer Spalte geändert hat.
   * @param sort
   */
  announceSortChange(sort: Sort) {
    const index = this.tableColumns.findIndex((tableColumn: LuxTableColumnComponent) => sort.active === tableColumn.luxColumnDef());
    let columnDef = index > -1 ? this.tableColumns[index].luxColumnDef() : null;
    if (columnDef === null) {
      columnDef = sort.active === 'multiSelect' ? 'multiSelect' : null;
    }
    if (columnDef !== null) {
      let directionDescription;
      switch (sort.direction) {
        case 'desc':
          directionDescription = this.tService.translate('luxc.table.sort.descending');
          break;
        case 'asc':
          directionDescription = this.tService.translate('luxc.table.sort.ascending');
          break;
        case '':
          directionDescription = this.tService.translate('luxc.table.sort.no_longer');
          break;
      }

      this.liveAnnouncer.announce(
        this.tService.translate(`luxc.table.sort.announce`, { column: columnDef, direction: directionDescription }),
        'assertive'
      );
    }
  }

  /**
   * Triggert über das DAO die Abfrage nach neuen Daten.
   * Sendet dabei das Request-Conf Objekt, welches Informationen bzgl.
   * page, pageSize, filter, sort, order mitgibt.
   * @param filteredBy?
   * @param filteredBy
   */
  loadHttpDAOData(filteredBy?: string) {
    // Nur der neueste Request bestimmt Daten und Ladezustand: Ein noch laufender Request wird abgebrochen.
    // Dessen finalize setzt den Ladezustand zwar kurz zurück, der Zwischenstand wird aber nicht emittiert (siehe setLoading).
    // Ohne DAO (z. B. luxHttpDAO = undefined) endet damit auch ein laufender Ladezustand.
    this.httpDaoSubscription?.unsubscribe();
    const luxHttpDAO = this.luxHttpDAO();
    if (luxHttpDAO) {
      this.setLoading(true);
      this.httpDaoSubscription = luxHttpDAO
        .loadData(this.httpRequestConf)
        .pipe(
          tap((data: ILuxTableHttpDaoStructure) => {
            this.finishHttpLoading();
            // Wenn ein Filter-Text gegeben ist, sich dieser aber vom Aktuellen unterscheiden, brechen wir die Datenaktualisierung ab
            if (filteredBy && this.httpRequestConf.filter !== filteredBy) {
              return;
            }

            if (data) {
              this.dataSource.totalElements = data.totalCount;
              this.luxData = data.items;

              if (this.luxAutoPaginate() && data.totalCount > LuxTableComponent.AUTO_PAGINATION_START) {
                this.luxShowPagination.set(true);
              }
            } else {
              this.dataSource.totalElements = 0;
              this.luxData = [];
            }
            this.insertCustomCSSClasses();
          }),
          catchError((error) => {
            this.finishHttpLoading();
            return of(error);
          }),
          // Jeder abgeschlossene Request (Daten, Fehler oder leer) beendet das erste Laden, sonst würde
          // nach einem Fehler jedes Blättern/Sortieren die Tabelle samt Fokus hinter dem Skeleton verbergen.
          // Ein abgebrochener Request (unsubscribe) schließt nicht ab und ändert daher nichts.
          tap({ complete: () => this.dataReceived.set(true) }),
          // Auch ohne emittierten Wert (z. B. EMPTY oder Abbruch) darf der Ladezustand nicht hängen bleiben
          finalize(() => this.finishHttpLoading())
        )
        .subscribe();
    }
  }

  addSelected(entry: any) {
    this.luxSelected.add(entry);
  }

  deleteSelected(entry: any) {
    this.luxSelected.delete(entry);
  }

  clearSelected() {
    this.luxSelected.clear();
  }

  // =============================================================
  // Column Visibility Handling
  // =============================================================

  onHiddenColumnsChange(newHiddenColumns: string[]) {
    const luxColumnStorageKey = this.luxColumnStorageKey();
    if (luxColumnStorageKey) {
      this.luxColumnVisibilityStore().save(luxColumnStorageKey, [...newHiddenColumns]);
    }

    this.luxHiddenColumnsChange.emit([...newHiddenColumns]);
    this.updateColumnsByMediaQuery();
  }

  private luxSelectedIntern(selected: Set<T>) {
    const newSelected = selected ? Array.from(selected) : [];
    this.luxSelected.clear();
    if (newSelected) {
      newSelected.forEach((entry) => {
        this.addSelected(entry);
      });
    }
    if (this.luxData && this.luxData.length > 0) {
      this.updateSelection();
    }
  }

  private updateSelectedIntern() {
    this.emitSelectedEvent();
    this.dataSource.selectedEntries = this.luxSelected;
    this.allSelected = this.checkFilteredAllSelected();
  }

  /**
   * Aktualisiert die DataSource und eventuell Subscriptions sowie die CustomCSS-Classes
   * nach einer Änderung.
   * @param data
   */
  private updateDataSourceAttributes(data: any[]) {
    if (!this.luxHttpDAO() && this.luxAutoPaginate() && data && data.length > LuxTableComponent.AUTO_PAGINATION_START) {
      this.luxShowPagination.set(true);
    }
    if (!this.luxHttpDAO()) {
      if (this.luxShowPagination()) {
        this.handlePagination();
      }
    }
    if (!this.luxHttpDAO()) {
      this.dataSource.sort = this.sort ?? null;
    }
    if (!this.luxHttpDAO()) {
      this.dataSource.totalElements = this.dataSource.data ? this.dataSource.data.length : 0;
    }
  }

  /**
   * Prüft anhand der mitgegebenen Callbacks die CSS-Klassen
   * für die einzelnen Rows.
   */
  private insertCustomCSSClasses() {
    if (this.luxClasses() && this.luxData) {
      this.currentCustomClasses = [];
      this.luxData.forEach((entry: any) => {
        let classes = '';
        this.luxClasses().forEach((cssClass: ICustomCSSConfig) => {
          if (cssClass.check(entry)) {
            classes += cssClass.class + ' ';
          }
        });
        this.currentCustomClasses.push({ entry, classes });
      });
    }
    // Sobald mindestens eine Zeile eine Texthighlight-Klasse trägt, wird das Zeilen-Striping
    // deaktiviert, damit die semantischen Farben nicht mit den alternierenden Zeilenfarben
    // kollidieren (Issue #269).
    this.hasHighlightedRows = this.currentCustomClasses.some((value) => value.classes.includes('lux-text-highlight-'));
  }

  /**
   * Aktualisiert die momentan angezeigten Spalten anhand der für sie definierten
   * Responsive-Queries und Verhaltensweisen.
   */
  private updateColumnsByMediaQuery() {
    if (this.tableColumns.length === 0) {
      return;
    }

    this._dataColumnDefs = [];

    // wenn Multiselect, dann benötigen wir hier noch eine Spalte mehr
    if (this.luxMultiSelect()) {
      this._dataColumnDefs.push('multiSelect');
    }

    this.tableColumns.forEach((column: LuxTableColumnComponent) => {
      if (this.luxShowColumnSelector()) {
        if (!this.hiddenColumns.includes(column.luxColumnDef())) {
          this._dataColumnDefs.push(column.luxColumnDef());
        }
      } else {
        this._dataColumnDefs.push(column.luxColumnDef());
      }
    });
    this.movedTableColumns = [];
    this.hasMovedColumnsMap.clear();
    // Zuerst die auszublendenden Spalten durchgehen
    this.tableColumns.forEach((tableColumn: LuxTableColumnComponent) => {
      if (
        (tableColumn.luxResponsiveAt() && !tableColumn.luxResponsiveBehaviour()) ||
        (!tableColumn.luxResponsiveAt() && tableColumn.luxResponsiveBehaviour())
      ) {
        this.luxConsole.error(
          `Achtung! Die Column '${tableColumn.luxColumnDef()}' hat entweder keine Media-Queries ` +
            `oder kein Responsive-Verhalten zugewiesen bekommen.`
        );
      } else if (this.doesResponsiveAtApply(tableColumn.luxResponsiveAt())) {
        // Schauen, ob eine Spalte angegeben wurde, in welche sich diese hier verschieben kann
        if (this._dataColumnDefs.find((column: string) => column === tableColumn.luxResponsiveBehaviour())) {
          // Wenn ja, die Spalte merken und vorerst ausblenden
          this.movedTableColumns.push(tableColumn);
          this.hasMovedColumnsMap.set(tableColumn.luxResponsiveBehaviour(), true);
        }

        this._dataColumnDefs = this.dataColumnDefs.filter((dataColumn: string) => dataColumn !== tableColumn.luxColumnDef());
      }
    });

    // Diese Methode wird u.a. aus Subscriptions/Effects heraus aufgerufen, die außerhalb des
    // normalen Input-Bindings laufen. Unter OnPush muss daher explizit markForCheck() aufgerufen
    // werden, damit die View (z.B. sticky/moved/hidden Columns) neu geprüft wird.
    this.cdr.markForCheck();
  }

  /**
   * Prüft, ob die aktuelle MediaQuery mit der übergebenen MediaQuery/den übergebenen MediaQueries übereinstimmt.
   * @param responsiveAt
   */
  private doesResponsiveAtApply(responsiveAt: string | string[] | null) {
    const mediaQueries: string[] = [];

    if (typeof responsiveAt === 'string' && responsiveAt) {
      mediaQueries.push(responsiveAt);
    } else if (Array.isArray(responsiveAt) && responsiveAt.length > 0) {
      mediaQueries.push(...responsiveAt);
    }

    for (const mediaQuery of mediaQueries) {
      if (mediaQuery === this.mediaQuery) {
        return true;
      }
    }
    return false;
  }

  /**
   * Durchläuft die aktuellen TableColumns und hört auf Changes in den Properties
   * der Columns und merkt sich die Subscriptions.
   */
  private updateColumnSubscriptions() {
    this.columnSubscriptions.forEach((subscription: Subscription) => {
      subscription.unsubscribe();
    });
    this.columnSubscriptions = [];
    this.tableColumns.forEach((column: LuxTableColumnComponent) => {
      this.columnSubscriptions.push(
        column.change$.subscribe(() => {
          this.updateColumnsByMediaQuery();
        })
      );
    });
  }

  /**
   * Wird aufgerufen, wenn der Sort neu zur DataSource hinzugefügt werden soll (Data wurde neu gesetzt).
   * Resettet die Pagination und aktualisiert, wenn es sich um eine asynchrone Tabelle handelt die
   * requestConf.
   */
  private handleSort() {
    if (this.sort) {
      if (this.sortChangedSubscription) {
        this.sortChangedSubscription.unsubscribe();
      }
      this.sortChangedSubscription = this.sort.sortChange.subscribe((sort: any) => {
        // If this is a server-side table with multiSelect enabled,
        // ignore sort events on the internal selection column to avoid
        // inconsistent selection state and duplicate entries.
        if (sort && sort.active === 'multiSelect' && this.luxHttpDAO() && this.luxMultiSelect()) {
          return;
        }

        this.resetPaginatorToFirstPage();

        if (this.luxHttpDAO()) {
          this.httpRequestConf.page = this.getPaginatorPageIndex();
          this.httpRequestConf.sort = sort.active;
          this.httpRequestConf.order = sort.direction;
          this.loadHttpDAOData();
        }
      });
    }

    this.calculateProportions();
  }

  /**
   * Wird nach dem set von luxShowFilter aufgerufen und fängt neue Filter-Operationen ab und
   * aktualisiert dementsprechend die Daten.
   */
  private handleFilter() {
    if (this.filterChangedSubscription) {
      this.filterChangedSubscription.unsubscribe();

      // Ein abgebrochener Filter-Debounce darf den Ladezustand nicht blockieren
      if (this.filterPending()) {
        this.filterPending.set(false);
        if (!this.isHttpRequestPending()) {
          this.setLoading(false);
        }
      }
    }
    if (this.luxShowFilter()) {
      this.filterChangedSubscription = this.filtered$
        .asObservable()
        .pipe(
          tap(() => {
            this.filterPending.set(true);
            this.setLoading(true);
          }),
          debounceTime(500),
          distinctUntilChanged((x: string, y: string) => {
            if (x === y) {
              this.filterPending.set(false);
              // Ein noch laufender Request für denselben Filter bestimmt weiterhin den Ladezustand
              if (!this.isHttpRequestPending()) {
                this.setLoading(false);
              }
            }

            return x === y;
          })
        )
        .subscribe((filterValue: string) => {
          this.filterPending.set(false);
          filterValue = filterValue.trim();
          filterValue = filterValue.toLocaleLowerCase();
          this.resetPaginatorToFirstPage();
          if (!this.luxHttpDAO()) {
            this.setLoading(false);
            this.dataSource.filter = filterValue;
          }
          if (this.luxHttpDAO()) {
            this.httpRequestConf.filter = filterValue;
            this.httpRequestConf.page = this.getPaginatorPageIndex();
            this.loadHttpDAOData(filterValue);
          }
        });
    }
    this.calculateProportions();
  }

  /**
   * Wird nach dem set von luxShowPagination aufgerufen und setzt, wenn es sich hier um
   * eine asynchrone Tabelle handelt eine Subscription um Pagination-Änderungen zu erhalten.
   */
  private handlePagination() {
    if (this.luxShowPagination()) {
      if (this.luxHttpDAO()) {
        this.httpRequestConf.page = this.getPaginatorPageIndex();
        this.httpRequestConf.pageSize = this.getPaginatorPageSize();
      }
      if (!this.luxHttpDAO()) {
        this.dataSource.paginator = this.paginator?.getMatPaginator() ?? null;
      }
    } else {
      this.dataSource.paginator = null;
    }
    this.calculateProportions();
  }

  /**
   * Setzt den Ladezustand und plant die Emission von luxLoadingChange.
   *
   * Die Emission erfolgt asynchron (Microtask), da der Ladezustand auch während der Change Detection
   * des Parents wechseln kann (z. B. beim Setzen von luxHttpDAO). Ein synchroner Event-Handler, der
   * ein bereits geprüftes Binding ändert, würde sonst NG0100 auslösen. Mehrere Wechsel innerhalb
   * desselben Tasks werden dabei zusammengefasst.
   */
  private setLoading(loading: boolean) {
    if (this._isLoading() !== loading) {
      this._isLoading.set(loading);
      if (!this.loadingChangeScheduled) {
        this.loadingChangeScheduled = true;
        queueMicrotask(() => {
          this.loadingChangeScheduled = false;
          this.emitLoadingChange();
        });
      }
    }
  }

  /**
   * Emittiert luxLoadingChange, wenn sich der Ladezustand seit der letzten Emission geändert hat.
   */
  private emitLoadingChange() {
    const loading = this._isLoading();
    if (loading !== this.lastEmittedLoading) {
      this.lastEmittedLoading = loading;
      this.luxLoadingChange.emit(loading);
    }
  }

  /**
   * Beendet den Ladezustand eines DAO-Requests, sofern kein Filter-Debounce mehr aussteht.
   */
  private finishHttpLoading() {
    if (!this.filterPending()) {
      this.setLoading(false);
    }
  }

  private isHttpRequestPending(): boolean {
    return !!this.httpDaoSubscription && !this.httpDaoSubscription.closed;
  }

  private resetPaginatorToFirstPage(): void {
    if (this.paginator) {
      this.paginator.luxPageIndex.set(0);
    }
  }

  private getPaginatorPageIndex(): number {
    return this.paginator?.luxPageIndex() ?? 0;
  }

  private getPaginatorPageSize(): number {
    return this.paginator?.getMatPaginator()?.pageSize ?? this.luxPageSize();
  }

  /**
   * Erzeugt einen neuen String für die Höhenberechnung der Tabelle und setzt die Minimalbreite für die Tabelle
   * (wenn möglich).
   */
  private calculateProportions() {
    setTimeout(() => {
      const filter = this.filterElement ? this.filterElement.nativeElement.offsetHeight : 0;
      const pagination = this.paginatorElement ? this.paginatorElement.nativeElement.scrollHeight : 0;
      const progress = this.luxShowProgress() ? 15 : 0;
      const temp = 'calc(100% - ' + progress + 'px' + ' - ' + pagination + 'px' + ' - ' + filter + 'px)';
      const luxMinWidthPx = this.luxMinWidthPx();
      const minWidth = luxMinWidthPx > -1 ? luxMinWidthPx + 'px' : 'unset';
      if (temp !== this.tableHeightCSSCalc || minWidth !== this.tableMinWidth) {
        this.tableHeightCSSCalc = temp;
        this.tableMinWidth = minWidth;
        // Für zoneless Apps: Das setTimeout löst dort keine Change Detection aus
        this.cdr.markForCheck();
      }
    });
  }

  /**
   * Aktualisiert die selectedEntries dieser Component anhand der aktuell gesetzten luxSelected-Elemente.
   *
   * Dabei werden die einzelnen Elemente zuerst mithilfe der luxCompareWith- und luxPickValue-Functions miteinander
   * verglichen.
   */
  private updateSelection() {
    // Prüfen ob selected gesetzt ist
    if (this.luxSelected.size > 0) {
      // Die selected-Einträge durchgehen und schauen, ob diese im data-Block enthalten sind
      const foundEntries: any[] = [];
      this.luxSelected.forEach((entry: any) => {
        const newEntry = this.dataSource.data.find((dataEntry: any) =>
          this.luxCompareWith()(this.luxPickValue()(entry), this.luxPickValue()(dataEntry))
        );

        // Merkt sich den Entry, wenn dieser noch nicht in der Selected-Liste ist (wenn es sich um eine HTTP-Tabelle handelt)
        if (newEntry && (!this.luxHttpDAO() || (this.luxHttpDAO() && !this.luxSelected.has(newEntry)))) {
          foundEntries.push(newEntry);
          this.deleteSelected(entry);
        }
      });
      // Nur bei nicht-HTTP-Tabellen die Selektion einmal leeren
      if (!this.luxHttpDAO()) {
        this.clearSelected();
      }
      foundEntries.forEach((entry: boolean) => this.addSelected(entry));
    }
    this.updateSelectedIntern();
  }

  private emitSelectedEvent() {
    const newData = Array.from(this.luxSelected);

    // Wenn das Array FormGroups enthält,
    // wirft JSON.stringify einen Fehler,
    // da FormGroups nicht serialisierbar sind.
    let newDataString: string;
    if (newData && newData.length > 0 && newData[0] instanceof FormGroup) {
      newDataString = JSON.stringify(newData.map((item) => (item as FormGroup).value));
    } else {
      newDataString = JSON.stringify(newData);
    }

    if (this.lastSelectedEventData !== newDataString) {
      this.lastSelectedEventData = newDataString;

      this.luxSelectedChange.emit(this.luxSelected);
      this.luxSelectedAsArrayChange.emit(newData);
    }
  }

  private isEntryDisabled(dataEntry: any) {
    const luxMultiSelectDisabledProperty = this.luxMultiSelectDisabledProperty();
    return luxMultiSelectDisabledProperty ? dataEntry[luxMultiSelectDisabledProperty] === true : false;
  }

  private loadHiddenColumnsFromStorage() {
    const luxColumnStorageKey = this.luxColumnStorageKey();
    if (luxColumnStorageKey) {
      const invisibleColumns = this.luxColumnVisibilityStore().load(luxColumnStorageKey);
      if (Array.isArray(invisibleColumns) && invisibleColumns.length) {
        this.hiddenColumns = invisibleColumns.filter((v) => typeof v === 'string');
      }
    }
  }

  private updateColumnVisibilityOptions() {
    this.allColumnsForVisibility = this.tableColumns.map((c) => ({
      label: c.luxConfigLabel() ? c.luxConfigLabel()! : c.luxColumnDef(),
      value: c.luxColumnDef()
    }));
  }
}
