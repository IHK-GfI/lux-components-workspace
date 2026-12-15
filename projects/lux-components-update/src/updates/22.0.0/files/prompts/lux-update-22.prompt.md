---
description: 'Setzt die offenen Stellen aus dem Update auf LUX-Components 22 um (lux-update-22-bericht.md).'
mode: agent
---

# Update auf LUX-Components 22: offene Stellen umsetzen

Du hilfst beim Update einer Angular-Anwendung auf LUX-Components 22 (Angular 22).
Der LUX-Components-Updater (`ng g @ihk-gfi/lux-components-update:update-22.0.0`) ist bereits gelaufen, und `npm install` wurde ausgeführt.
Er hat die mechanischen Änderungen erledigt und alle übrigen Stellen in die Datei `lux-update-22-bericht.md` im Projektverzeichnis geschrieben.
Deine Aufgabe ist es, diese Stellen umzusetzen, bis Build, Lint und Tests wieder grün sind.

Maßgeblich ist der [Update-Guide v22](https://github.com/IHK-GfI/lux-components-workspace/wiki/Update-Guide-v22). Wenn etwas unklar ist oder diese Anleitung nicht ausreicht, lies dort nach.

## Rahmen

- Ändere nur, was der Bericht, der Compiler, der Linter oder die Tests verlangen. Kein Refactoring nebenbei, keine Formatierung ganzer Dateien.
- Erstelle keine Commits.
- Frag nach, bevor du fachliches Verhalten änderst (z.B. Datumswerte im Backend-Format) oder wenn eine Stelle mehrere sinnvolle Lösungen hat.
- Die Selektoren und Klassen mit "-ac" bzw. "Ac" (z.B. `lux-input-ac`, `LuxInputAcComponent`) funktionieren weiter. Benenne sie nur um, wenn der Nutzer das ausdrücklich möchte. Dann eigene CSS-Selektoren (z.B. `lux-input-ac { ... }`) mit anpassen.
- `luxControlBinding`, `[(luxValue)]`, `[(luxChecked)]` und `[(luxSelected)]` funktionieren weiter. Stelle Formulare nicht ungefragt auf Signal Forms um.
- Stelle die Change Detection der eigenen Komponenten **nicht** um. Ab Angular 22 ist OnPush der Standard, deshalb hat `ng update` allen Komponenten `changeDetection: ChangeDetectionStrategy.Eager` hinzugefügt, damit sie sich wie bisher verhalten. Entferne diese Angabe nicht und setz keine Komponente auf `ChangeDetectionStrategy.OnPush`, auch wenn das wie eine Verbesserung aussieht. Das gilt auch, wenn `ng lint` die Komponenten mit der Regel `@angular-eslint/prefer-on-push-component-change-detection` meldet (Teil der Empfehlung ab angular-eslint 22). Biete stattdessen an, die Regel in `eslint.config.js` bis zur Umstellung auf OnPush abzuschalten.
- Ändere keinen generierten Code (z.B. OpenAPI-Clients in `src-gen/` oder die Compodoc-Ausgabe in `documentation/`).
- Sind die [Angular Agent Skills](https://angular.dev/ai/agent-skills) installiert (`.agents/skills/angular-developer` bzw. `.claude/skills/angular-developer`), nutze den Skill `angular-developer` für Angular-Fragen. Bei Widersprüchen gelten die Regeln dieser Datei. Fehlen die Skills, empfiehl sie am Ende einmal: `npx skills add https://github.com/angular/skills`.

## Ablauf

1. Lies `lux-update-22-bericht.md`. Die Stellen sind nach Kategorien gruppiert, jede Kategorie verweist auf den passenden Abschnitt im Update-Guide.
2. **Prüfe, ob das Projekt veraltet ist.** Steht im Bericht oben der Warnblock „Das Projekt ist veraltet“ bzw. die Kategorie „Veraltetes Projekt“, sag das dem Nutzer **gleich zu Beginn, vor allem anderen**, in einem eigenen, fett hervorgehobenen Absatz, der mit „⚠️ Das Projekt ist veraltet“ beginnt. Nenn die offenen Punkte (Application Builder, Standalone, app.config.ts, alte Dateien) und empfiehl, sie zuerst umzustellen, weil der Update-Guide, die Doku der LUX-Components und dieser Prompt diesen Stand voraussetzen. Frag für jeden Punkt einzeln, ob du ihn jetzt umsetzen sollst (siehe „Veraltetes Projekt“ unten). Ohne Zustimmung stellst du nichts davon um.
3. Kläre danach mit dem Nutzer den Weg für die Datums- und Zeitwerte, falls der Bericht diese Kategorie enthält (siehe unten).
4. Arbeite die übrigen Kategorien der Reihe nach ab. Die Regeln dazu stehen unten.
5. Führe danach `ng build`, `ng lint` (falls eingerichtet) und `ng test` aus und behebe die Fehler. Viele Breaking Changes (z.B. Signal-Inputs) fallen erst dabei auf, weil der Updater sie nicht finden kann.
6. Fasse am Ende zusammen, was du geändert hast und was offen bleibt (z.B. Stellen, die der Nutzer fachlich entscheiden muss). Ist das Projekt weiterhin veraltet, wiederhole den Hinweis „⚠️ Das Projekt ist veraltet“ dort noch einmal deutlich mit den offenen Punkten. Lösche `lux-update-22-bericht.md` erst, wenn der Nutzer zustimmt.

## Regeln

### Veraltetes Projekt

Nur nach Zustimmung des Nutzers, Punkt für Punkt, jeweils mit `ng build` danach. Die Regeln im Rahmen gelten weiter (keine Commits, Change Detection nicht umstellen).

- **Application Builder:** In der `angular.json` muss `build` den Builder `@angular/build:application` verwenden. Umstellen mit `NG_FORCE_TTY=false ng update @angular/cli --name use-application-builder --allow-dirty`. Danach den `outputPath` prüfen (der neue Builder schreibt in den Unterordner `browser`) und den Nutzer auf Deploy-Skripte und Pipelines hinweisen, die den alten Pfad erwarten. `@angular-devkit/build-angular` aus der `package.json` entfernen, wenn es nirgends mehr verwendet wird. Eigene Builder (z.B. `@angular-builders/custom-webpack`) nicht selbst umstellen, sondern dem Nutzer melden.
- **Standalone:** `ng g @angular/core:standalone-migration` in drei Durchläufen nacheinander, jeweils mit `ng build` dazwischen: zuerst „Convert all components, directives and pipes to standalone“, dann „Remove unnecessary NgModule classes“, zuletzt „Bootstrap the application using standalone APIs“. NgModules, die die Migration stehen lässt, dem Nutzer melden.
- **app.config.ts:** Die Migration schreibt die Provider in den Aufruf von `bootstrapApplication()` in der `main.ts`. Sie danach in `src/app/app.config.ts` verschieben:

```typescript
// src/app/app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    // die bisherigen Provider aus der main.ts
  ]
};

// src/main.ts
bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
```

`importProvidersFrom(...)` nur dort durch eine Provider-Funktion ersetzen, wo es eine gibt (z.B. `provideRouter()`, `provideHttpClient()`, `provideLuxComponentsConfig()`), sonst stehen lassen.

- **Alte Dateien:** `src/polyfills.ts` und `src/test.ts` stammen aus der Projektstruktur vor Angular 15. Steht der Inhalt von `polyfills.ts` bereits unter `polyfills` in der `angular.json` (z.B. `zone.js`) bzw. braucht der Test-Builder `test.ts` nicht mehr, die Datei und ihre Verweise in `angular.json` und `tsconfig*.json` entfernen. Sonst den Inhalt dem Nutzer melden.

### Signal-Inputs und -Outputs

Die Inputs und Outputs der LUX-Components sind jetzt `input()`, `model()` und `output()`. Im Template ändert sich nichts.

- Über eine Komponentenreferenz (`viewChild()`, `@ViewChild`) wird ein Input als Funktion gelesen: `this.input.luxLabel()` statt `this.input.luxLabel`.
- Inputs können nicht mehr aus dem TypeScript-Code zugewiesen werden (`this.input.luxLabel = 'x'` geht nicht). Den Wert stattdessen im Template binden, z.B. über ein eigenes Signal: `[luxLabel]="label()"`.
- `subscribe()` auf einen Output liefert ein `OutputRefSubscription` (aus `@angular/core`) statt einer RxJS-`Subscription`. Typen von Feldern entsprechend anpassen.
- `LuxErrorStoreService`: `error`, `config` und `lastErrors` sind Signals (`errorStore.error()`). Statt `errorStore.error = fehler` wird `errorStore.setError(fehler)` aufgerufen.

### OnPush der LUX-Komponenten

Die LUX-Komponenten verwenden intern `ChangeDetectionStrategy.OnPush`. Das betrifft nur die Daten, die die Anwendung an LUX-Komponenten bindet, nicht die Change Detection der eigenen Komponenten (siehe Rahmen).

Ändere hier nur Stellen, an denen sich eine LUX-Komponente nachweislich nicht aktualisiert (z.B. ein fehlschlagender Test oder ein Hinweis des Nutzers). Stell nicht vorsorglich den ganzen Code um. Ursache ist dann meist ein gebundenes Objekt oder Array, das direkt verändert wird. Dann eine neue Referenz zuweisen:

```typescript
// Bisher
this.options.push(newOption);
this.config.label = 'Neu';

// Neu
this.options = [...this.options, newOption];
this.config = { ...this.config, label: 'Neu' };
```

### Konfiguration

`LuxComponentsConfigModule` entfällt. Der Updater hat `importProvidersFrom([LuxComponentsConfigModule.forRoot(config)])` bereits ersetzt. Übrige Stellen (NgModule-`imports`, TestBed, gemischtes `importProvidersFrom`) so umstellen:

```typescript
// Bisher
imports: [LuxComponentsConfigModule.forRoot(myConfiguration)];

// Neu (in providers, auch in TestBed.configureTestingModule)
providers: [provideLuxComponentsConfig(myConfiguration)];
```

### Formulare

- Code, der eine Form-Komponente als `LuxFormComponentBase` typisiert, auf die konkrete Komponente umstellen (z.B. `LuxInputComponent`). Die Form-Komponenten erben nicht mehr von dieser Klasse.
- `LuxFormCheckableBaseClass` entfällt.

### Datums- und Zeitwerte

`lux-datepicker` und `lux-timepicker` arbeiten ohne Zeitzone: `"2029-05-26"`, `"14:30"` bzw. bei gemeinsamem Wert `"2029-05-26T14:30"`. Werte im Format von Version 21 (`"2029-05-26T00:00:00.000Z"`) lehnen sie mit einem Validierungsfehler ab.

Frag den Nutzer **vor** jeder Änderung, welcher Weg gilt:

- **Weg 1: Backend umstellen.** Das Backend liefert und erwartet die neuen Formate (Java `LocalDate`/`LocalTime`/`LocalDateTime`, .NET `DateOnly`/`TimeOnly`). Im Frontend nur Typen und Testdaten anpassen.
- **Weg 2: Im Frontend umrechnen.** Beim Laden und Speichern im Service umrechnen, Komponenten bekommen nur die neuen Formate:

```typescript
// Laden
datum: LuxUtil.fromV21Date(dto.datum),
beginn: LuxUtil.fromV21Time(dto.beginn),
termin: LuxUtil.fromV21DateTime(dto.termin)

// Speichern
datum: LuxUtil.toV21Date(form.datum),
beginn: LuxUtil.toV21Time(form.beginn),
termin: LuxUtil.toV21DateTime(form.termin)
```

Unabhängig vom Weg:

- `luxMinDate`, `luxMaxDate`, `luxStartDate` nur noch als `"yyyy-MM-dd"`. `luxMinTime`, `luxMaxTime` nur noch als `"HH:mm"` mit zweistelliger Stunde (`"08:00"`). Werte in anderen Formaten werden ignoriert.
- `luxCustomFilter` erhält den Tag als String `"yyyy-MM-dd"` statt als `Date`: `(date: string) => boolean`. Den Wochentag liefert `LuxUtil.getDayOfWeek(date)`.
- Im Code erzeugte Werte: `LuxUtil.todayAsLocalDate()` statt `LuxUtil.newDateWithoutTime()`, `LuxUtil.toLocalDate(date)` bzw. `LuxUtil.toLocalTime(date)` statt `date.toISOString()`.
- `LuxUtil.parseISO8601AsUTC()`, `isISO8601WithoutTimezone()` und `ISO_8601_FULL` entfallen. Für die neuen Formate gibt es `LuxUtil.isLocalDate()` usw.
- `LuxDatepickerAdapter`, `LuxTimepickerAdapter` und `LuxDatetimepickerAdapter` werden nicht mehr exportiert.
- `lux-datetimepicker` (auch `-ac`) entfällt. Ersetzen durch `lux-datepicker` und `lux-timepicker`, entweder mit getrennten Feldern (`"2029-05-26"` und `"14:30"`, zusammenführen mit `LuxUtil.combineDateTime()`) oder mit gemeinsamem Feld:

```html
<lux-datepicker luxLabel="Datum" [formField]="form.termin" [luxReferenceControl]="timepicker" #datepicker />
<lux-timepicker luxLabel="Uhrzeit" [formField]="form.termin" [luxReferenceControl]="datepicker" #timepicker />
```

Mit Reactive Forms statt `[formField]` entsprechend `luxControlBinding`. Welche Variante passt, entscheidet der Nutzer: Getrennte Felder sind nötig, wenn erkennbar sein muss, ob eine Uhrzeit gewählt wurde.

- Grenzen aus Datum und Uhrzeit zusammen (z.B. "nicht vor dem 26.05.2029, 14:30") gibt es nicht mehr. Solche Stellen nicht selbst lösen, sondern dem Nutzer melden.
- Braucht das Backend einen echten Zeitpunkt (`Instant`, `OffsetDateTime`), rechnet die Anwendung mit `new Date(termin).toISOString()` bzw. `LuxUtil.toLocalDateTime(new Date(zeitpunkt))` um, **nicht** mit `toV21DateTime()`/`fromV21DateTime()`.

### Dialog-Aktionen

`lux-dialog-actions` setzt jetzt selbst einen Abstand von 16 px zwischen den Schaltflächen (`gap`).

- Eigene Margins, die nur den Abstand zwischen den Schaltflächen in `lux-dialog-actions` erzeugen (z.B. `lux-mr-space-4` oder `lux-ml-space-2`, nach dem Updater aus `lux-mr-4` bzw. `lux-ml-3`), entfernen. Sonst verdoppelt sich der Abstand.
- Hat die Aktionszeile ein eigenes Layout (eigene Styles, Flex-Klassen), nichts ändern, sondern dem Nutzer melden, dass er die mobile Ansicht prüfen sollte.

### Snackbar

Die LUX-Snackbar basiert nicht mehr auf `MatSnackBar`. Der Updater hat die Imports von `LuxSnackbarService`, `LuxSnackbarConfig` und `LuxSnackbarComponent` bereits auf den Entry Point `@ihk-gfi/lux-components/lux-snackbar` umgestellt.

- Fehlt `provideLuxSnackbar()` (siehe Bericht), in die Provider der Anwendung (_app.config.ts_) eintragen und aus `@ihk-gfi/lux-components/lux-snackbar` importieren. Ohne Argument zeigt die Snackbar wie bisher eine Nachricht. Mehr sichtbare Nachrichten (`provideLuxSnackbar({ maxVisible: 3 })`) nur, wenn der Nutzer das möchte.
- `onAction()` und `afterDismissed()` am Service entfallen. Die Aufrufe auf die `LuxSnackbarRef` umstellen, die `open()`, `openText()` und `openComponent()` liefern:

```typescript
// Bisher
this.snackbar.openText('Gespeichert', 5000, 'Rückgängig');
this.snackbar.onAction().subscribe(() => this.undo());

// Neu
this.snackbar
  .openText('Gespeichert', 5000, 'Rückgängig')
  .onAction()
  .subscribe(() => this.undo());
```

- Liegen Öffnen und Abonnieren in verschiedenen Methoden, die `LuxSnackbarRef` in einem Feld merken. `dismiss()` am Service schließt jetzt alle Nachrichten, eine einzelne schließt `ref.dismiss()`.
- Komponenten, die über `openComponent()` geöffnet werden: `inject(LUX_SNACKBAR_DATA)` statt `MAT_SNACK_BAR_DATA`, `LuxSnackbarRef` statt `MatSnackBarRef`, `LuxSnackbarDismiss` statt `MatSnackBarDismiss` (alle aus `@ihk-gfi/lux-components/lux-snackbar`). Stellen, an denen die Anwendung `MatSnackBar` selbst verwendet, nicht ändern.
- Eigene Styles mit Material-Selektoren (`.mat-mdc-snack-bar-container` usw.), die die LUX-Snackbar gestalten, auf `.lux-snackbar` umstellen. Ist unklar, ob der Style die LUX-Snackbar betrifft, dem Nutzer melden.

### Animationen

- Die Exporte `sideNavAnimation`, `sideNavOverlayAnimation` und `expansionAnim` entfallen. Verwendungen entfernen.
- Die LUX-Components brauchen `@angular/animations` nicht mehr. Wenn die Anwendung selbst keine Angular-Animationen (`trigger()`, `[@...]`) verwendet, können `provideAnimations()`, `provideAnimationsAsync()`, `provideNoopAnimations()`, `BrowserAnimationsModule` und `NoopAnimationsModule` entfernt werden, danach `npm uninstall @angular/animations`. Vorher den Nutzer fragen.
- In Specs mit Material-Overlays (z.B. `LuxDialogService`) die Material-Animationen bei Bedarf abschalten: `{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }`.
- `luxAfterExpansion` von `lux-card` wird jetzt nach dem Auf- und Zuklappen ausgelöst, bisher nie. Handler daran nicht ändern, aber dem Nutzer melden, damit er prüft, ob sie jetzt unerwünscht laufen.

### Entfernte Optionen

- `luxIconName` an `lux-card` hatte keine Wirkung. Der Updater hat es in `.html`-Dateien entfernt. In Inline-Templates (`template:` in `.ts`) entfernen.
- `alignIconWithLabel` in `ILuxStepperButtonConfig` und `LuxStepperLargeButtonInfo` entfernen.
- `luxColor` an `lux-slider` (und `lux-slider-ac`) entfällt, der Slider hat nur noch die Primary-Darstellung. Der Updater hat es in `.html`-Dateien entfernt. In Inline-Templates entfernen, ebenso den Typ `LuxSliderColor` (`LuxSliderAcColor`) und Variablen, die nur dafür da waren.
- Die Felder `luxButton`, `luxLink`, `luxLinkPlain`, `luxMenu`, `luxActionNav` und `luxActionNavAc` der `LuxTooltipDirective` entfallen. Zugriffe darauf (z.B. `tooltip.luxButton`) entfernen und stattdessen direkt die Komponente verwenden, auf der der Tooltip sitzt (z.B. per `viewChild()`). Unklare Fälle dem Nutzer melden.

### Default-Trigger von lux-menu

Ohne `<lux-menu-trigger>` ist der Trigger von `lux-menu` jetzt ein runder Icon-Button. `luxMenuLabel` ist nicht mehr sichtbar (nur noch Beschriftung für Screenreader), `luxMenuTriggerIconShowRight` ist ohne Wirkung.

- Für jede Fundstelle aus dem Bericht den Nutzer fragen, ob der Text sichtbar bleiben soll. Nur dann einen eigenen Trigger einbauen: `<lux-menu-trigger><lux-button [luxLabel]="…" [luxIconName]="…" [luxIconShowRight]="…" aria-haspopup="true" /></lux-menu-trigger>` als letztes Kind von `lux-menu`, mit den bisherigen Werten von `luxMenuLabel`, `luxMenuIconName` und `luxMenuTriggerIconShowRight`. Diese drei Attribute danach am `lux-menu` entfernen.
- Soll nur das Icon bleiben, `luxMenuTriggerIconShowRight` entfernen. `luxMenuLabel` darf als Beschriftung für Screenreader stehen bleiben.

### Default von luxOptionLabelProp

`luxOptionLabelProp` hat bei `lux-select` und `lux-radio` jetzt den Default `'label'` (bisher `''`).

- `lux-radio` mit `ng-template` **und** `luxOptionLabelProp` (siehe Bericht): Bisher hat `luxOptionLabelProp` das Template ignoriert, jetzt hat das Template Vorrang. Den Nutzer fragen, ob das Template entfallen soll (dann wird wieder das Label angezeigt) oder ob die Darstellung des Templates gewollt ist.
- Objekt-Optionen mit einem Property `label` zeigen jetzt auch ohne `luxOptionLabelProp` ihr Label. Nur anpassen, wenn ein Test deshalb fehlschlägt.

### Farben von lux-chips

`luxColor` an `lux-chip` und `lux-chip-group` hat den Typ `LuxChipColor` (`'primary' | 'accent' | 'warn' | 'neutral'`) statt `LuxThemePalette` und liefert ohne Farbe `'neutral'` statt `undefined`. `LuxFilterItem.color` hat den Typ `LuxChipColor | undefined`.

- Wo Chip-Farben oder `LuxFilterItem.color` als `LuxThemePalette` typisiert sind (siehe Bericht), auf `LuxChipColor` umstellen (Import aus `@ihk-gfi/lux-components`). `LuxThemePalette` an anderen Stellen (z.B. Buttons) nicht ändern.
- Abfragen wie `chip.luxColor() === undefined` auf `=== 'neutral'` umstellen.
- Die Klasse `lux-chip-color-default` hat der Updater bereits in `lux-chip-color-neutral` umbenannt.

### Ladezustand mit Skeleton

`lux-table` zeigt beim ersten Laden von Daten (z.B. `luxHttpDAO`) Skeleton-Platzhalter statt der Tabelle, `lux-master-detail` bei `luxMasterIsLoading` mit leerer Master-Liste Platzhalter statt des Spinners. Nur wenn Unit- oder E2E-Tests deshalb fehlschlagen: Die Tests auf das Ende des Ladens warten lassen, statt Zeilen bzw. den Spinner schon während des Ladens zu erwarten.

### Styling

Das Theme verwendet kaum noch `!important`.

- Die Klassen `lux-bold`, `lux-uppercase`, `lux-lowercase` und `lux-vertical-align-baseline` setzen sich nicht mehr gegen spezifischere Regeln durch. Nur wenn die Darstellung sich dadurch ändert, die eigene Regel spezifischer machen oder einen eigenen Style setzen.
- Eigenes `!important`, das nur LUX-Styles übersteuern sollte, ist oft nicht mehr nötig. Nur entfernen, wenn klar ist, dass es nichts anderes übersteuert. Im Zweifel stehen lassen und melden.
- Überschriften `h1` bis `h6` haben keine eigenen Margins mehr. In den Templates aus dem Bericht unter Überschriften 24 px Abstand setzen: im Flex- oder Grid-Container `lux-row-gap-6` (bzw. `lux-gap-6`), sonst `lux-mb-space-6` an der Überschrift. Keinen Abstand nach oben ergänzen; Abstände zwischen Abschnitten über den Container setzen. Eigene Styles, die die alten Margins zurücksetzen (z. B. `margin-top: 0` an Überschriften), sind überflüssig und können entfallen. Stellen, an denen das Layout ohne Sichtprüfung unklar ist, dem Nutzer melden statt zu raten.
- Die Abstandsklassen `lux-m-N`, `lux-m[t,b,l,r]-N`, `lux-p-N` und `lux-p[t,b,l,r]-N` (Stufen 0 bis 6, auch mit Breakpoint-Präfix wie `lt-md:`) sind deprecated. Der Updater hat sie in `.html`-, `.ts`-, `.scss`- und `.css`-Dateien bereits durch die Klassen der Spacing-Skala mit demselben Wert ersetzt. Zuordnung: 0 → `space-0`, 1 → `space-0-5`, 2 → `space-1`, 3 → `space-2`, 4 → `space-4`, 5 → `space-8`, 6 → `space-16` (z. B. `lux-mb-3` → `lux-mb-space-2`, `lt-md:lux-p-2` → `lt-md:lux-p-space-1`). Übrig sind nur die Stellen aus dem Bericht:
  - Zeilen, in denen Kurzform und Seitenklasse derselben Eigenschaft mit demselben Präfix zusammen stehen (z. B. `lux-p-3 lux-pt-0`). Bei den alten Klassen gewann wegen der Reihenfolge im CSS die Kurzform (Ausnahme: die rechte Seite, wenn ihre Stufe mindestens so groß ist wie die der Kurzform), bei den space-Klassen gewinnt immer die Seitenklasse. Das bisher sichtbare Ergebnis mit space-Klassen schreiben: Gewann die Kurzform, die Seitenklasse weglassen (`lux-p-3 lux-pt-0` → `lux-p-space-2`). Gewann die Seitenklasse, beide umstellen (`lux-m-2 lux-mr-4` → `lux-m-space-1 lux-mr-space-4`). Steht das Ergebnis vermutlich nicht so im Sinne des Entwicklers (die Seitenklasse war offensichtlich gewollt), dem Nutzer melden statt zu raten.
  - Zusammengesetzte Klassennamen (z. B. `'lux-mt-' + stufe` oder `lux-p-{{ n }}`): die Stufen der Werte nach der Zuordnung oben umrechnen und `lux-mt-space-` bzw. `lux-p-space-` verwenden.
  - Die Gap-Klassen (`lux-gap-N`, `lux-row-gap-N`, `lux-col-gap-N`) bleiben unverändert.

### Design-Tokens

Die CSS-Variablen des Themes heißen jetzt `--lux-primitive-*`, `--lux-base-*` und `--lux-component-*`. Die alten Namen `--lux-theme-*` und `--lux-z-*` sind deprecated (Aliase bis Version 23).

- Fundstellen von `--lux-theme-*` und `--lux-z-*` in eigenen `.scss`-, `.css`-, `.ts`- und `.html`-Dateien (siehe Bericht) auf die neuen Namen umstellen. Die Zuordnung steht in der Tabelle [Token-Umbenennung.csv](https://github.com/IHK-GfI/lux-components-workspace/blob/develop/projects/lux-components-theme/tokens/Token-Umbenennung.csv) (Spalten „Code alt“ und „Code neu“, sie ist nicht Teil des npm-Pakets).
- Wichtig bei Überschreibungen (eigene Werte für eine Variable): Button, Button-Toggle, Link, Divider, die Formulare, Messagebox, Textbox, Badge, Progress, Snackbar, Chips, Tabs, Breadcrumb, Menü, das Navigationsmenü von `lux-app-header-ac`, Card, Liste, Kacheln, Accordion, Dialog, Popup, Tooltip, Tabelle, App-Header, App-Footer, Datei-Upload, Stepper-Large und Paginator lesen nur noch die neuen Namen. Ein überschriebener alter Name wirkt dort nicht mehr. Überschreibungen deshalb auf den neuen Namen umstellen, nicht nur Lesezugriffe.
- Hat ein alter Name keinen neuen Namen (Art „Entfällt“) oder ist die Zuordnung unklar, die Stelle stehen lassen und dem Nutzer melden.
- Das SCSS-Mixin `lux-selected-mixin-reverse-ac` ist deprecated und gleich `lux-selected-mixin-ac`. Verwendungen auf `lux-selected-mixin-ac` umstellen.
- An `lux-tile` entfallen die Styles `.lux-tile-notification-icon`, `lux-notification-new` und `lux-notification-read` (Zähler und Notification sitzen jetzt als Badge oben rechts). Die farbige Linie unten ist ein Hintergrund statt `::before`. Eigene Styles dafür (auch `lux-tile mat-card::before`) nicht selbst umbauen, sondern dem Nutzer melden.

### Test-Utilities

Die Test-Utilities aus `@ihk-gfi/lux-components/test-utils` setzen Vitest voraus.

- Verwendet das Projekt noch Karma/Jasmine, stelle es hier **nicht** um, sondern weise darauf hin, dass die LUX-Test-Utilities ohne Vitest nicht funktionieren. Die Umstellung ist ein eigener Schritt: Im Update-Prompt „Update-Prompt-v22“ ist das Phase 3, Punkt 2. Ohne diesen Prompt fragst du, ob du die Tests nach dem Abarbeiten des Berichts umstellen sollst (`ng update @angular/cli --name migrate-karma-to-vitest`, danach `ng g @schematics/angular:refactor-jasmine-vitest --project <name>`).- `LuxTestHelper.wait()`, `click()` und `setInputValue()` sind asynchron:

```typescript
// Bisher
it('sollte klicken', fakeAsync(() => {
  LuxTestHelper.click(fixture, button);
  LuxTestHelper.wait(fixture);
}));

// Neu
it('sollte klicken', async () => {
  await LuxTestHelper.click(fixture, button);
  await LuxTestHelper.wait(fixture);
});
```

- `wait()` erkennt Fake-Timer von Vitest (`vi.useFakeTimers()`) selbst. Wer Fake-Timer verwendet, setzt sie in `afterEach` mit `vi.useRealTimers()` zurück.
- `LuxA11yTestHelper` verwendet `axe-core` direkt, `jasmine-axe` kann entfernt werden.
- Schlagen Tests ab Node 25 mit `Cannot read properties of undefined (reading 'getItem')` fehl, überdeckt das eingebaute `localStorage` von Node das von jsdom. Dann eine Setup-Datei anlegen (z.B. `src/test-setup.ts`) und unter `setupFiles` in der `test`-Konfiguration der _angular.json_ eintragen:

```typescript
// Ab Node 25: localStorage/sessionStorage von jsdom verwenden, falls Node sie überdeckt.
const jsdomWindow = (globalThis as any).jsdom?.window;
for (const name of ['localStorage', 'sessionStorage'] as const) {
  if ((globalThis as any)[name] === undefined && jsdomWindow?.[name]) {
    Object.defineProperty(globalThis, name, { value: jsdomWindow[name], configurable: true, writable: true });
  }
}
```

Gibt es schon eine Setup-Datei, den Code dort ergänzen. Alternativ können die Tests mit `NODE_OPTIONS=--no-experimental-webstorage` gestartet werden, das vorher mit dem Nutzer klären.
