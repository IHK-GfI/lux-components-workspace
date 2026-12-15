import { LiveAnnouncer } from '@angular/cdk/a11y';
import { HttpClient, HttpEventType } from '@angular/common/http';
import {
  computed,
  Directive,
  DoCheck,
  ElementRef,
  inject,
  input,
  model,
  ModelSignal,
  OnInit,
  output,
  Signal,
  signal,
  viewChild
} from '@angular/core';
import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { transformedValue, type ValidationError } from '@angular/forms/signals';
import { isObservable, Observable, throwError } from 'rxjs';
import { take } from 'rxjs/operators';
import { LuxProgressModeType } from '../../lux-common/lux-progress/lux-progress.component';
import { LuxUtil } from '../../lux-util/lux-util';
import { ILuxFileActionConfig } from '../lux-file/lux-file-model/lux-file-action-config.interface';
import { ILuxFileError, LuxFileErrorCause } from '../lux-file/lux-file-model/lux-file-error.interface';
import { ILuxFileObject } from '../lux-file/lux-file-model/lux-file-object.interface';
import { LuxValidationErrors, ValidatorFnType } from './lux-form-component-base.class';
import { LuxLegacyBridgeHost, LuxLegacyFormBridge } from './lux-form-legacy/lux-legacy-form-bridge';
import { LuxFormValueControlBase } from './lux-form-value-control-base.class';

/**
 * Übergangs-Basisklasse für die File-FormControls (File-Input, File-Upload, File-List).
 *
 * Enthält - anders als bei den übrigen migrierten Controls - die Legacy-Bridge-Anbindung (luxSelected/
 * luxSelectedChange statt luxValue/luxValueChange, das ist der historisch gewachsene Alt-Name dieser
 * Controls) direkt in dieser Klasse statt in einer eigenen lux-form-legacy/-Zwischenklasse: Eine
 * zusätzliche Zwischenklasse (vierte @Directive()-Ebene vor der konkreten @Component-Klasse) führte in
 * der Vitest/Vite-JIT-Umgebung zu einem NG0919 ("Cannot read @Component metadata") beim Instanziieren
 * der konkreten Komponenten - vermutlich ein Framework-/Tooling-Limit für die Verschachtelungstiefe
 * dekorierter Basisklassen, nicht spezifisch für diesen Code. Anders als bei LuxFormLegacySelectableBase
 * (Radio/Select) ist luxSelected hier zudem ein reiner Wert (eine Datei bzw. Dateiliste), kein
 * Options-Pick - deshalb ohne dessen luxOptions/luxPickValue-Auflösung.
 */
@Directive({
  host: {
    '[class.lux-file-highlight]': 'isDragActive()',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)'
  }
})
export abstract class LuxFormFileBase<T = any> extends LuxFormValueControlBase<T> implements LuxLegacyBridgeHost<T>, OnInit, DoCheck {
  // Der Alt-Spec erwartet vor jeder Interaktion explizit null statt des generischen undefined-
  // Defaults von LuxFormValueControlBase.value (der für andere Controls passt, hier aber nicht -
  // File-Controls hatten historisch immer einen expliziten "kein Wert"-Zustand). controlValue muss
  // hier erneut zugewiesen werden, sonst zeigt es (per Feldinitialisierer-Reihenfolge während super())
  // weiterhin auf das ursprüngliche, gleich wieder verworfene value-Signal der Basisklasse.
  override readonly value = model<T>(null as T);
  override readonly controlValue: Signal<T> = this.value;

  /**
   * @deprecated Stattdessen [formField] nutzen.
   */
  readonly luxControlBinding = input<string | undefined>(undefined);
  /**
   * @deprecated Stattdessen [formField] nutzen.
   */
  readonly luxFormGroup = input<FormGroup | undefined>(undefined);
  /**
   * @deprecated Stattdessen [formField] nutzen.
   */
  readonly luxFormControl = input<FormControl<T> | undefined>(undefined);
  /**
   * Im Signal-Form die Validatoren direkt im Schema definieren - dort wird dieser Input nicht
   * gebraucht. Im schemalosen Betrieb (kein [formField], siehe LuxLegacyFormBridge) ist er
   * weiterhin erforderlich: Nur luxControlValidators hängt zusätzliche Validatoren an das
   * synthetische FormControl der Brücke, es gibt dafür keinen Vertrags-Input-Ersatz. Deshalb
   * bewusst NICHT &#64;deprecated - das würde Tooling/Codemods dazu verleiten, ihn ersatzlos zu
   * entfernen und damit den schemalosen Betrieb zu brechen.
   */
  readonly luxControlValidators = input<ValidatorFnType>(undefined);
  /**
   * Der von aussen gesetzte Wert. Den aktuellen Wert liefern value() bzw. getValue().
   * @deprecated Stattdessen [(value)] oder [formField] nutzen.
   */
  readonly luxSelected = input<T>(undefined as T);

  readonly luxSelectedChange = output<T>();
  readonly luxBlur = output<FocusEvent>();
  readonly luxFocus = output<FocusEvent>();

  /**
   * File-Controls setzen Upload-/Größen-/Dateityp-Fehler direkt über formControl.setErrors(), auch
   * außerhalb einer echten Form und ohne luxRequired/luxControlValidators - die Brücke muss dafür
   * immer zuständig sein (siehe LuxLegacyBridgeHost.alwaysEngaged), sonst kämen diese Fehler nie in
   * errorMessage() an. Am Signal-Form-Feld kommen sie darüber nicht an, dafür gibt es zusätzlich
   * fileErrorChannel.
   */
  readonly alwaysEngaged = true;

  protected readonly bridge = new LuxLegacyFormBridge<T>(this);

  get inForm(): boolean {
    return this.bridge.inForm;
  }

  get formGroup(): FormGroup {
    return this.bridge.formGroup;
  }

  get formControl(): FormControl<T> {
    return this.bridge.formControl;
  }

  get modelValue(): ModelSignal<T> {
    return this.value;
  }

  get valueInput(): Signal<T> {
    return this.luxSelected;
  }

  ngOnInit() {
    // Den gebundenen Startwert übernehmen, bevor das FormControl initialisiert wird. Dadurch löst
    // der Initialwert - wie bisher - noch kein luxSelectedChange aus.
    this.bridge.setInitialValue(this.luxSelected());
    this.bridge.init();
  }

  ngDoCheck() {
    this.bridge.check();
  }

  override markAsTouched() {
    super.markAsTouched();
    this.bridge.markAsTouched();
  }

  override reset() {
    super.reset();
    this.bridge.resetInteractionState();

    // form().reset() im Signal Form: Angular verwirft dabei die Parse-Fehler des Feldes. Die Datei-Fehler
    // am synthetischen FormControl müssen mit, sonst erschiene die Meldung bei der nächsten Berührung
    // wieder, obwohl das Feld gültig ist. Ein reales FormControl (Reactive Form) verwaltet die Anwendung.
    if (!this.inForm && this.formControl) {
      this.clearFormControlErrors();
    }
  }

  override markAsDirty() {
    super.markAsDirty();
    this.bridge.markAsDirty();
  }

  getValue(): T {
    return this.bridge.getValue();
  }

  setValue(value: T) {
    this.bridge.setValue(value);
  }

  getRequiredValidator(): ValidatorFn {
    return Validators.required;
  }

  readonly luxUploadReportProgress = input(false);
  readonly luxContentsAsBlob = input(false);
  readonly luxTagId = input<string | undefined>(undefined);
  readonly luxMaxSizeMiB = input(10);
  readonly luxMaxFileCount = input(100);
  readonly luxCapture = input('');
  readonly luxUploadUrl = input('');
  readonly luxDnDActive = input(true);
  readonly luxMaximumExtended = input(6);

  readonly luxCustomActionConfigs = input<ILuxFileActionConfig[], ILuxFileActionConfig[] | undefined>([], {
    transform: (config) => config ?? []
  });

  readonly luxAccept = input<string, any>('', {
    transform: (accepts) => (Array.isArray(accepts) ? accepts.join(',') : (accepts ?? ''))
  });

  readonly downloadLink = viewChild.required<ElementRef>('downloadLink');
  readonly fileUploadInput = viewChild.required<ElementRef>('fileUpload');

  defaultReadFileDelay = 1000;

  readonly progress = signal(-1);
  readonly forceProgressIndeterminate = signal(false);
  readonly displayClearErrorButton = signal(false);
  readonly isDragActive = signal(false);

  protected http = inject(HttpClient);
  protected liveAnnouncer = inject(LiveAnnouncer);

  /** Der aktuelle Datei-Fehler, den fileErrorChannel an das Signal-Form-Feld meldet. */
  private fileError?: ILuxFileError;

  /**
   * Meldet die Datei-Fehler (Größe, Dateityp, Upload usw.) im Signal-Forms-Betrieb als Parse-Fehler an
   * das Feld, damit es ungültig wird - wie das FormControl im Reactive-Form-Betrieb. Eine abgelehnte
   * Datei landet nie im Wert, ein Schema-Validator kann den Fehler also nicht selbst erkennen.
   *
   * Der Wert selbst wird hierüber nicht geschrieben. Ohne [formField] hat der Kanal keine Wirkung.
   * Angular verwirft die Parse-Fehler bei jeder Wertänderung und bei form().reset() selbst.
   */
  private readonly fileErrorChannel = transformedValue<T, null>(this.value, {
    parse: () => (this.fileError ? { error: toFileValidationError(this.fileError) } : {}),
    format: () => null
  });

  readonly progressMode = computed<LuxProgressModeType>(() =>
    (this.progress() === 0 && !this.luxUploadReportProgress()) || this.forceProgressIndeterminate() ? 'indeterminate' : 'determinate'
  );

  readonly isProgressVisible = computed(() => this.progress() >= 0 || this.forceProgressIndeterminate());

  onDragOver(dragEvent: DragEvent) {
    if (this.isDnDAllowed()) {
      this.handleDragOver(dragEvent);
    }
  }

  onDragLeave(dragEvent: DragEvent) {
    if (this.isDnDAllowed()) {
      this.handleDragLeave(dragEvent);
    }
  }

  onDrop(dragEvent: DragEvent) {
    if (this.isDnDAllowed()) {
      this.handleDrop(dragEvent);
    }
  }

  /**
   * Wird beim Fokussieren des Elements aufgerufen und markiert das Control als "touched".
   * @param focusEvent
   */
  onFocusIn(focusEvent: FocusEvent) {
    this.markAsTouched();
    this.luxFocusIn.emit(focusEvent);
  }

  /**
   * Wird beim Verlassen des Elements aufgerufen und markiert das Control als "touched" - anders als
   * z.B. bei lux-input gibt es hier kein natives Eingabeelement, dessen (blur) das übernehmen
   * könnte, ohne dass vorher eine Datei ausgewählt/entfernt wurde.
   * @param focusEvent
   */
  onFocusOut(focusEvent: FocusEvent) {
    this.markAsTouched();
    this.luxFocusOut.emit(focusEvent);
  }

  /**
   * Löst den Download der übergebenen Datei aus.
   * @param file
   */
  downloadFile(file: ILuxFileObject | ILuxFileObject[]) {
    this.markAsTouched();
    const myFile: ILuxFileObject = Array.isArray(file) ? file[0] : file;
    const downloadLink = this.downloadLink().nativeElement as HTMLAnchorElement;

    // Workaround: Issue 505
    // Damit Pdf-Dateien runtergeladen werden, wird der Mime-Type
    // absichtlich auf 'application/pdf-download' gesetzt.
    const downloadType = myFile.type === 'application/pdf' ? 'application/pdf-download' : myFile.type;

    let dataAsBlob: Blob;
    if (myFile.content instanceof Blob) {
      dataAsBlob = new Blob([myFile.content], { type: downloadType });
    } else {
      let dataAsBase64 = myFile.content as string;
      const index = dataAsBase64.indexOf(',');
      if (index > 0) {
        dataAsBase64 = dataAsBase64.substring(index + 1);
      }

      dataAsBlob = new Blob([LuxUtil.base64ToArrayBuffer(dataAsBase64)], { type: downloadType });
    }

    const url = window.URL.createObjectURL(dataAsBlob);
    downloadLink.href = url;
    downloadLink.download = myFile.name;
    downloadLink.click();
    window.URL.revokeObjectURL(url);

    this.handleDownloadClick(myFile);
  }

  /**
   * Löst den base64Callback der übergebenen Datei aus.
   * Schreibt dann anschließend den Base64-String in die Datei.
   * @param file
   */
  viewFile(file: ILuxFileObject) {
    this.markAsTouched();
    // Wenn die Datei bereits einen Base64-Wert besitzt, den onClick-Callback ausführen
    if (file.content) {
      this.handleViewFileClick(file);
      return;
    }
    const callbackResult = file.contentCallback();
    // Wenn der Callback ein Observable ist, dieses auflösen und dem File-Base64 zuweisen
    if (isObservable(callbackResult)) {
      (callbackResult as Observable<string>).pipe(take(1)).subscribe((content: any) => {
        file.content = content;
        this.handleViewFileClick(file);
      });
    } else {
      // Wenn der Callback ein normaler String oder Promise ist, diesen auflösen und den File-Base64 aktualisieren
      Promise.resolve(callbackResult as any).then((content: any) => {
        file.content = content;
        this.handleViewFileClick(file);
      });
    }
  }

  /**
   * Wandelt File-Objekt zu LuxFileObjects um und versucht diese hochzuladen.
   * Gibt ein Promise mit den neuen FileObjects zurück bzw. einen Fehler aus den internen Promises.
   * @param files
   */
  async updateSelectedFiles(files: FileList | File[]) {
    try {
      let newFiles: ILuxFileObject[] = [];
      await this.mapFilesToFileObjects(files).then((fileObjects: ILuxFileObject[]) => (newFiles = fileObjects));
      await this.uploadFiles(newFiles);
      this.handleUploadClick(newFiles);
      this.markAsTouched();
      this.markAsDirty();
      return Promise.resolve(newFiles);
    } catch (error) {
      return Promise.reject(error);
    }
  }

  /**
   * Stößt das Hochladen der Dateien zu einer bestimmten URL an.
   * @param files
   */
  async uploadFiles(files: ILuxFileObject[] | ILuxFileObject | null) {
    const uploadUrl = this.luxUploadUrl();
    if (!uploadUrl) {
      this.forceProgressIndeterminate.set(false);
      return Promise.resolve();
    }

    if (this.luxUploadReportProgress()) {
      this.forceProgressIndeterminate.set(false);
    }

    this.progress.set(0);
    // Ansonsten die Dateien in einem FormData-Objekt sammeln und über den httpClient hochladen
    const formData = new FormData();
    let selectedFiles = [];
    if (!files) {
      selectedFiles = [];
    } else if (!Array.isArray(files)) {
      selectedFiles.push(files);
    } else {
      selectedFiles.push(...files);
    }
    selectedFiles.forEach((fileObject: ILuxFileObject) => {
      formData.append(fileObject.name, fileObject.content!);
    });

    await new Promise<void>((resolve, reject) => {
      const options: any = { responseType: 'blob' };

      if (this.luxUploadReportProgress()) {
        options.reportProgress = true;
        options.observe = 'events';
      }

      this.http.post(uploadUrl, formData, options).subscribe(
        (event: any) => {
          // wenn wir eine determinierte Fortschrittsanzeige haben, dann muss der Fortschritt auch korrekt abgefangen werden
          if (this.luxUploadReportProgress()) {
            if (event.type === HttpEventType.UploadProgress) {
              this.progress.set(Math.round((event.loaded / event.total) * 100));
            } else if (event.type === HttpEventType.Response) {
              resolve();
            }
          } else {
            resolve();
          }
        },
        (error) => {
          this.logError(error);
          // Für den Fall das der Upload fehlschlägt, melden wir einen Fehler am Component
          reject(error);
          return throwError(error);
        }
      );
    }).then(
      () => {
        this.progress.set(-1);
        this.forceProgressIndeterminate.set(false);
        return Promise.resolve();
      },
      (error) => {
        this.progress.set(-1);
        this.forceProgressIndeterminate.set(false);
        return Promise.reject({
          cause: LuxFileErrorCause.UploadFileError,
          exception: error,
          file: files
        });
      }
    );
  }

  /**
   * Liest die übergebenen Dateien aus und erzeugt daraus ein Promise, welches abgefragt werden kann.
   * Fängt potenzielle Fehler ab und gibt diese als abgelehnte Promises zurück.
   * @param files
   */
  async mapFilesToFileObjects(files: FileList | File[]) {
    const filesArray: File[] = Array.from(files);
    const newFiles: ILuxFileObject[] = [];
    for (const file of filesArray) {
      if (!file) {
        continue;
      }

      // Prüfen ob Dateigröße überschritten worden ist
      if (this.getFileSizeInMiB(file) > this.luxMaxSizeMiB()) {
        return Promise.reject({
          cause: LuxFileErrorCause.MaxSizeError,
          exception: this.getMaxSizeErrorMessage(file),
          file
        });
      }

      // Prüfen ob der Dateityp "accepted" ist
      const accept = this.luxAccept();
      const splitAccepted = accept ? accept.split(',') : [];
      const splitFileEnding = file.name.split('.');
      const fileEnding = `.${splitFileEnding[splitFileEnding.length - 1]}`;
      let isAccepted: boolean = splitAccepted.length === 0;
      splitAccepted.forEach((accepted: string) => {
        if (accepted) {
          accepted = accepted.toLocaleLowerCase();

          if (accepted === '.txt') {
            accepted = 'text/plain';
          }
        }

        if (!isAccepted) {
          // Für spezielle Wildcards nutzen wir diese Umwandlung
          switch (accepted) {
            case 'image/*':
              accepted = 'image';
              break;
            case 'video/*':
              accepted = 'video';
              break;
            case 'audio/*':
              accepted = 'audio';
              break;
          }

          if (accepted === fileEnding.toLocaleLowerCase() || file.type.toLocaleLowerCase().indexOf(accepted) > -1) {
            isAccepted = true;
          }
        }
      });

      if (!isAccepted) {
        return Promise.reject({
          cause: LuxFileErrorCause.FileNotAccepted,
          exception: this.getFileNotAcceptedMessage(file),
          file
        });
      }

      if (this.luxContentsAsBlob()) {
        // Wenn direkt die Blobs genutzt werden sollen, einfach die Datei als content merken
        newFiles.push({ name: file.name, content: file as Blob, type: file.type, size: file.size });
      } else {
        // Das Auslesen der Datei anstoßen, wenn erfolgreich, wird die Datei zu selectedFiles hinzugefügt.
        // Bei einem Fehler wird das Promise rejected und gibt einen Fehler zurück.
        await this.readFile(file)
          .then((content: any) => {
            newFiles.push({ name: file.name, content, type: file.type, size: file.size });
          })
          .catch((error) =>
            Promise.reject({
              cause: LuxFileErrorCause.ReadingFileError,
              exception: error,
              file
            })
          );
      }
    }

    // Das Array mit den neuen Dateien zurückgeben
    return Promise.resolve(newFiles);
  }

  /**
   * Liest (asynchron) den Base64-String aus der übergebenen Datei heraus bzw. gibt den Fehler zurück, wenn einer
   * aufgetreten ist.
   * @param file
   */
  readFile(file: File) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (fileData) => resolve(fileData.target!.result);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  }

  /**
   * Wird beim Drag-Over über dem LuxFormControl aufgerufen.
   * @param dragEvent
   */
  handleDragOver(dragEvent: DragEvent) {
    this.isDragActive.set(true);
    dragEvent.stopPropagation();
    dragEvent.preventDefault();

    // Der Drop Effect wird nur gesetzt, wenn die Property auch
    // vorhanden ist. In den Tests gibt es keinen Drop Effect.
    if (dragEvent.dataTransfer && dragEvent.dataTransfer.dropEffect) {
      dragEvent.dataTransfer.dropEffect = 'copy';
    }
  }

  /**
   * Wird beim Drag-Leave über dem LuxFormControl aufgerufen.
   * @param dragEvent
   */
  handleDragLeave(dragEvent: DragEvent) {
    this.isDragActive.set(false);

    dragEvent.stopPropagation();
    dragEvent.preventDefault();
  }

  /**
   * Wird beim Drop eines/mehrerer gezogener Elemente über dem LuxFormControl aufgerufen und löst
   * die Auswahl-Methoden für die entsprechenden Dateien aus.
   * @param dragEvent
   */
  handleDrop(dragEvent: DragEvent) {
    this.forceProgressIndeterminate.set(true);
    this.isDragActive.set(false);
    dragEvent.stopPropagation();
    dragEvent.preventDefault();

    if (dragEvent.dataTransfer) {
      this.selectFiles(dragEvent.dataTransfer.files);
    }
  }

  logError(error: any) {
    console.error(error);
  }

  abstract selectFiles(files: FileList | File[]): void;

  abstract resetSelected(): void;

  abstract handleUploadClick(files: ILuxFileObject[]): void;

  abstract handleDownloadClick(file: ILuxFileObject): void;

  abstract handleViewFileClick(file: ILuxFileObject): void;

  onCloseErrorMessage() {
    this.errorDismissed.set(true);
    this.formControl.updateValueAndValidity();
    // updateValueAndValidity() verwirft die per setErrors() gesetzten Datei-Fehler - im Signal Form
    // muss das Feld genauso wieder gültig werden.
    this.reportFileError(undefined);
  }

  /**
   * No-op-Callback für Templates, die optional einen benutzerdefinierten Klick-Handler
   * (`customConfig.onClick`) aufrufen und andernfalls nichts tun sollen.
   */
  noop() {}

  /**
   * Entfernt die in dieser Component gesetzten Fehlermeldungen.
   */
  protected clearFormControlErrors() {
    // Das aktuelle Fehlerobjekt auslesen
    let errors = this.formControl.errors;

    if (errors) {
      // Die komponentenspezifischen Fehler aus dem Objekt entfernen
      for (const cause of Object.values(LuxFileErrorCause)) {
        delete errors[cause];
      }
      // Falls errors ein leeres Objekt ist, nehmen wir stattdessen null
      errors = Object.keys(errors).length === 0 ? null : errors;
      // Das neue Fehlerobjekt in das FormControl schreiben
      this.formControl.setErrors(errors);
    }

    this.reportFileError(undefined);
    this.updateClearErrorButton();
  }

  /**
   * Aktualisiert das Fehlerobjekt am FormControl, damit eine entsprechende Fehlermeldung angezeigt werden kann.
   * Leert die Anzeige und gibt Events mit leerem Array aus.
   * @param error
   */
  protected setFormControlErrors(error: ILuxFileError) {
    this.forceProgressIndeterminate.set(false);
    // Vorherige definierte Fehler entfernen
    this.clearFormControlErrors();
    // Hier aktualisieren wir das Fehlerobjekt an dem zugrunde liegenden FormControl dieser Component
    const errors: any = {};
    errors[error.cause] = { file: error.file };

    this.formControl.setErrors(errors);
    // Im Signal Form zusätzlich am Feld melden, siehe fileErrorChannel.
    this.reportFileError(error);
    this.updateClearErrorButton();
  }

  /**
   * Berechnet die Größe der übergebenen Datei in MB.
   * @param file
   */
  protected getFileSizeInMiB(file: File) {
    return file.size / 1_048_576;
  }

  /**
   * Gibt die Message für Überschreitung der maximalen Dateigröße zurück.
   * @param file
   */
  protected getMaxSizeErrorMessage(file: File): string {
    // luxMaxSizeMiB() defensiv gegen null/undefined absichern: Ist die Property extern an ein
    // numerisches Eingabefeld gebunden (wie im Demo-Beispiel), kann sie kurzzeitig null werden,
    // während der Nutzer den Feldinhalt leert, bevor er einen neuen Wert eintippt. Diese
    // Fehlermeldung wird als computed() aus errorMessage() heraus neu ausgewertet, sobald sich
    // luxMaxSizeMiB() ändert - ein ungeschütztes .toFixed() würde genau in diesem Moment eine nicht
    // abgefangene Exception werfen, obwohl noch gar keine neue Datei ausgewählt wurde.
    const maxSizeMiB = this.luxMaxSizeMiB();
    return this.tService.translate('luxc.form-file-base.error_message.max_file_size', {
      fileName: file.name,
      fileSizeInMiB: (+this.getFileSizeInMiB(file).toFixed(2)).toString(),
      maxSizeMiB: maxSizeMiB != null ? (+maxSizeMiB.toFixed(2)).toString() : ''
    });
  }

  /**
   * Gibt die Message für Überschreitung der maximalen Dateianzahl zurück.
   * @param file
   */
  protected getMaxFileCountMessage(): string {
    // Siehe getMaxSizeErrorMessage() fuer die Begruendung: luxMaxFileCount() kann kurzzeitig null
    // werden, waehrend ein extern gebundenes Eingabefeld geleert wird, bevor ein neuer Wert
    // eingetippt wird - ein ungeschuetztes .toString() wuerde diese Fehlermeldung dann abstuerzen
    // lassen.
    const maxFileCount = this.luxMaxFileCount();
    return this.tService.translate('luxc.form-file-base.error_message.max_file_count', {
      maxFileCount: maxFileCount != null ? maxFileCount.toString() : ''
    });
  }

  /**
   * Gibt die Message für Fehler beim Auslesen einer Datei zurück.
   * @param file
   */
  protected getReadingFileErrorMessage(file: File): string {
    return this.tService.translate('luxc.form-file-base.error_message.read_error', { fileName: file.name });
  }

  /**
   * Gibt die Message für Fehler beim Upload einer Datei zurück.
   * @param files
   */
  protected getUploadFileErrorMessage(files: File[]): string {
    if (!files) {
      return this.tService.translate('luxc.form-file-base.error_message.upload.no_files');
    } else if (files.length === 1) {
      return this.tService.translate('luxc.form-file-base.error_message.upload.with_file');
    } else {
      return this.tService.translate('luxc.form-file-base.error_message.upload.with_files');
    }
  }

  /**
   * Gibt die Message für falsche Dateitypen zurück.
   * @param file
   */
  protected getFileNotAcceptedMessage(file: File): string {
    return this.tService.translate('luxc.form-file-base.error_message.not_accepted', { fileName: file.name });
  }

  /**
   * Gibt die Message für falsche Dateitypen zurück.
   */
  protected getMultipleForbiddenMessage(): string {
    return this.tService.translate('luxc.form-file-base.error_message.only_one_file');
  }

  /**
   * Meldet dem ScreenReader, dass gerade eine/mehrere Dateien bearbeitet werden (Ladeanzeige).
   * @param multiple
   */
  protected announceFileProcess(multiple: boolean) {
    if (multiple) {
      this.liveAnnouncer.announce(this.tService.translate('luxc.form-file-base.upload.files.announce'), 'assertive');
    } else {
      this.liveAnnouncer.announce(this.tService.translate('luxc.form-file-base.upload.file.announce'), 'assertive');
    }
  }

  /**
   * Meldet dem ScreenReader, dass alle Dateien entfernt werden sollen.
   */
  protected announceAllFilesRemove() {
    this.liveAnnouncer.announce(this.tService.translate('luxc.form-file-base.delete.all_files.announce'), 'assertive');
  }

  /**
   * Meldet dem ScreenReader, dass eine bestimmte Datei entfernt werden soll.
   * @param fileName
   */
  protected announceFileRemove(fileName: string) {
    this.liveAnnouncer.announce(this.tService.translate('luxc.form-file-base.delete.one_file.announce', { fileName }), 'assertive');
  }

  /**
   * Gibt wieder, ob Drag-and-Drop gerade aktiv und möglich ist.
   */
  private isDnDAllowed(): boolean {
    return this.luxDnDActive() && !this.luxDisabled() && !this.luxReadonly();
  }

  protected override hasPriorityError(errors: LuxValidationErrors): boolean {
    return Object.values(LuxFileErrorCause).some((cause) => !!errors[cause]);
  }

  protected override errorMessageModifier(value: any, errors: LuxValidationErrors): string | undefined {
    if (errors[LuxFileErrorCause.MaxSizeError]) {
      return this.getMaxSizeErrorMessage(errors[LuxFileErrorCause.MaxSizeError].file);
    } else if (errors[LuxFileErrorCause.MaxFileCount]) {
      return this.getMaxFileCountMessage();
    } else if (errors[LuxFileErrorCause.ReadingFileError]) {
      return this.getReadingFileErrorMessage(errors[LuxFileErrorCause.ReadingFileError].file);
    } else if (errors[LuxFileErrorCause.UploadFileError]) {
      return this.getUploadFileErrorMessage(errors[LuxFileErrorCause.UploadFileError].file);
    } else if (errors[LuxFileErrorCause.FileNotAccepted]) {
      return this.getFileNotAcceptedMessage(errors[LuxFileErrorCause.FileNotAccepted].file);
    } else if (errors[LuxFileErrorCause.MultipleForbidden]) {
      return this.getMultipleForbiddenMessage();
    }

    return undefined;
  }

  /**
   * Wird explizit von den konkreten File-Controls aufgerufen, nachdem sich der Wert durch eine
   * Nutzer-Interaktion (Auswahl/Löschen einer Datei) geändert hat - anders als bei den meisten
   * anderen migrierten Controls löst eine rein externe FormControl-Änderung (z.B. aus einer
   * Reactive Form) hier bewusst KEIN luxSelectedChange aus (unverändertes Alt-Verhalten).
   */
  protected notifyFormValueChanged() {
    this.luxSelectedChange.emit(this.getValue());

    // Wir leeren nach jedem Value-Change das Input, da wir das FormControl bereits als SSoT besitzen
    // und das Input durch den Browser gelegentlich sonst geblockt wird (wenn eine Datei ausgewählt worden ist).
    this.fileUploadInput().nativeElement.value = null;
  }

  /**
   * Jede Wertänderung (intern wie extern) läuft hier zusammen - bewusst OHNE luxSelectedChange
   * auszulösen, siehe notifyFormValueChanged().
   */
  emitValueChange(_value: T) {
    // Wenn die Dateien erfolgreich gelesen werden konnten, die (spezifischen) Fehler entfernen
    this.clearFormControlErrors();
  }

  /**
   * Setzt bzw. entfernt den Datei-Fehler am Signal-Form-Feld. set() stößt parse() von fileErrorChannel an,
   * auch wenn sich der Rohwert (immer null) nicht ändert.
   */
  private reportFileError(error: ILuxFileError | undefined) {
    if (!error && !this.fileError) {
      return;
    }

    this.fileError = error;
    this.fileErrorChannel.set(null);
  }

  private updateClearErrorButton() {
    if (this.formControl.errors) {
      const errorKeys: string[] = Object.keys(this.formControl.errors);
      const controlKeys: string[] = Object.values(LuxFileErrorCause);

      this.displayClearErrorButton.set(errorKeys.filter((value) => controlKeys.includes(value)).length > 0);
      if (this.displayClearErrorButton()) {
        this.fileUploadInput().nativeElement.value = null;
      }
    }
  }
}

/**
 * Wandelt einen Datei-Fehler in einen Signal-Forms-Fehler. kind ist die LuxFileErrorCause, file wird wie im
 * FormControl-Fehler mitgegeben (siehe errorMessageModifier()).
 */
function toFileValidationError(error: ILuxFileError): ValidationError.WithoutFieldTree {
  const validationError: ValidationError.WithoutFieldTree & { file?: File } = { kind: error.cause, file: error.file };
  return validationError;
}
