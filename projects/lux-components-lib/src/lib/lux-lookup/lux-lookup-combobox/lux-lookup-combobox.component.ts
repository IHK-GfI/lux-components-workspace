import { NgClass, NgStyle } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, OnDestroy, computed, input, signal, viewChild } from '@angular/core';
import { MatOption } from '@angular/material/core';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { LuxSkeletonComponent } from '@ihk-gfi/lux-components/lux-skeleton';
import { TranslocoPipe } from '@jsverse/transloco';
import { Subscription } from 'rxjs';
import { LuxAriaDescribedbyDirective } from '../../lux-directives/lux-aria/lux-aria-describedby.directive';
import { LuxAriaLabelDirective } from '../../lux-directives/lux-aria/lux-aria-label.directive';
import { LuxAriaLabelledbyDirective } from '../../lux-directives/lux-aria/lux-aria-labelledby.directive';
import { LuxTagIdDirective } from '../../lux-directives/lux-tag-id/lux-tag-id.directive';
import { LuxFormControlWrapperComponent } from '../../lux-form/lux-form-control-wrapper/lux-form-control-wrapper.component';
import { provideLuxFormControl } from '../../lux-form/lux-form-model/lux-form-control-base.class';
import { LuxSelectFilterDirective } from '../../lux-form/lux-select-filter/lux-select-filter.directive';
import { LuxSelectPanelFilterComponent } from '../../lux-form/lux-select-filter/lux-select-panel-filter.component';
import { LuxSelectVisibleOptionCountDirective } from '../../lux-form/lux-select-filter/lux-select-visible-option-count.directive';
import { LuxLookupComponent } from '../lux-lookup-model/lux-lookup-component';
import { LuxLookupTableEntry } from '../lux-lookup-model/lux-lookup-table-entry';

@Component({
  selector: 'lux-lookup-combobox, lux-lookup-combobox-ac',
  templateUrl: './lux-lookup-combobox.component.html',
  styleUrls: ['./lux-lookup-combobox.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideLuxFormControl(() => LuxLookupComboboxComponent)],
  imports: [
    LuxFormControlWrapperComponent,
    NgClass,
    MatSelect,
    LuxTagIdDirective,
    LuxAriaDescribedbyDirective,
    LuxAriaLabelDirective,
    LuxAriaLabelledbyDirective,
    MatOption,
    NgStyle,
    LuxSelectPanelFilterComponent,
    LuxSelectFilterDirective,
    LuxSelectVisibleOptionCountDirective,
    LuxSkeletonComponent,
    TranslocoPipe
  ]
})
export class LuxLookupComboboxComponent<T = LuxLookupTableEntry> extends LuxLookupComponent<T> implements AfterViewInit, OnDestroy {
  /**
   * Wenn es weniger oder gleich viele selektierte Einträge sind, wird der höchste Index ermittelt und alle Optionen bis dahin geladen.
   * Wenn es mehr sind, werden alle Optionen nachgeladen, um Performance-Probleme beim Ermitteln des höchsten Index zu vermeiden.
   */
  private static readonly SELECTED_ENTRIES_THRESHOLD = 5;

  /**
   * Aktiviert die Mehrfachauswahl (Mehrfachselektion) in der Combobox.
   */
  readonly luxMultiple = input(false);

  /**
   * Größe des Nachlade-Blocks für die angezeigten Einträge.
   *
   * Beim Öffnen werden initial nur so viele Einträge gerendert. Sobald der User im Panel scrollt,
   * werden weitere Einträge in Blöcken dieser Größe nachgeladen.
   */
  readonly luxEntryBlockSize = input(25);

  /**
   * Begrenzt die Anzahl der gleichzeitig sichtbaren Optionen im geöffneten Panel.
   * Werte <= 0 deaktivieren das Override und verwenden die Standardhöhe.
   */
  readonly luxVisibleOptionCount = input<number | null | undefined>(undefined);

  /**
   * Steuert, ob ein zusätzlicher Leereintrag ("keine Auswahl") angeboten wird.
   *
   * Der Leereintrag wird nur im Single-Select angezeigt (also wenn {@link luxMultiple} = false).
   */
  readonly luxWithEmptyEntry = input(true);

  /**
   * Blendet ein Filterfeld im Auswahl-Panel ein und aktiviert die clientseitige Filterung
   * in den aktuell geladenen Einträgen.
   */
  readonly luxEnableFilter = input(false);

  /**
   * Platzhalter-Text des Filtereingabefeldes im Panel.
   *
   * Wird zusätzlich als ARIA-Label am nativen Input gesetzt.
   */
  readonly luxFilterPlaceholder = input('Filter');
  /**
   * Aktueller Textwert des Filterfeldes.
   */
  readonly luxFilterValue = input('');
  /**
   * ARIA-Label für die Schaltfläche zum Löschen des Filterwertes.
   */
  readonly luxFilterClearAriaLabel = input('Clear filter');

  /**
   * Zeigt während des Ladens Skeleton-Platzhalter anstelle der Optionen im aufklappbaren Optionspanel an.
   */
  readonly luxLoading = input(false);

  readonly matSelect = viewChild(MatSelect);
  readonly filterDirective = viewChild(LuxSelectFilterDirective);

  displayedEntries: LuxLookupTableEntry[] = [];
  invisibleEntries: LuxLookupTableEntry[] = [];
  /**
   * Einträge in der Render-Reihenfolge: selektierte zuerst, dann rest.
   */
  readonly renderedEntries = signal<LuxLookupTableEntry[]>([]);
  /**
   * Ausgewählte Einträge. Sie bleiben während des Ladens versteckt gerendert,
   * damit MatSelect den aktuellen Wert weiterhin im Trigger anzeigt.
   */
  protected readonly selectedEntries = computed(() => {
    const currentValue = this.value() as unknown as LuxLookupTableEntry | LuxLookupTableEntry[] | null | undefined;
    if (currentValue === null || currentValue === undefined) {
      return [];
    }
    const selectedValues = Array.isArray(currentValue) ? currentValue : [currentValue];
    return this.renderedEntries().filter((entry) => selectedValues.some((v) => this.compareByKey(entry, v)));
  });
  subscription?: Subscription;
  /**
   * Label-Extractor für Filter-Directive.
   * Wird als Arrow-Function definiert um this-Kontext zu erhalten.
   */
  filterLabelFn = (entry: LuxLookupTableEntry, _index: number): string => {
    const key = entry?.key ?? '';
    const label = this.getLabel(entry);
    return `${key} ${label}`;
  };

  private panelScrollHandler?: EventListener;
  private panelElement?: Element;

  ngAfterViewInit() {
    this.ensureInitialFilterEntriesLoaded();

    const matSelect = this.matSelect()!;
    this.subscription = matSelect.openedChange.subscribe((open: boolean) => {
      if (open) {
        // Selektierte Einträge nach oben sortieren
        this.refreshRenderedEntries();

        // Panel ist beim ersten Öffnen eventuell noch nicht initialisiert
        setTimeout(() => {
          if (matSelect.panel) {
            this.registerPanelScrollEvent(matSelect.panel.nativeElement);
          }
        });

        // Items an Directive übergeben
        const filterDirective = this.filterDirective();
        if (filterDirective) {
          filterDirective.setItems(this.renderedEntries());
        }
      } else {
        this.removePanelScrollEvent();
      }
    });
  }

  override ngOnDestroy() {
    super.ngOnDestroy();
    this.subscription?.unsubscribe();
    this.removePanelScrollEvent();
  }

  /**
   * Vergleicht die Optionen anhand der Key-Werte
   * @param value1
   * @param value2
   * @returns boolean
   */
  compareByKey(value1: LuxLookupTableEntry, value2: LuxLookupTableEntry) {
    const key1 = value1 ? value1.key : -1;
    const key2 = value2 ? value2.key : -2;
    return key1 === key2;
  }

  override setLookupData(entries: LuxLookupTableEntry[]) {
    super.setLookupData(entries);

    this.displayedEntries = [];
    this.invisibleEntries = [...entries];
    this.updateDisplayedEntries(this.shouldLoadAllEntriesForActiveFilter() ? this.invisibleEntries.length : this.luxEntryBlockSize());
    this.ensureSelectedEntriesLoaded();
    this.refreshRenderedEntries();
  }

  /**
   * Reentrancy-geschützt (emitValueChangeRunning, geerbt von LuxLookupComponent): super.
   * emitValueChange() kann - über einen intern ausgelösten updateValueAndValidity()-Aufruf - erneut
   * synchron auf diese Methode zurückrufen, bevor der äußere Aufruf fertig ist. Der Guard sorgt
   * dafür, dass ein solcher rekursiver Zwischenaufruf sofort ohne Wirkung zurückkehrt und
   * ensureSelectedEntriesLoaded() nur einmal (für den äußeren, echten Aufruf) läuft.
   */
  override emitValueChange(formValue: any): void {
    if (this.emitValueChangeRunning) {
      return;
    }

    super.emitValueChange(formValue);
    this.ensureSelectedEntriesLoaded();
  }

  /**
   * Setzt den aktuellen Value-Wert auf den ausgewählten Wert.
   *
   * Der Leereintrag ("keine Auswahl") liefert von MatSelect undefined. Das darf nicht ins Model
   * geschrieben werden: Ein Signal Form behandelt eine Eigenschaft mit dem Wert undefined als nicht
   * vorhanden und entfernt das Feld aus dem Feldbaum, [formField] verlöre dadurch seine Bindung und
   * der zuvor gewählte Wert bliebe stehen. "Kein Wert" ist daher wie bei der Lookup-Autocomplete null.
   * @param selectChange
   */
  selected(selectChange: MatSelectChange) {
    this.markAsDirty();
    this.value.set((selectChange.value ?? null) as T);
  }

  onFocusIn(e: FocusEvent) {
    this.luxFocusIn.emit(e);
  }

  onFocusOut(e: FocusEvent) {
    this.luxFocusOut.emit(e);
    this.onBlur();
  }

  /**
   * Wird aufgerufen, wenn sich der Filter-Aktiv-Status ändert.
   * Lädt bei aktivem Filter alle invisibleEntries nach.
   */
  onFilterActiveChange(isActive: boolean): void {
    if (isActive && this.invisibleEntries.length > 0) {
      this.updateDisplayedEntries(this.invisibleEntries.length);
      this.filterDirective()?.setItems(this.renderedEntries());
    }
  }

  /**
   * Lädt den nächsten Block Daten aus den Entries nach.
   */
  updateDisplayedEntries(blockSize = this.luxEntryBlockSize()) {
    if (this.invisibleEntries.length > 0) {
      const start = 0;
      const end = Math.min(blockSize, this.invisibleEntries.length);
      this.displayedEntries.push(...this.invisibleEntries.splice(start, end));
    }

    // Sortierung aktualisieren
    this.refreshRenderedEntries();

    // Items an Directive übergeben
    const filterDirective = this.filterDirective();
    if (filterDirective) {
      filterDirective.setItems(this.renderedEntries());
    }
  }

  /**
   * Stellt sicher, dass die selektierten Eintr�ge in displayedEntries geladen sind.
   * Wenn nicht, werden sie nachgeladen.
   */
  ensureSelectedEntriesLoaded() {
    if (Array.isArray(this.luxValue())) {
      this.ensureMultipleSelectedEntriesLoaded();
    } else {
      this.ensureSingleSelectedEntryLoaded();
    }
  }

  /**
   * Wrapper-Klick: Fokus setzen und Panel öffnen (falls erlaubt).
   * Verwendet mousedown statt click, um Event-Bubbling nicht zu stören.
   */
  onWrapperClick(event: MouseEvent) {
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }

    // Nicht auf mat-option Elemente reagieren (diese haben ihre eigene Logik)
    const target = event.target as HTMLElement;
    if (target.closest('mat-option')) {
      return;
    }

    // Fokus setzen über das zugrunde liegende MatSelect
    const matSelect = this.matSelect();
    try {
      matSelect?.focus();
    } catch {
      // Ignorieren falls nicht möglich
    }

    // Panel nur öffnen, wenn noch nicht offen
    if (matSelect && !matSelect.panelOpen) {
      matSelect.open();
    }
  }

  /**
   * Fügt beim öffnen des Selects einen Scroll-Listener hinzu.
   * @param panelElement
   */
  private registerPanelScrollEvent(panelElement: Element) {
    if (this.panelElement !== panelElement) {
      this.removePanelScrollEvent();
      this.panelElement = panelElement;
      this.panelScrollHandler = (event: Event) => this.loadOnScroll(event);
      this.panelElement.addEventListener('scroll', this.panelScrollHandler);
    }
  }

  private removePanelScrollEvent() {
    if (this.panelElement && this.panelScrollHandler) {
      this.panelElement.removeEventListener('scroll', this.panelScrollHandler);
      this.panelElement = undefined;
      this.panelScrollHandler = undefined;
    }
  }

  private loadOnScroll(event: Event) {
    // Nicht scrollen wenn Filter aktiv
    if (this.filterDirective()?.isFilterActive()) {
      return;
    }

    const position = event.target as any;
    if (position && (position.scrollTop + position.clientHeight) / position.scrollHeight > 85 / 100) {
      this.updateDisplayedEntries();
    }
  }

  private ensureSingleSelectedEntryLoaded() {
    const luxValue = this.luxValue() as LuxLookupTableEntry;
    if (luxValue && this.invisibleEntries.length > 0) {
      // Prüfen, ob der selektierte Wert bereits in displayedEntries ist.
      const selectedFound = this.displayedEntries.some((entry) => this.compareByKey(entry, luxValue));

      if (!selectedFound) {
        // Finde den Index des selektierten Eintrags
        const newIndex = this.invisibleEntries.findIndex((entry) => this.compareByKey(entry, luxValue));
        if (newIndex >= 0) {
          this.updateDisplayedEntries(newIndex + 1);
        }
      }
    }
  }

  private ensureMultipleSelectedEntriesLoaded() {
    const luxValueArray = this.luxValue() as LuxLookupTableEntry[];
    if (luxValueArray.length > 0 && this.invisibleEntries.length > 0) {
      if (luxValueArray.length <= LuxLookupComboboxComponent.SELECTED_ENTRIES_THRESHOLD) {
        // Prüfen, ob alle selektierten Werte bereits in displayedEntries sind.
        const allSelectedFound = luxValueArray.every((selectedEntry: LuxLookupTableEntry) =>
          this.displayedEntries.some((entry) => this.compareByKey(entry, selectedEntry))
        );

        if (!allSelectedFound) {
          // Finde die Indizes der selektierten Einträge.
          const newIndices = luxValueArray
            .map((selectedEntry: LuxLookupTableEntry) =>
              this.invisibleEntries.findIndex((entry) => this.compareByKey(entry, selectedEntry))
            )
            .filter((index) => index >= 0);

          // Lade die neuen Einträge basierend auf den Indizes.
          if (newIndices.length > 0) {
            const maxIndex = Math.max(...newIndices);
            this.updateDisplayedEntries(maxIndex + 1);
          }
        }
      } else {
        // Bei zu vielen selektierten Einträgen alle auf einmal laden.
        this.updateDisplayedEntries(this.invisibleEntries.length);
      }
    }
  }

  /**
   * Sortiert die Einträge: selektierte zuerst, dann rest.
   * Wird beim Öffnen des Panels aufgerufen.
   */
  private refreshRenderedEntries(): void {
    const selected: LuxLookupTableEntry[] = [];
    const unselected: LuxLookupTableEntry[] = [];

    for (const entry of this.displayedEntries) {
      if (this.isEntrySelected(entry)) {
        selected.push(entry);
      } else {
        unselected.push(entry);
      }
    }

    this.renderedEntries.set([...selected, ...unselected]);
  }

  /**
   * Prüft, ob ein Eintrag selektiert ist.
   */
  private isEntrySelected(entry: LuxLookupTableEntry): boolean {
    const currentValue = this.luxValue();

    if (currentValue === null || currentValue === undefined) {
      return false;
    }

    if (Array.isArray(currentValue)) {
      return currentValue.some((v) => this.compareByKey(entry, v as unknown as LuxLookupTableEntry));
    }

    return this.compareByKey(entry, currentValue as unknown as LuxLookupTableEntry);
  }

  private shouldLoadAllEntriesForActiveFilter(): boolean {
    if (!this.luxEnableFilter()) {
      return false;
    }

    if (this.filterDirective()?.isFilterActive()) {
      return true;
    }

    return (this.luxFilterValue() ?? '').trim().length > 0;
  }

  private ensureInitialFilterEntriesLoaded(): void {
    if (!this.luxEnableFilter()) {
      return;
    }

    if ((this.luxFilterValue() ?? '').trim().length === 0) {
      return;
    }

    if (this.invisibleEntries.length === 0) {
      return;
    }

    this.updateDisplayedEntries(this.invisibleEntries.length);
  }
}
