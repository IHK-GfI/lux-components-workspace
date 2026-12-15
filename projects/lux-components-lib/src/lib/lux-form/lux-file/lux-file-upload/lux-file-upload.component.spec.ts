import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, form, required, requiredError, validate } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { LuxOverlayHelper, LuxTestHelper } from '@ihk-gfi/lux-components/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideLuxTranslocoTesting } from '../../../../testing/transloco-test.provider';
import { LuxConsoleService } from '../../../lux-util/lux-console.service';
import { LuxStorageService } from '../../../lux-util/lux-storage.service';
import { ILuxFileActionConfig } from '../lux-file-model/lux-file-action-config.interface';
import { LuxFileErrorCause } from '../lux-file-model/lux-file-error.interface';
import { ILuxFileListActionConfig, ILuxFilesListActionConfig } from '../lux-file-model/lux-file-list-action-config.interface';
import { ILuxFileObject } from '../lux-file-model/lux-file-object.interface';
import { LuxFileUploadComponent } from './lux-file-upload.component';

describe('LuxFileUploadComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideLuxTranslocoTesting(),
        LuxConsoleService,
        {
          provide: LuxStorageService,
          useClass: MockStorage
        }
      ]
    }).compileComponents();
  });

  afterEach(async () => {
    if (vi.isFakeTimers()) {
      await vi.runAllTimersAsync();
    }
    vi.useRealTimers();
  });

  describe('[Allgemein]', () => {
    let fixture: ComponentFixture<FileComponent>;
    let testComponent: FileComponent;
    let fileComponent: LuxFileUploadComponent;
    let overlayHelper: LuxOverlayHelper;

    beforeEach(() => {
      fixture = TestBed.createComponent(FileComponent);
      testComponent = fixture.componentInstance;
      fileComponent = fixture.debugElement.query(By.directive(LuxFileUploadComponent)).componentInstance;

      // den LiveAnnouncer abklemmen
      fileComponent['liveAnnouncer'] = { announce: () => {} } as any;

      // Wir mocken hier den FileReader weg, da er nicht mit fakeAsync kompatibel ist
      vi.spyOn(fileComponent, 'readFile').mockResolvedValue(base64Dummy);
      // Den read-Delay für die Ladeanzeige mocken
      fileComponent.defaultReadFileDelay = 0;
      overlayHelper = new LuxOverlayHelper();
      fixture.detectChanges();
    });

    it('Sollte die dynamische Änderung von luxMaxFileCount korrekt berücksichtigen', async () => {
      // Vorbedingungen: Maximal 1 Datei erlaubt
      testComponent.maxFileCount.set(1);
      testComponent.multiple.set(true);
      await LuxTestHelper.wait(fixture);

      // Eine Datei hinzufügen
      fileComponent.selectFiles([LuxTestHelper.createFileBrowserSafe('mockfile1.txt', 'text/txt')]);
      await LuxTestHelper.wait(fixture);
      expect(fileComponent.value()!.length).toBe(1);
      expect(fileComponent.formControl.errors).toBeNull();

      // Versucht eine zweite Datei hinzuzufügen -> Error
      fileComponent.selectFiles([LuxTestHelper.createFileBrowserSafe('mockfile2.txt', 'text/txt')]);
      await LuxTestHelper.wait(fixture);
      expect(fileComponent.formControl.errors).not.toBeNull();
      expect(fileComponent.formControl.errors![LuxFileErrorCause.MaxFileCount]).toBeDefined();

      // MaxFileCount dynamisch erhöhen
      testComponent.maxFileCount.set(2);
      await LuxTestHelper.wait(fixture);

      // Fügt eine zweite Datei hinzu
      fileComponent.selectFiles([LuxTestHelper.createFileBrowserSafe('mockfile2.txt', 'text/txt')]);
      await LuxTestHelper.wait(fixture);

      // Jetzt sollten zwei Dateien erlaubt sein
      expect(fileComponent.value()!.length).toBe(2);
      expect(fileComponent.formControl.errors).toBeNull();
    });

    it('Sollte den Delete-Button bei luxListOnly=true anzeigen, wenn hidden=false konfiguriert ist', () => {
      testComponent.listOnly.set(true);
      testComponent.deleteActionConfig.set({ ...testComponent.deleteActionConfig(), hidden: false });
      testComponent.selected.set([{ name: 'mockfile1.txt', type: 'text/plain' }]);

      fixture.detectChanges();

      const deleteButton = fixture.debugElement.query(By.css('.lux-file-upload-view-item-delete-button'));
      expect(deleteButton).toBeTruthy();
    });

    it('Sollte den Delete-Button bei hidden=true auch mit luxListOnly=true ausblenden', () => {
      testComponent.listOnly.set(true);
      testComponent.deleteActionConfig.set({ ...testComponent.deleteActionConfig(), hidden: true });
      testComponent.selected.set([{ name: 'mockfile1.txt', type: 'text/plain' }]);

      fixture.detectChanges();

      const deleteButton = fixture.debugElement.query(By.css('.lux-file-upload-view-item-delete-button'));
      expect(deleteButton).toBeFalsy();
    });
  });

  describe('[formField]', () => {
    let fixture: ComponentFixture<FormFieldFileComponent>;
    let testComponent: FormFieldFileComponent;
    let fileComponent: LuxFileUploadComponent;

    beforeEach(() => {
      fixture = TestBed.createComponent(FormFieldFileComponent);
      testComponent = fixture.componentInstance;
      fileComponent = fixture.debugElement.query(By.directive(LuxFileUploadComponent)).componentInstance;
      fileComponent['liveAnnouncer'] = { announce: () => {} } as any;
      fixture.detectChanges();
    });

    it('sollte required+touched als Fehler anzeigen, wenn required() allein einen leeren Array-Wert nicht erkennt', () => {
      testComponent.required.set(true);
      fixture.detectChanges();
      fileComponent.markAsTouched();
      fixture.detectChanges();

      // Signal Forms' isEmpty() behandelt ein leeres Array nicht als leer - required() allein würde
      // hier also NIE anschlagen, siehe die zusätzliche validate()-Regel in FormFieldFileComponent unten.
      expect(fileComponent.errorMessage()).toBeTruthy();
      expect(fileComponent.isTouched()).toBe(true);
    });

    it('sollte den Fehler zeigen, wenn das Feld selbst als berührt markiert wird', () => {
      // z.B. über markAllAsTouched() beim Absenden, ohne Interaktion mit dem Control
      testComponent.required.set(true);
      fixture.detectChanges();

      testComponent.testForm().markAsTouched();
      fixture.detectChanges();

      expect(fileComponent.isTouched()).toBe(true);
      expect(fileComponent.showError()).toBe(true);
    });

    it('sollte den im Schema hinterlegten Fehlertext anzeigen', () => {
      testComponent.customError.set(true);
      fixture.detectChanges();

      expect(fileComponent.errorMessage()).toEqual('Eigene Meldung');
    });

    it('sollte einen eigenen Datei-Fehler dem Fehlertext aus dem Schema vorziehen', () => {
      testComponent.customError.set(true);
      fixture.detectChanges();

      fileComponent.formControl.setErrors({ [LuxFileErrorCause.MultipleForbidden]: true });
      fixture.detectChanges();

      expect(fileComponent.errorMessage()).toEqual('Es darf nur eine Datei hochgeladen werden.');
    });

    it('sollte nach dem Zurücksetzen statt des Fehlers wieder den Hinweis verknüpfen', () => {
      fileComponent.theme.set('authentic');
      fixture.detectChanges();
      const dropZone: HTMLElement = fixture.debugElement.query(By.css('.lux-file-upload-drop-container')).nativeElement;
      const uploadLink: HTMLElement = fixture.debugElement.query(By.css('lux-link-plain.lux-file-upload-link a')).nativeElement;
      const getHint = (): HTMLElement => fixture.debugElement.query(By.css('mat-hint')).nativeElement;
      expect(dropZone.getAttribute('aria-describedby')).toBe(getHint().id);
      expect(uploadLink.getAttribute('aria-describedby')).toBe(getHint().id);

      testComponent.required.set(true);
      fixture.detectChanges();
      fileComponent.markAsTouched();
      fixture.detectChanges();
      expect(fileComponent.showError()).toBe(true);
      const error: HTMLElement = fixture.debugElement.query(By.css('mat-error')).nativeElement;
      expect(dropZone.getAttribute('aria-describedby')).toBe(error.id);
      expect(uploadLink.getAttribute('aria-describedby')).toBe(error.id);

      testComponent.testForm().reset();
      fixture.detectChanges();

      expect(fileComponent.isTouched()).toBe(false);
      expect(fileComponent.showError()).toBe(false);
      expect(dropZone.getAttribute('aria-describedby')).toBe(getHint().id);
    });

    it('sollte per focusout touched werden, ohne dass zuvor eine Datei ausgewählt wurde', () => {
      testComponent.required.set(true);
      fixture.detectChanges();

      const container = fixture.debugElement.query(By.css('.lux-file-upload-container')).nativeElement as HTMLElement;
      container.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      fixture.detectChanges();

      const errorEl = fixture.debugElement.query(By.css('.lux-file-upload-error-container-no-button, .lux-file-upload-error-container'));
      expect(errorEl).toBeTruthy();
    });

    it('sollte den Fehler wieder verstecken, wenn per Upload eine Datei zu einem leeren Array-Wert hinzugefügt wird', async () => {
      // Reproduziert den Bug: this.getValue() lieferte dieselbe Array-Referenz wie zuvor per push()
      // erweitert zurück, wodurch LuxLegacyFormBridge.setValue() per Referenzvergleich fälschlich
      // annahm, es habe sich nichts geändert, und modelValue().set() nie aufgerufen wurde.
      vi.useFakeTimers();
      vi.spyOn(fileComponent, 'readFile').mockResolvedValue('data:text/plain;base64,YWJj');
      fileComponent.defaultReadFileDelay = 0;

      testComponent.model.set([]);
      testComponent.required.set(true);
      fixture.detectChanges();
      fileComponent.markAsTouched();
      fixture.detectChanges();
      expect(fileComponent.errorMessage()).toBeTruthy();

      fileComponent.selectFiles([LuxTestHelper.createFileBrowserSafe('mockfile1.txt', 'text/txt')]);
      await vi.runAllTimersAsync();
      fixture.detectChanges();

      expect(fileComponent.value()).toEqual([expect.objectContaining({ name: 'mockfile1.txt' })]);
      expect(fileComponent.errorMessage()).toBeFalsy();
      vi.useRealTimers();
    });

    describe('Datei-Fehler', () => {
      beforeEach(() => {
        vi.spyOn(fileComponent, 'readFile').mockResolvedValue('data:text/plain;base64,YWJj');
        fileComponent.defaultReadFileDelay = 0;
        // 0,001 MiB = 1048 Byte, die Datei unten ist 2 KiB groß.
        testComponent.maxSizeMiB.set(0.001);
        fixture.detectChanges();
      });

      it('sollte das Feld bei einer abgelehnten Datei ungültig machen', async () => {
        fileComponent.selectFiles([createLargeFile()]);
        await vi.runAllTimersAsync();
        fixture.detectChanges();

        expect(fileComponent.errorMessage()).toContain('gross.txt');
        expect(testComponent.testForm().invalid()).toBe(true);
        expect(testComponent.testForm().errors()).toEqual([expect.objectContaining({ kind: LuxFileErrorCause.MaxSizeError })]);
      });

      it('sollte das Feld nach einer gültigen Datei wieder gültig machen', async () => {
        fileComponent.selectFiles([createLargeFile()]);
        await vi.runAllTimersAsync();
        fixture.detectChanges();
        expect(testComponent.testForm().invalid()).toBe(true);

        fileComponent.selectFiles([LuxTestHelper.createFileBrowserSafe('klein.txt', 'text/plain')]);
        await vi.runAllTimersAsync();
        fixture.detectChanges();

        expect(fileComponent.errorMessage()).toBeFalsy();
        expect(testComponent.testForm().invalid()).toBe(false);
      });

      it('sollte das Feld nach dem Schließen der Fehlermeldung wieder gültig machen', async () => {
        fileComponent.selectFiles([createLargeFile()]);
        await vi.runAllTimersAsync();
        fixture.detectChanges();
        expect(testComponent.testForm().invalid()).toBe(true);

        fileComponent.onCloseErrorMessage();
        fixture.detectChanges();

        expect(fileComponent.errorMessage()).toBeFalsy();
        expect(testComponent.testForm().invalid()).toBe(false);
      });

      it('sollte den Datei-Fehler bei form().reset() entfernen', async () => {
        fileComponent.selectFiles([createLargeFile()]);
        await vi.runAllTimersAsync();
        fixture.detectChanges();
        expect(testComponent.testForm().invalid()).toBe(true);

        testComponent.testForm().reset();
        fixture.detectChanges();
        expect(testComponent.testForm().invalid()).toBe(false);

        // Die Meldung darf auch bei der nächsten Berührung nicht wieder auftauchen.
        fileComponent.markAsTouched();
        fixture.detectChanges();
        expect(fileComponent.errorMessage()).toBeFalsy();
      });
    });
  });
});

/** Eine 2 KiB große Textdatei, siehe luxMaxSizeMiB in den Datei-Fehler-Tests. */
function createLargeFile(): File {
  return new File(['x'.repeat(2048)], 'gross.txt', { type: 'text/plain' });
}

@Component({
  selector: 'lux-formfield-file-host',
  template: `<lux-file-upload luxHint="Bitte Datei auswählen" [luxMaxSizeMiB]="maxSizeMiB()" [formField]="testForm" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxFileUploadComponent, FormField]
})
class FormFieldFileComponent {
  readonly maxSizeMiB = signal(10);
  readonly required = signal(false);
  readonly customError = signal(false);
  readonly model = signal<ILuxFileObject[] | null>(null);
  readonly testForm = form(this.model, (path) => {
    required(path, { when: () => this.required() });
    validate(path, (ctx) => (this.required() && Array.isArray(ctx.value()) && ctx.value()!.length === 0 ? requiredError() : undefined));
    validate(path, () => (this.customError() ? { kind: 'eigenerFehler', message: 'Eigene Meldung' } : undefined));
  });
}

class MockStorage {
  getItem(key: string): string {
    return '';
  }

  setItem(key: string, value: string, sensitive: boolean) {}

  removeItem(key: string) {}
}

@Component({
  template: `
    <lux-file-upload
      [luxLabel]="label"
      [luxHint]="hint"
      [luxRequired]="required"
      [luxReadonly]="readonly"
      [luxDisabled]="disabled"
      [luxListOnly]="listOnly()"
      [luxAccept]="accept"
      [luxCapture]="capture"
      [luxMaxSizeMiB]="maxSizeMiB"
      [luxUploadUrl]="uploadUrl"
      [luxSelected]="selected()"
      [luxMultiple]="multiple()"
      [luxMaxFileCount]="maxFileCount()"
      [luxUploadActionConfig]="uploadActionConfig"
      [luxDownloadActionConfig]="downloadActionConfig"
      [luxDeleteActionConfig]="deleteActionConfig()"
      [luxViewActionConfig]="viewActionConfig"
      [luxContentsAsBlob]="contentsAsBlob"
      (luxSelectedChange)="selectedChange($event)"
    >
    </lux-file-upload>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxFileUploadComponent]
})
class FileComponent {
  label = '';
  hint = '';
  required = false;
  readonly = false;
  disabled = false;
  accept?: string;
  capture = '';
  iconName?: string;
  maxSizeMiB = 10;
  uploadUrl = '';
  multiple = signal<boolean>(false);
  maxFileCount = signal(100);
  contentsAsBlob = false;
  listOnly = signal<boolean>(false);

  selected = signal<ILuxFileObject[] | null>(null);

  uploadActionConfig: ILuxFilesListActionConfig = {
    disabled: false,
    disabledHeader: false,
    hidden: false,
    hiddenHeader: false,
    iconName: 'lux-programming-cloud-upload',
    iconNameHeader: 'lux-programming-cloud-upload',
    label: 'Hochladen',
    labelHeader: 'Neue Dateien hochladen',
    onClick: () => null
  };
  deleteActionConfig = signal<ILuxFileListActionConfig>({
    disabled: false,
    disabledHeader: false,
    hidden: false,
    hiddenHeader: false,
    iconName: 'lux-interface-delete-bin-5',
    iconNameHeader: 'lux-interface-delete-bin-5',
    label: 'Löschen',
    labelHeader: 'Alle Dateien entfernen',
    onClick: () => null
  });
  viewActionConfig: ILuxFileActionConfig = {
    disabled: false,
    hidden: false,
    iconName: 'lux-interface-edit-view',
    label: 'Anzeigen',
    onClick: () => null
  };
  downloadActionConfig: ILuxFileActionConfig = {
    disabled: false,
    hidden: false,
    iconName: 'lux-interface-download-button-2',
    label: 'Downloaden',
    onClick: () => null
  };

  selectedChange(files: ILuxFileObject[] | null) {
    this.selected.set(files);
  }
}

const base64Dummy = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABLCAIAAAAJerXgAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAANbSURBVHhe7ZrLkeIwFEUnlolnyqF4RxgkQAqsJgDKWy+cABs2riIAJ0DLepJl/Yyu+TTtvqe0aNwP8XRaelYb/bmRYigLgLIAKAuAsgAoC4CyACgLgLIAKAuAsgAoC+Atsob+Yn56Hiv6HI7V/39/u9a8xMnJaneqX79Vzf5w7c3vy7nu9dv3J/P6Gazr88Wy6qrb76Q1RtnuaiJKkYE1x2dOrnV9vliW96e7vGLY7+SdsjIXfw6fIOtyPU6LVK3c3bn1pl4qxeAtVWffooOrs6qM/aGrXZ9BrcwMe0UmEMgyPOvsg2HLRVvdxmxUmy/VOEVTnm1BbGoXL7JMPxJglGmDltSw12QCghX4qvMLlny8V8X6UzdGuvtAmGJ/GLuqD4N57SHBOt71Gd/74mGvyQRmWVbc1Nx2f+EwGyHIKUyxQJY3ZoW8ZWnYqzKBQZbh1cxtm5MZg5t9punl4K8sL0W3DNtLoCwzHnHhVmIYtjYTEKjABxsck2K6LaboVeJmf5qUZcYj9eiurHT7Nlnyeea6pJhZUBMLKQ6qrJiqbDrJBJfNrAcyKeMRWZlKEXAvRZk1ppN0sJk4cM0KeK8sc39xn5fZ06tVll9Z7W6+7oJxSrCOn/pM/OcQD3tNJjDLsmZbB7dz8QwafWqNNLOaujQLpGcbL7UmKCtNrT+r1gFRh4rUsPFMYJZl+a2J9sSa8S7p6mutcj0NixvIoZ3vzt32XTEFD2oC2hh/Jo5khg1nApKT9U08PJ6XQlkAlAVAWQAfJuuzoSwAygKgLADKAqAsAMoCoCwAygJ4WFZwQKNwCy5h0eOnDycnK/GIpooPhpivHmZPuH6xrPB7Q9W8h3AlzzCTbFGW91C06GAIZVmSF30oyxJdjNWkZfWns32Er5b2ub1sXlbiYEiZLPtVgvcFxNi2JavsYMiyrMQdUzrfmqy4eQdDSmTJtPIODCkkbMvLMDwYUiIr88X65mWNBLsHytJkZMkgp+uUpXmWLP8ow8QvkBUdDCmQlf2XKLj4E1iWde9gSIkse2BovJOOWxC9z2r0XmRbsvwWHwwpkqWYDq2pJpsPbXArskgCygKgLADKAqAsAMoCoCwAygKgLADKAqAsAMoCoCwAygKgLADKAqAsAMoq5nb7AliHaouRRXA9AAAAAElFTkSuQmCC`;
