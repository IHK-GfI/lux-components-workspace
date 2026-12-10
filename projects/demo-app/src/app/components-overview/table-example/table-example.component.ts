import { DatePipe, LowerCasePipe, NgStyle } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, OnDestroy, OutputRefSubscription, signal, viewChild } from '@angular/core';
import { of } from 'rxjs';
import { delay, finalize } from 'rxjs/operators';
import {
  ILuxTableHttpDao,
  LuxFormHintComponent,
  LuxMenuComponent,
  LuxMenuItemComponent,
  LuxTableColumnComponent,
  LuxTableColumnContentComponent,
  LuxTableColumnFooterComponent,
  LuxTableColumnHeaderComponent,
  LuxTableComponent,
  LuxToggleComponent,
  LuxTooltipDirective
} from '@ihk-gfi/lux-components';
import { ExampleBaseContentComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-content/example-base-content.component';
import { ExampleBaseAdvancedOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-advanced-options.component';
import { ExampleBaseOptionsActionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-options-actions.component';
import { ExampleBaseSimpleOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-simple-options.component';
import { ExampleBaseStructureComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-structure/example-base-structure.component';
import { TableExampleAdvancedOptionsComponent } from './table-example-advanced-options/table-example-advanced-options.component';
import { TableExampleBaseClass } from './table-example-base.class';
import { TableExampleSimpleOptionsComponent } from './table-example-simple-options/table-example-simple-options.component';

@Component({
  selector: 'app-table-example',
  templateUrl: './table-example.component.html',
  styleUrls: ['./table-example.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LuxTableColumnContentComponent,
    LuxTableColumnHeaderComponent,
    LuxTableColumnComponent,
    LuxTableColumnFooterComponent,
    LuxTableComponent,
    LuxToggleComponent,
    LuxMenuComponent,
    LuxMenuItemComponent,
    LuxTooltipDirective,
    LuxFormHintComponent,
    ExampleBaseStructureComponent,
    ExampleBaseContentComponent,
    NgStyle,
    ExampleBaseSimpleOptionsComponent,
    TableExampleSimpleOptionsComponent,
    ExampleBaseAdvancedOptionsComponent,
    TableExampleAdvancedOptionsComponent,
    ExampleBaseOptionsActionsComponent,
    LowerCasePipe,
    DatePipe
  ]
})
export class TableExampleComponent extends TableExampleBaseClass implements AfterViewInit, OnDestroy {
  readonly tableComponent = viewChild<LuxTableComponent<any>>('myTable');

  readonly dataSource = signal<any[]>([]);
  readonly showColumnSelector = signal(true);
  // Nur gesetzt, während ein simulierter Ladevorgang läuft (siehe simulateLoading)
  readonly simulatedHttpDao = signal<ILuxTableHttpDao | undefined>(undefined);

  fontExample: { example1: string; example2: string; example3: string; example4: string; content: string }[] = [
    { example1: 'unformated', example2: 'span', example3: 'div', example4: 'p', content: 'Lorem ipsum' }
  ];

  private selectedChangeSub?: OutputRefSubscription;
  private selectedAsArrayChangeSub?: OutputRefSubscription;

  constructor() {
    super();

    setTimeout(() => {
      this.loadData(false);
    });
  }

  ngAfterViewInit(): void {
    this.refreshSelectionBindings();
  }

  override ngOnDestroy(): void {
    this.selectedChangeSub?.unsubscribe();
    this.selectedAsArrayChangeSub?.unsubscribe();
    super.ngOnDestroy();
  }

  getTableComponent(): LuxTableComponent<any> {
    return this.tableComponent()!;
  }

  getDataArr() {
    return this.dataSource();
  }

  setMultiSelectDisabled(disabled: boolean): void {
    // Neue Array-/Objekt-Referenzen, damit die Signal-Änderung das luxData-Input-Binding der Tabelle auslöst.
    this.dataSource.update((data) => data.map((item, index) => (index === 0 || index === 2 ? { ...item, disabled } : item)));
  }

  override refreshSelectionBindings() {
    this.selectedChangeSub?.unsubscribe();
    this.selectedAsArrayChangeSub?.unsubscribe();

    if (!this.tableComponent()) {
      return;
    }

    if (this.bindLuxSelected() || this.observeSelectedChange()) {
      this.selectedChangeSub = this.tableComponent()!.luxSelectedChange.subscribe((selected) => {
        if (this.bindLuxSelected()) {
          this.onLuxSelectedBinding(selected);
          this.selected.set(selected);
        }

        if (this.observeSelectedChange()) {
          this.onSelectedChange(selected);
        }
      });
    }

    if (this.observeSelectedAsArrayChange()) {
      this.selectedAsArrayChangeSub = this.tableComponent()!.luxSelectedAsArrayChange.subscribe((selected) => {
        this.onSelectedAsArrayChange(selected);
      });
    }
  }

  onSelectedChange(selected: Set<any>) {
    console.log('(luxSelectedChange):', selected);
  }

  onLuxSelectedBinding(selected: Set<any>) {
    console.log('[(luxSelected)]:', selected);
  }

  onSelectedAsArrayChange(selected: any[]) {
    console.log('(luxSelectedAsArrayChange):', selected);
  }

  clearData() {
    this.dataSource.set([]);
  }

  /**
   * Simuliert einen Ladevorgang: Die Tabelle erhält für 2 Sekunden ein DAO, zeigt das Skeleton
   * und übernimmt danach die aktuellen Daten. Anschließend wird das DAO wieder entfernt.
   */
  simulateLoading() {
    const items = this.dataSource();
    this.simulatedHttpDao.set({
      loadData: () =>
        of({ items, totalCount: items.length }).pipe(
          delay(2000),
          finalize(() => this.simulatedHttpDao.set(undefined))
        )
    });
  }

  loadData(simulateLargeSource: boolean) {
    const data = [
      { name: 'Hydrogen', symbol: 'H', date: new Date(2016, 11, 24), disabled: false },
      { name: 'Helium', symbol: 'He', date: new Date(2016, 11, 22), disabled: false },
      { name: 'Lithium', symbol: 'Li', date: new Date(2017, 11, 21), disabled: false },
      { name: 'Beryllium', symbol: 'Be', date: new Date(2017, 11, 18), disabled: false },
      { name: 'Boron', symbol: 'B', date: new Date(2018, 10, 24), disabled: false },
      { name: 'carbon', symbol: 'C', date: new Date(2018, 11, 24), disabled: false },
      { name: 'Nitrogen', symbol: 'N', date: new Date(2019, 10, 24), disabled: false },
      { name: 'Öxygen', symbol: 'O', date: new Date(2019, 11, 24), disabled: false },
      { name: '', symbol: 'F', date: new Date(2020, 11, 24), disabled: false },
      { name: 'äeon', symbol: 'Ne', date: new Date(2020, 10, 24), disabled: false },
      { name: 'Sodium', symbol: 'Na', date: new Date(2020, 11, 24), disabled: false },
      { name: 'Magnesium', symbol: 'Mg', date: new Date(2020, 9, 24), disabled: false },
      { name: 'Dluminum', symbol: 'Al', date: new Date(2020, 11, 24), disabled: false },
      { name: 'Silicon', symbol: 'Si', date: new Date(2020, 9, 24), disabled: false },
      { name: 'Phosphorus', symbol: 'P', date: new Date(2020, 11, 24), disabled: false },
      { name: 'Sulfur', symbol: 'S', date: new Date(2020, 9, 24), disabled: false },
      { name: 'otto', symbol: 'S', date: new Date(2020, 11, 24), disabled: false },
      { name: null, symbol: null, date: new Date(2020, 9, 24), disabled: false },
      { name: undefined, symbol: undefined, date: new Date(2020, 11, 24), disabled: false },
      { name: 'ß', symbol: 'ß', date: new Date(2020, 11, 24), disabled: false },
      { name: 123, symbol: 'ß', date: new Date(2020, 2, 28), disabled: false },
      { name: 'Ä', symbol: 'ä', date: new Date(2020, 2, 1), disabled: false },
      { name: 'Ü', symbol: 'ü', date: new Date(2020, 2, 10), disabled: false },
      { name: 'Ö', symbol: 'ö', date: new Date(2020, 11, 13), disabled: false },
      { name: 234.56, symbol: '2', date: new Date(2020, 11, 7), disabled: false },
      { name: '234,56', symbol: '3', date: new Date(2020, 11, 5), disabled: false },
      { name: '2.234,56', symbol: '4', date: new Date(2020, 11, 1), disabled: false },
      { name: 'AA', symbol: '', date: new Date(2020, 11, 2), disabled: false },
      { name: 'Élite', symbol: 'é', date: new Date(2020, 1, 1), disabled: false },
      { name: 'Egon', symbol: 'e', date: new Date(2020, 6, 30), disabled: false }
    ];

    if (!simulateLargeSource) {
      this.dataSource.set(data);
    } else {
      const largeData = [];
      for (let j = 0; j < 10; j++) {
        for (let i = 0; i < 30; i++) {
          const newObj: { name: string; symbol: string; date: Date } = { name: '', symbol: '', date: new Date() };
          Object.assign(newObj, data[i]);
          newObj.name = newObj.name + i + '-' + j;
          largeData.push(newObj);
        }
      }
      this.dataSource.set(largeData);
    }
  }
}
