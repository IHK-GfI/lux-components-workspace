# Update Guide 22

In diesem Update-Guide wird beschrieben, wie man die LUX-Components aktualisieren kann. Es handelt sich um inkrementelle Updates. Das heißt: Alle Updates müssen in der korrekten Reihenfolge (Beispiel: 22.0.0 -> 22.0.1 -> 22.1.0 -> 22.1.1 -> ...) ausgeführt werden. Es darf kein Update übersprungen werden, da jedes Update neben der Versionsaktualisierung in der `package.json` auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- [Update Guide 22](#update-guide-22)
  - [Änderungen](#änderungen)
  - [Local Storage](#local-storage)
    - [lux-theme](#lux-theme)
    - [lux-tour-hint](#lux-tour-hint)
    - [lux-table](#lux-table)
    - [lux-session-timer](#lux-session-timer)
  - [Versionen](#versionen)
    - [Version 22.0.0](#version-2200)
      - [Allgemein](#allgemein)
      - [Vor dem Update](#vor-dem-update)
      - [Veraltete Projekte](#veraltete-projekte)
      - [Breaking Changes](#breaking-changes)
        - [Komponenten ohne "-ac"](#komponenten-ohne--ac)
        - [Konfiguration](#konfiguration)
        - [Signal-Inputs und -Outputs](#signal-inputs-und--outputs)
        - [OnPush-Change-Detection](#onpush-change-detection)
        - [Formulare und Signal Forms](#formulare-und-signal-forms)
        - [Datums- und Zeitwerte ohne Zeitzone](#datums--und-zeitwerte-ohne-zeitzone)
          - [Weg 1 (empfohlen): Backend umstellen](#weg-1-empfohlen-backend-umstellen)
          - [Weg 2: Im Frontend umrechnen](#weg-2-im-frontend-umrechnen)
          - [Was Version 21.9.0 noch angenommen hat und Version 22 ablehnt](#was-version-2190-noch-angenommen-hat-und-version-22-ablehnt)
          - [Datetimepicker entfällt](#datetimepicker-entfällt)
          - [Geänderte und entfallene API](#geänderte-und-entfallene-api)
        - [Dialog-Aktionen](#dialog-aktionen)
        - [Snackbar](#snackbar)
        - [Animationen](#animationen)
        - [Dateigröße in MiB](#dateigröße-in-mib)
        - [Entfernte Optionen](#entfernte-optionen)
        - [Default-Trigger von lux-menu](#default-trigger-von-lux-menu)
        - [Default von luxOptionLabelProp](#default-von-luxoptionlabelprop)
        - [Farben von lux-chips](#farben-von-lux-chips)
        - [Ladezustand mit Skeleton](#ladezustand-mit-skeleton)
        - [Styling](#styling)
        - [Design-Tokens](#design-tokens)
        - [Test-Utilities](#test-utilities)
      - [Update](#update)
      - [Nach dem Update](#nach-dem-update)
      - [Troubleshooting](#troubleshooting)
      - [Ergänzung für JAST-Projekte](#ergänzung-für-jast-projekte)
      - [Weiterführende Verweise bei Interesse oder Problemen](#weiterführende-verweise-bei-interesse-oder-problemen)
      - [Fehlende Pakete bei "npm install"](#fehlende-pakete-bei-npm-install)

## Änderungen

**Wichtig!** Bitte alle Änderungen in der [CHANGELOG.md](https://github.com/IHK-GfI/lux-components-workspace/blob/main/projects/lux-components-lib/CHANGELOG.md) durchlesen.

## Local Storage

Folgende Komponenten nutzen den Local Storage des Browsers. Die verwendeten Keys müssen in der Einwilligung (siehe [lux-consent](lux‐consent-v22)) berücksichtigt werden.

### lux-theme

Das LUX-Theme nutzt den Local Storage, um zu speichern, welches Theme ausgewählt wurde.

|            |                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------- |
| Key        | "lux.app.theme.name"                                                                      |
| Key-Präfix | ---                                                                                       |
| Wert       | "green" oder "authentic"                                                                  |
| Beispiel   | lux.app.theme.name="authentic"                                                            |
| Auswirkung | Das Theme wird nicht gespeichert und die Anwendung startet immer mit dem authentic-Theme. |

### lux-tour-hint

Der LUX-Tour-Hinweis nutzt den Local Storage, um zu speichern, ob ein Hinweis nicht erneut angezeigt werden soll.

|            |                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Key        | Legt die Fachanwendung fest                                                                                                     |
| Key-Präfix | "[lux-tour-hint-dsa] "                                                                                                          |
| Wert       | boolean                                                                                                                         |
| Beispiel   | \[lux-tour-hint-dsa\] Hint_001=true                                                                                             |
| Auswirkung | Die Checkbox "Nicht wieder anzeigen" in den Hinweisen hat keine Auswirkung mehr und die Hinweise werden immer wieder angezeigt. |

### lux-table

Die LUX-Table nutzt den Local Storage, um zu speichern, welche Spalten ausgeblendet wurden, aber nur, wenn das Feature "Spalten ausblenden" (siehe Property "luxShowColumnSelector") verwendet wird.

|            |                                                                                                                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Key        | Legt die Fachanwendung fest                                                                                                                                                                                                                                                          |
| Key-Präfix | Wird von der Fachanwendung festgelegt über die Property "luxColumnStorageKey"                                                                                                                                                                                                        |
| Wert       | String-Array mit den Spalten-Ids                                                                                                                                                                                                                                                     |
| Beispiel   | lux-demo-table-example=\["name", "symbol"\]                                                                                                                                                                                                                                          |
| Auswirkung | Hat nur Auswirkungen, wenn die Tabelle das Feature "Spalten ausblenden" (siehe Property "luxShowColumnSelector") verwendet. Wenn der Local Storage nicht mehr verwendet werden darf, werden die ausgeblendeten Spalten nach jedem Neuladen der Tabellen-Komponente wieder angezeigt. |

### lux-session-timer

Der LUX-Session-Timer nutzt den Local Storage, um die berechnete Endzeit der aktuellen Session zu speichern.

|            |                                                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Key        | "lux-components-session-endtime" (kann über die Config-Property _sessionTimerConfig.localStorageKeyName_ angepasst werden)                                                             |
| Key-Präfix | ---                                                                                                                                                                                    |
| Wert       | Timestamp (Endzeit der Session in Millisekunden)                                                                                                                                       |
| Beispiel   | lux-components-session-endtime=1716390000000                                                                                                                                           |
| Auswirkung | Wenn der Local Storage nicht verwendet werden darf, kann der Session-Timer die verbleibende Sessiondauer nicht korrekt berechnen und die Anzeige der Restzeit funktioniert nicht mehr. |

## Versionen

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. Das heißt, alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **_es darf kein Update übersprungen werden_**, da jedes Update neben der Versionsaktualisierung in der `package.json` auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

### Version 22.0.0

#### Allgemein

Bitte zuerst die vollständige Anleitung lesen und danach mit dem Update beginnen. Das Update sollte auf einem separaten Branch durchgeführt werden und nicht direkt auf dem Develop-Branch.

#### Vor dem Update

1. **Wichtig!** Bitte alle Änderungen in der [CHANGELOG.md](https://github.com/IHK-GfI/lux-components-workspace/blob/main/projects/lux-components-lib/CHANGELOG.md) und die [Breaking Changes](#breaking-changes) durchlesen.
1. LUX-Components auf die letzte Version `21.x.x` (siehe [Version 21.x.x](update-guide-v21)) aktualisieren.
1. Node auf 22 (mindestens 22.22.3), 24 (mindestens 24.15.0, empfohlen) oder 26 aktualisieren. Node 20 wird von Angular 22 nicht mehr unterstützt (siehe auch [Ergänzung für JAST-Projekte](#ergänzung-für-jast-projekte)). Bei Node 26 bitte den Hinweis zu `localStorage` unter [Test-Utilities](#test-utilities) beachten.
1. `@jsverse/transloco` mindestens auf die Version `^8.3.0` aktualisieren. Ab dieser Version steht `TranslocoService.activeLang` als Signal zur Verfügung, damit übersetzte Texte der LUX-Components einem Sprachwechsel zur Laufzeit folgen. Wer die Sprache nicht über `lux-lang-select` wechselt, muss die Übersetzungen der neuen Sprache vor `setActiveLang()` laden (siehe [Voraussetzungen](Home-v22#voraussetzungen)).
1. Prüfen, ob das Projekt auf dem aktuellen Angular-Stand ist (Standalone, Application Builder, _app.config.ts_). Veraltete Projekte sollten vor oder im Zuge des Updates umgestellt werden (siehe [Veraltete Projekte](#veraltete-projekte)).

#### Veraltete Projekte

Der Update-Guide, die Doku der LUX-Components und der KI-Prompt setzen ein Projekt auf dem aktuellen Angular-Stand voraus. Der LUX-Components-Updater prüft deshalb, ob

- in der _angular.json_ für `build` der Application Builder `@angular/build:application` eingetragen ist (nicht `@angular-devkit/build-angular:browser` oder `:browser-esbuild`),
- die Anwendung Standalone verwendet, also keine `bootstrapModule()`-Aufrufe, keine `@NgModule`-Klassen und keine Komponenten mit `standalone: false` enthält (Specs ausgenommen),
- die Provider der Anwendung in der _src/app/app.config.ts_ liegen,
- die Dateien _src/polyfills.ts_ und _src/test.ts_ aus der Projektstruktur vor Angular 15 entfernt sind.

Trifft ein Punkt nicht zu, bricht der Updater nicht ab. Er gibt am Ende eine rot hervorgehobene Warnung „ACHTUNG: Das Projekt ist veraltet!“ aus und listet die Stellen in _lux-update-22-bericht.md_ ganz oben unter „Veraltetes Projekt“. Der KI-Prompt weist zu Beginn darauf hin und bietet die Umstellung Punkt für Punkt an.

Umstellung, jeweils mit `ng build` danach:

1. **Application Builder:** `ng update @angular/cli --name use-application-builder`. Der neue Builder schreibt in den Unterordner _browser_ des `outputPath`, Deploy-Skripte und Pipelines bitte anpassen. Danach kann `@angular-devkit/build-angular` aus der _package.json_ entfernt werden, falls es nicht mehr verwendet wird.
1. **Standalone:** `ng g @angular/core:standalone-migration` in drei Durchläufen: „Convert all components, directives and pipes to standalone“, „Remove unnecessary NgModule classes“ und „Bootstrap the application using standalone APIs“ (siehe [Angular-Doku](https://angular.dev/reference/migrations/standalone)).
1. **app.config.ts:** Die Migration schreibt die Provider in den Aufruf von `bootstrapApplication()` in der _main.ts_. Diese in die _src/app/app.config.ts_ verschieben:

   ```typescript
   // src/app/app.config.ts
   export const appConfig: ApplicationConfig = {
     providers: [provideRouter(routes), provideHttpClient(), provideLuxComponentsConfig(myConfiguration)]
   };

   // src/main.ts
   bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
   ```

1. **Alte Dateien:** Den Inhalt von _src/polyfills.ts_ (z.B. `zone.js`) unter `polyfills` in der _angular.json_ eintragen und die Datei entfernen. _src/test.ts_ braucht der Test-Builder nicht mehr. Verweise in _angular.json_ und _tsconfig\*.json_ ebenfalls entfernen.

#### Breaking Changes

##### Komponenten ohne "-ac"

Die Komponenten mit dem Suffix "-ac" wurden umbenannt: Selektor und Klassenname haben kein "-ac" bzw. "Ac" mehr (z.B. `lux-input` statt `lux-input-ac` und `LuxInputComponent` statt `LuxInputAcComponent`).
Die alten Selektoren und Klassennamen funktionieren weiterhin, sind aber **deprecated** und werden in einer zukünftigen Major-Version entfernt.

Betroffen sind:

- `lux-autocomplete`
- `lux-checkbox`
- `lux-checkbox-container`
- `lux-chips`, `lux-chip`, `lux-chip-group`
- `lux-datepicker`
- `lux-file-input`
- `lux-input`, `lux-input-prefix`, `lux-input-suffix`
- `lux-lookup-autocomplete`
- `lux-lookup-combobox`
- `lux-master-detail`, `lux-master-list`, `lux-master-header`, `lux-master-header-content`, `lux-master-footer`, `lux-detail-view`, `lux-detail-header`, `lux-detail-wrapper`
- `lux-radio`
- `lux-select`
- `lux-slider`
- `lux-textarea`
- `lux-toggle`

`lux-app-header-ac` und `lux-tile-ac` behalten ihren Namen, da es mit `lux-app-header` und `lux-tile` bereits eigenständige Komponenten gibt.

##### Konfiguration

Das `LuxComponentsConfigModule` entfällt. Die Konfiguration wird jetzt über die Provider-Funktion `provideLuxComponentsConfig` eingebunden (siehe [Config](config-v22)):

```typescript
// Bisher
providers: [importProvidersFrom(LuxComponentsConfigModule.forRoot(myConfiguration))];

// Neu
providers: [provideLuxComponentsConfig(myConfiguration)];
```

##### Signal-Inputs und -Outputs

Die Inputs und Outputs der LUX-Components wurden auf die Signal-APIs von Angular (`input()`, `model()` und `output()`) umgestellt. Für die Verwendung im Template ändert sich nichts.

Wird im TypeScript-Code über eine Komponentenreferenz (z.B. `viewChild()` oder `@ViewChild`) auf einen Input zugegriffen, muss der Wert jetzt als Funktion gelesen werden:

```typescript
// Bisher
const label = this.input.luxLabel;

// Neu
const label = this.input.luxLabel();
```

Inputs können nicht mehr per Zuweisung aus dem TypeScript-Code gesetzt werden. Die Werte bitte über das Template binden.

Wer einen Output programmatisch per `subscribe()` abonniert, erhält jetzt ein `OutputRefSubscription` (aus `@angular/core`) statt einer RxJS-`Subscription`.

Auch beim `LuxErrorStoreService` sind `error`, `config` und `lastErrors` jetzt Signals und werden als Funktion gelesen (z.B. `errorStore.error()`). Statt `errorStore.error = ...` wird `errorStore.setError(...)` aufgerufen.

##### OnPush-Change-Detection

Alle LUX-Komponenten verwenden jetzt `ChangeDetectionStrategy.OnPush`. Objekte und Arrays, die an einen Input gebunden sind, sollten deshalb nicht mehr direkt verändert werden (z.B. `this.options.push(...)` oder `this.config.label = ...`), da sich die Anzeige sonst ggf. nicht aktualisiert. Stattdessen immer eine neue Referenz zuweisen:

```typescript
// Bisher
this.options.push(newOption);

// Neu
this.options = [...this.options, newOption];
```

Die eigenen Komponenten der Anwendung müssen nicht auf OnPush umgestellt werden. Ab Angular 22 ist OnPush zwar der Standard, `ng update` fügt aber allen Komponenten `changeDetection: ChangeDetectionStrategy.Eager` hinzu, damit sie sich wie bisher verhalten. Diese Angabe bitte stehen lassen.

##### Formulare und Signal Forms

Die Form-Komponenten unterstützen jetzt [Angular Signal Forms](https://angular.dev/guide/forms/signals/overview) (`[formField]`) sowie das Two-Way-Binding über `[(value)]` bzw. bei Checkbox und Toggle über `[(checked)]`.
Die bisherigen Bindungen (`luxControlBinding`, `[(luxValue)]`, `[(luxChecked)]` und `[(luxSelected)]`) funktionieren weiterhin, sind aber als veraltet markiert und entfallen mit der nächsten Major-Version.

Beim Wechsel von `luxChecked` auf `checked` bitte den Typ beachten. `checked` erwartet ein `boolean`, `luxChecked` akzeptierte auch `undefined`. Ist das gebundene Feld optional (`boolean | undefined`), meldet der Compiler mit `strictTemplates` einen Fehler. Dann den Wert beim Lesen auf `false` setzen und das Two-Way-Binding aufteilen:

```html
<!-- Bisher -->
<lux-checkbox [(luxChecked)]="einstellung.aktiv" />

<!-- Neu, wenn einstellung.aktiv optional ist -->
<lux-checkbox [checked]="einstellung.aktiv ?? false" (checkedChange)="einstellung.aktiv = $event" />
```

Code, der eine Form-Komponente auf die Basisklasse `LuxFormComponentBase` typisiert, muss angepasst werden, da die Form-Komponenten nicht mehr von dieser Klasse erben. Die Basisklasse `LuxFormCheckableBaseClass` entfällt.

##### Datums- und Zeitwerte ohne Zeitzone

`lux-datepicker` und `lux-timepicker` speichern ihre Werte jetzt ohne Zeitzone. Bisher waren es UTC-Zeitpunkte.
Ein Tag oder eine Uhrzeit ist aber kein Zeitpunkt. Je nach Zeitzone konnte deshalb ein anderer Tag erscheinen, und an den Tagen der Zeitumstellung gab es Fehler.

| Verwendung                                     | Bis Version 21               | Ab Version 22        |
| ---------------------------------------------- | ---------------------------- | -------------------- |
| `lux-datepicker`                               | `"2029-05-26T00:00:00.000Z"` | `"2029-05-26"`       |
| `lux-timepicker`                               | `"1970-01-01T14:30:00.000Z"` | `"14:30"`            |
| Datepicker und Timepicker mit gemeinsamem Wert | `"2029-05-26T14:30:00.000Z"` | `"2029-05-26T14:30"` |

Die neuen Formate entsprechen Java `LocalDate`, `LocalTime` und `LocalDateTime` bzw. .NET `DateOnly` und `TimeOnly`.
Beim Einlesen sind Sekunden `:00` erlaubt (`"14:30:00"`), weil Java und .NET Uhrzeiten mit Sekunden ausgeben. Der Datepicker nimmt außerdem Mitternacht ohne Zeitzone an (`"2029-05-26T00:00:00"`).

Werte in einem anderen Format, auch im Format von Version 21, lehnen die Komponenten mit einem Validierungsfehler ab. Im Dev-Modus erscheint zusätzlich eine Warnung in der Konsole.

Für die Umstellung gibt es zwei Wege.

###### Weg 1 (empfohlen): Backend umstellen

Das Backend liefert und erwartet die neuen Formate. Java mit Jackson (bei Spring Boot ohne weitere Einstellungen):

```java
public class TerminDto {
  private LocalDate datum;
  private LocalTime beginn;
  private LocalDateTime erinnerung;
}
```

.NET mit System.Text.Json:

```csharp
public class TerminDto
{
    public DateOnly? Datum { get; set; }
    public TimeOnly? Beginn { get; set; }
}
```

Statt `LocalDate` & Co. kann das Backend auch einfache Strings verwenden, z.B. wenn es die Werte nur speichert und durchreicht. Entscheidend ist nur das Format im JSON.
Die Datumstypen sind trotzdem die bessere Wahl, weil das Backend ungültige Werte (z.B. `"2029-02-30"`) dann selbst ablehnt und mit den Werten rechnen kann.

Jackson und System.Text.Json lesen Uhrzeiten auch ohne Sekunden (`"14:30"`). Ein OpenAPI-Validator mit `format: time` kann `"14:30"` dagegen ablehnen, weil RFC 3339 Sekunden verlangt.
Welcher Typ zu welcher Komponente passt und warum Werte wie `LocalDateTime.now()` vorher auf Minuten gekürzt werden müssen, steht beim [LUX-Timepicker](lux‐timepicker-v22#zusatzinformationen).

Bestehende Daten werden so umgerechnet:

- Datumswerte, die LUX gespeichert hat (`...T00:00:00.000Z`): der UTC-Tag.
- Werte von Timepicker und Datetimepicker: die UTC-Werte, weil diese Komponenten die UTC-Uhrzeit angezeigt haben.
- Lokale Mitternacht, die die Anwendung selbst erzeugt hat (z.B. `...T22:00:00.000Z`): der Tag in `Europe/Berlin`.
- Datumswerte, die zwischen 21.5.0 und 21.8.0 gespeichert wurden, auf einen Versatz von einem Tag prüfen (siehe [Version 21.5.0](update-guide-v21#version-2150)).

###### Weg 2: Im Frontend umrechnen

Kann das Backend nicht sofort umgestellt werden, rechnet die Anwendung beim Laden und Speichern um. Dafür gibt es in `LuxUtil` Funktionen für beide Richtungen (siehe [Util](util-v22#datums--und-zeitwerte-ohne-zeitzone)):

```ts
export class TerminService {
  private readonly http = inject(HttpClient);

  loadTermin(id: string): Observable<TerminDto> {
    return this.http.get<TerminDto>(`/api/termine/${id}`).pipe(
      map((termin) => ({
        ...termin,
        datum: LuxUtil.fromV21Date(termin.datum),
        beginn: LuxUtil.fromV21Time(termin.beginn)
      }))
    );
  }

  saveTermin(id: string, termin: TerminDto): Observable<void> {
    return this.http.put<void>(`/api/termine/${id}`, {
      ...termin,
      datum: LuxUtil.toV21Date(termin.datum),
      beginn: LuxUtil.toV21Time(termin.beginn)
    });
  }
}
```

Die Funktionen nehmen nur genau das Format von Version 21 an. Einen Wert, der nicht passt, geben sie unverändert zurück. Die Komponente zeigt ihn dann als Fehler an, und im Dev-Modus warnt die Konsole. So fällt ein vergessenes Feld oder ein falsch gespeicherter Wert sofort auf.
Bei Uhrzeiten ignoriert `fromV21Time()` den Datumsteil, und `toV21Time()` gibt immer `1970-01-01` aus. Der Timepicker hat den Datumsteil bisher erhalten.

###### Was Version 21.9.0 noch angenommen hat und Version 22 ablehnt

| Wert                                                | Beispiel                                                               | Ersatz                      |
| --------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------- |
| Format von Version 21                               | `"2029-05-26T00:00:00.000Z"`, `"1970-01-01T14:30:00.000Z"`             | Weg 1 oder 2                |
| Datum mit einer Uhrzeit ungleich 00:00 (Datepicker) | `"2027-03-13T23:30:00"`                                                | reines Datum `"2027-03-13"` |
| Lokale Mitternacht                                  | `"2027-03-12T23:00:00.000Z"` aus `new Date(2027, 2, 13).toISOString()` | reines Datum `"2027-03-13"` |
| Zeitpunkt mit Uhrzeit (Datepicker)                  | `"2020-05-28T14:15:00.000Z"`                                           | reines Datum `"2020-05-28"` |
| ISO-String mit Offset                               | `"2027-03-13T10:00:00+01:00"`                                          | reines Datum `"2027-03-13"` |
| Date-Objekt                                         | `new Date(2027, 2, 13)`                                                | `LuxUtil.toLocalDate(date)` |
| Date-Objekt (Timepicker)                            | `new Date(2027, 2, 13, 14, 30)`                                        | `LuxUtil.toLocalTime(date)` |
| Uhrzeit mit Sekunden ungleich 00                    | `"14:30:15"`                                                           | `"14:30"`                   |
| Uhrzeit mit einstelliger Stunde                     | `"8:30"`                                                               | `"08:30"`                   |

###### Datetimepicker entfällt

`lux-datetimepicker` (auch `lux-datetimepicker-ac`) entfällt. Für Datum und Uhrzeit gibt es zwei Wege mit `lux-datepicker` und `lux-timepicker` (siehe [LUX-Timepicker](lux‐timepicker-v22#5-datum-und-uhrzeit)):

- **Getrennte Werte:** Datepicker und Timepicker haben jeweils ein eigenes Feld (`"2029-05-26"` und `"14:30"`). Zusammengeführt wird bei Bedarf mit `LuxUtil.combineDateTime()`. Dieser Weg ist nötig, wenn erkennbar sein muss, ob eine Uhrzeit gewählt wurde.
- **Gemeinsamer Wert:** Beide teilen sich ein Feld mit `"2029-05-26T14:30"` und werden über `luxReferenceControl` verknüpft. Das entspricht dem bisherigen Wert des Datetimepickers. Werte im Format von Version 21 (`"2029-05-26T14:30:00.000Z"`) rechnet `LuxUtil.fromV21DateTime()` um.

```html
<lux-datepicker luxLabel="Datum" [formField]="terminForm.termin" [luxReferenceControl]="timepicker" #datepicker />
<lux-timepicker luxLabel="Uhrzeit" [formField]="terminForm.termin" [luxReferenceControl]="datepicker" #timepicker />
```

Der gemeinsame Wert ist eine lokale Zeit und kein Zeitpunkt. Datepicker und Timepicker nehmen bewusst keine Zeitpunkte an:
`"2029-05-26T12:30:00Z"` ist das Format von Version 21 und meinte dort meist die angezeigte Uhrzeit (12:30). Als Zeitpunkt gelesen, würden bestehende Anwendungen ohne jeden Fehler eine um ein bis zwei Stunden verschobene Uhrzeit anzeigen.
Außerdem kennt nur die Anwendung die gemeinte Zeitzone und weiß, wie sie mit der Zeitumstellung und mit Sekunden umgehen will.
Die Anwendung rechnet deshalb beim Laden und Speichern selbst um.

Braucht das Backend einen echten Zeitpunkt (z.B. Java `Instant` oder `OffsetDateTime`), rechnet die Anwendung mit der Zeitzone des Nutzers um:

```ts
// In Deutschland ergibt "2029-05-26T14:30" den Zeitpunkt "2029-05-26T12:30:00.000Z"
const zeitpunkt = new Date(termin).toISOString();
```

Dafür eignet sich `LuxUtil.toV21DateTime()` nicht. Die Funktion übernimmt die Uhrzeit unverändert (`"2029-05-26T14:30:00.000Z"`), weil sie das Format von Version 21 erzeugt.

Umgekehrt rechnet die Anwendung einen Zeitpunkt aus dem Backend vor der Anzeige in die Zeitzone des Nutzers um:

```ts
// In Deutschland ergibt "2029-05-26T12:30:00Z" den Wert "2029-05-26T14:30"
const termin = LuxUtil.toLocalDateTime(new Date(zeitpunkt));
```

Dafür eignet sich `LuxUtil.fromV21DateTime()` nicht. Die Funktion übernimmt die UTC-Uhrzeit unverändert (`"2029-05-26T12:30"`), weil sie das Format von Version 21 liest.
Ein vollständiges Beispiel und Hinweise zu Sekunden, Zeitumstellung und einer festen Zeitzone stehen beim [LUX-Timepicker](lux‐timepicker-v22#7-zeitpunkte-aus-dem-backend).

`luxMinDate` und `luxMaxDate` des Datetimepickers konnten auch eine Uhrzeit enthalten (`"02.02.2000, 14:30"`). Das gibt es bei `lux-datepicker` und `lux-timepicker` nicht mehr: `luxMinDate` und `luxMaxDate` prüfen nur den Tag, `luxMinTime` und `luxMaxTime` nur die Uhrzeit, und zwar an jedem Tag. Eine Grenze wie "nicht vor dem 26.05.2029, 14:30" setzt die Anwendung selbst um, entweder mit einer Uhrzeit-Grenze abhängig vom gewählten Tag oder mit einem eigenen Validator (siehe [LUX-Timepicker](lux‐timepicker-v22#6-grenzen-aus-datum-und-uhrzeit)).

###### Geänderte und entfallene API

| Bisher                                                                                                                               | Ab Version 22                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `luxMinDate`, `luxMaxDate`, `luxStartDate` als ISO-String oder `dd.MM.yyyy`                                                          | nur `"yyyy-MM-dd"`                                                                                                                   |
| `luxMinTime`, `luxMaxTime` auch als ISO-String oder mit einstelliger Stunde (`8:00`)                                                 | nur `"HH:mm"` mit zweistelliger Stunde (`"08:00"`)                                                                                   |
| `luxCustomFilter` bzw. `LuxDateFilterFn` mit `(date: Date \| null) => boolean`                                                       | `(date: string) => boolean`, Wochentag über `LuxUtil.getDayOfWeek(date)`                                                             |
| Texteingabe in allen Formaten unabhängig von der Sprache (`25/09/2026` wurde als MM/dd gelesen), zweistellige Jahre                  | Reihenfolge nach der aktiven Sprache, Jahr vierstellig                                                                               |
| Fehlerdaten von `matDatepickerMin`/`-Max` und `matTimepickerMin`/`-Max` mit `Date`-Objekten                                          | Strings, z.B. `{ min: '2029-05-01', actual: '2029-04-30' }`                                                                          |
| `LuxReferenceControl` mit `lastValue` und `formControl`, `lastValue` an Datepicker und Timepicker                                    | `LuxReferenceControl` mit `luxReferenceControl` und `luxDefaultTime`, `lastValue` entfällt                                           |
| `updateOn: 'blur'` beim gemeinsamen Wert von Datepicker und Timepicker                                                               | nicht mehr nötig                                                                                                                     |
| `LuxTimepickerComponent.onTimeOptionSelected()`                                                                                      | entfällt, eine Auswahl läuft über `(valueChange)`                                                                                    |
| `LuxDatepickerAdapter` (`LuxDatepickerAcAdapter`), `LuxTimepickerAdapter`, `LuxDatetimepickerAdapter` (`LuxDateTimePickerAcAdapter`) | nicht mehr exportiert                                                                                                                |
| `LuxUtil.parseISO8601AsUTC()`, `LuxUtil.isISO8601WithoutTimezone()`, `LuxUtil.ISO_8601_FULL`                                         | entfallen, für Werte ohne Zeitzone gibt es `LuxUtil.isLocalDate()` usw. (siehe [Util](util-v22#datums--und-zeitwerte-ohne-zeitzone)) |
| `LuxUtil.newDateWithoutTime()`                                                                                                       | `LuxUtil.todayAsLocalDate()` bzw. `LuxUtil.toLocalDate(date)`                                                                        |
| Übersetzungen `luxc.datetimepicker.*`                                                                                                | entfallen                                                                                                                            |

`luxMinDate`, `luxMaxDate`, `luxMinTime` und `luxMaxTime` in einem anderen Format werden ignoriert, die Grenze gilt dann nicht. Das fällt nur im Dev-Modus über eine Warnung in der Konsole auf, deshalb sollten diese Werte beim Update geprüft werden.

Neu sind die Signal-Forms-Validatoren `luxDateValue()`, `luxTimeValue()` und `luxDateTimeValue()`. Sie prüfen Format und Grenzen auch im Signal Form, denn einen Wert im falschen Format oder außerhalb der Grenzen können die Komponenten dort nicht selbst ungültig machen. Eine ungültige Texteingabe melden sie dagegen selbst an das Feld.

##### Dialog-Aktionen

`lux-dialog-actions` ist jetzt ein Flex-Container, der die Schaltflächen zentriert, umbricht und per `gap` einen Abstand von 16px zwischen ihnen setzt. Eigene Margins zwischen den Schaltflächen (z.B. `class="lux-mr-space-4"`, vor dem Updater `lux-mr-4`) bitte entfernen, sonst verdoppelt sich der Abstand. Eigene Klassen am Element (z.B. `lux-gap-2`) haben weiterhin Vorrang.
Auf kleinen Bildschirmen (kleiner als `md`) stehen die Schaltflächen immer untereinander und nutzen die volle Breite, der Abstand zum Inhalt beträgt dort 16px (sonst 24px). Die Aktionszeile selbst hat kein Padding und keine Mindesthöhe mehr, unter den Schaltflächen bleibt nur das Padding des Dialogs von 24px. Anwendungen mit eigenem Layout der Aktionszeile sollten die mobile Ansicht prüfen (siehe [lux-dialog](lux‐dialog-v22)).

##### Snackbar

Die Snackbar basiert nicht mehr auf `MatSnackBar` und kann mehrere Nachrichten gleichzeitig anzeigen (siehe [lux-snackbar](lux‐snackbar-v22)).

- `LuxSnackbarService`, `LuxSnackbarConfig` und `LuxSnackbarComponent` liegen im neuen Entry Point `@ihk-gfi/lux-components/lux-snackbar`. Der Updater stellt die Importe in `.ts`-Dateien automatisch um.
- `provideLuxSnackbar()` in der _app.config.ts_ registrieren. Ohne den Provider funktioniert der `LuxSnackbarService` mit einer sichtbaren Nachricht, `lux-stepper-large` zeigt seine Meldung "Schritt unvollständig" dann aber nicht als Snackbar an.
- `onAction()` und `afterDismissed()` am Service entfallen. `open()`, `openText()` und `openComponent()` liefern stattdessen eine `LuxSnackbarRef` je Nachricht mit `onAction()`, `afterDismissed()` und `dismiss()`. `dismiss()` am Service schließt alle Nachrichten.
- Komponenten für `openComponent()` injizieren `LUX_SNACKBAR_DATA` und `LuxSnackbarRef` statt `MAT_SNACK_BAR_DATA` und `MatSnackBarRef`. `afterDismissed()` liefert `LuxSnackbarDismiss` statt `MatSnackBarDismiss`.
- Eigene Styles für die Snackbar verwenden `.lux-snackbar`. Das Theme nutzt die Material-Selektoren (z.B. `.mat-mdc-snack-bar-container`) nicht mehr.

```typescript
// Bisher
import { LuxSnackbarService } from '@ihk-gfi/lux-components';

this.snackbar.openText('Gespeichert', 5000, 'Rückgängig');
this.snackbar.onAction().subscribe(() => this.undo());

// Neu
import { LuxSnackbarService } from '@ihk-gfi/lux-components/lux-snackbar';

this.snackbar
  .openText('Gespeichert', 5000, 'Rückgängig')
  .onAction()
  .subscribe(() => this.undo());
```

##### Animationen

Die LUX-Components verwenden `@angular/animations` nicht mehr, sondern CSS-Transitions und `animate.enter`/`animate.leave`. Betroffen sind das Auf- und Zuklappen von `lux-card`, die `lux-side-nav` und der Lade-Spinner von `lux-master-detail`. Die Animationen berücksichtigen jetzt `prefers-reduced-motion`.

- Die Exporte `sideNavAnimation`, `sideNavOverlayAnimation` und `expansionAnim` entfallen.
- `provideAnimations()` bzw. `provideNoopAnimations()` werden für die LUX-Components nicht mehr benötigt (siehe [Nach dem Update](#nach-dem-update)).
- In Unit-Tests ist `provideNoopAnimations()` bzw. `NoopAnimationsModule` für die LUX-Components nicht mehr nötig. Specs, die Material-Overlays öffnen (z.B. über `LuxDialogService`), können die Material-Animationen mit `{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }` abschalten.
- `luxAfterExpansion` von `lux-card` wird jetzt wie dokumentiert nach dem Auf- und Zuklappen ausgelöst. Bisher wurde das Event nie ausgelöst. Beim ersten Rendern einer initial aufgeklappten Karte bleibt es aus.

##### Dateigröße in MiB

Bei `lux-file-input`, `lux-file-list` und `lux-file-upload` heißt der Input `luxMaxSizeMB` jetzt `luxMaxSizeMiB`. Der Wert bleibt gleich, denn er wurde schon bisher in MiB (1 MiB = 1.048.576 Byte) gerechnet.

```html
<!-- Bisher -->
<lux-file-input [luxMaxSizeMB]="5" />

<!-- Neu -->
<lux-file-input [luxMaxSizeMiB]="5" />
```

Wer die Texte `luxc.file.upload.error_message.max_file_size` oder `luxc.form-file-base.error_message.max_file_size` selbst übersetzt, muss die Platzhalter umbenennen: `{{maxSizeMB}}` in `{{maxSizeMiB}}` und `{{fileSizeInMB}}` in `{{fileSizeInMiB}}`.

##### Entfernte Optionen

Folgende Optionen hatten keine Wirkung und entfallen:

- `luxIconName` von `lux-card`
- `alignIconWithLabel` in `ILuxStepperButtonConfig` (`lux-stepper`) und `LuxStepperLargeButtonInfo` (`lux-stepper-large`)
- `luxColor` von `lux-slider` (und `lux-slider-ac`) mit dem Typ `LuxSliderColor` (`LuxSliderAcColor`). Der Slider hat nur noch die Primary-Darstellung, das Theme hat die Spur schon bisher fest in Primary gezeichnet. Der Updater entfernt das Attribut in HTML-Templates.

Außerdem entfallen bei der `LuxTooltipDirective` (`luxTooltip`) die öffentlichen Felder `luxButton`, `luxLink`, `luxLinkPlain`, `luxMenu`, `luxActionNav` und `luxActionNavAc`. Sie waren nur für die interne Anmeldung des Tooltips an der jeweiligen Komponente gedacht. Der Tooltip meldet sich jetzt nur noch bei der Komponente an, auf der er selbst sitzt (z.B. `<lux-button luxTooltip="...">`), und nicht mehr bei umgebenden Komponenten. Ein Tooltip an einem Menüeintrag ändert dadurch nicht mehr den Tooltip am Auslöser des Menüs.

##### Default-Trigger von lux-menu

Ohne eigenen Trigger (`<lux-menu-trigger>`) zeigt `lux-menu` einen runden Icon-Button (wie `lux-button` mit `luxIconButton`). Bisher war es ein Text-Button mit Label und Icon.

- `luxMenuLabel` ist nicht mehr sichtbar. Es dient nur noch als Beschriftung für Screenreader, wenn `luxAriaMenuTriggerLabel` nicht gesetzt ist.
- `luxMenuTriggerIconShowRight` hat keine Wirkung mehr und ist **deprecated**.
- Ohne `luxMenuIconName` (oder mit `luxMenuIconName=""`) zeigt der Trigger das Standard-Icon `lux-interface-setting-menu-1`.

Soll der Text sichtbar bleiben (z.B. ein Auswahl-Button „IHK“ mit Pfeil), den Trigger selbst setzen. Der Updater meldet die Stellen mit `luxMenuLabel` und `luxMenuTriggerIconShowRight` im Bericht, ändert sie aber nicht.

```html
<!-- Bisher -->
<lux-menu luxMenuLabel="IHK" luxMenuIconName="lux-interface-arrows-button-down" [luxMenuTriggerIconShowRight]="true">
  <lux-menu-item luxLabel="IHK 101" />
</lux-menu>

<!-- Neu -->
<lux-menu>
  <lux-menu-item luxLabel="IHK 101" />
  <lux-menu-trigger>
    <lux-button luxLabel="IHK" luxIconName="lux-interface-arrows-button-down" [luxIconShowRight]="true" aria-haspopup="true" />
  </lux-menu-trigger>
</lux-menu>
```

##### Default von luxOptionLabelProp

`luxOptionLabelProp` hat jetzt bei `lux-select` und `lux-radio` wie bei `lux-autocomplete` den Default `'label'` (bisher `''`). Objekt-Optionen mit einem Property `label` zeigen damit auch ohne `luxOptionLabelProp` ihr Label statt „[object Object]“. String-Optionen und Objekte ohne `label` werden wie bisher dargestellt.

Bei `lux-radio` hat ein `ng-template` jetzt immer Vorrang, wie bei `lux-select`. Bisher hat ein gesetztes `luxOptionLabelProp` das Template ignoriert. Wer beides setzt und das Label sehen möchte, entfernt das Template.

##### Farben von lux-chips

`luxColor` an `lux-chip` und `lux-chip-group` hat den neuen Typ `LuxChipColor` (`'primary' | 'accent' | 'warn' | 'neutral'`) statt `LuxThemePalette`. Ohne Farbe oder mit einem unbekannten Wert liefert `luxColor()` jetzt `'neutral'` statt `undefined`. `LuxFilterItem.color` hat den Typ `LuxChipColor | undefined`.

- Eigener Code, der Chip-Farben als `LuxThemePalette` typisiert oder `luxColor()` auf `undefined` prüft, muss auf `LuxChipColor` bzw. `'neutral'` umgestellt werden.
- Die CSS-Klasse `lux-chip-color-default` heißt `lux-chip-color-neutral`. Der Updater benennt sie in `.html`-, `.ts`-, `.scss`- und `.css`-Dateien um.

Die geänderte Darstellung der Chips steht unter [Design-Tokens](#design-tokens).

##### Ladezustand mit Skeleton

Mehrere Komponenten zeigen beim Laden jetzt Skeleton-Platzhalter (siehe [lux-skeleton](lux‐skeleton-v22)):

- `lux-table` ersetzt die Tabelle beim ersten Laden von Daten (z.B. über `luxHttpDAO`, auch nach einem Wechsel des DAOs) durch Platzhalter für Kopf, Zeilen und Fuß, auch der Paginator erscheint als Skeleton. Die Tabelle ist in dieser Zeit ausgeblendet, der Container hat `aria-busy="true"`. Beim Blättern, Sortieren und Filtern bleibt die Tabelle wie bisher sichtbar (siehe [lux-table](lux‐table-v22)).
- `lux-master-detail` zeigt bei `luxMasterIsLoading` mit noch leerer Master-Liste Platzhalter statt des Spinners. Beim Nachladen in eine gefüllte Liste bleibt es beim Spinner (siehe [lux-master-detail](lux‐master‐detail-v22)).
- Neu ist der Input `luxLoading` an [lux-select](lux‐select-v22), [lux-chips](lux‐chips-v22), [lux-lookup-autocomplete](lux‐lookup‐autocomplete-v22), [lux-lookup-combobox](lux‐lookup‐combobox-v22), [lux-list](lux‐list-v22) und [lux-paginator](lux‐paginator-v22).

Eigene Unit- und E2E-Tests, die während des ersten Ladens einer `lux-table` Zeilen oder bei leerer Master-Liste den Spinner erwarten, müssen auf das Ende des Ladens warten.

##### Styling

Das Theme verwendet `!important` nur noch, wo es Inline-Styles übersteuern muss, und bei den Klassen `lux-display-none-important` und `lux-hidden-important`. Eigene Styles der Anwendung setzen sich dadurch meist ohne `!important` durch. Umgekehrt setzen sich die Hilfsklassen `lux-bold`, `lux-uppercase`, `lux-lowercase` und `lux-vertical-align-baseline` nicht mehr gegen spezifischere Regeln durch. Das Gleiche gilt für die Fokus-, Hover- und Auswahl-Styles und die CSS-Variablen `--lux-theme-outline-dark` und `--lux-theme-outline-bright`.

Die Templates der LUX-Components enthalten keine statischen `style`-Attribute mehr, damit sie auch mit einer strikten Content Security Policy (`style-src` ohne `'unsafe-inline'`) funktionieren. Die Styles von `lux-select`, `lux-error-page` und `lux-app-header` liegen dafür jetzt im Theme. Die LUX-Components 22 deshalb nur zusammen mit dem LUX-Theme 22 verwenden.

Die irrtümlich erzeugte Klasse `lux-flex-col-revers` entfällt, auch mit Breakpoint-Präfix. Stattdessen `lux-flex-col-reverse` verwenden (siehe [Layout-Klassen](NewLayoutClasses-v22)).

**Überschriften ohne Margins:** `h1` bis `h6` haben keine eigenen Außenabstände mehr, der Abstand gehört zum Layout. Das betrifft alle Seiten der Anwendung und auch Überschriften in LUX-Komponenten. Außerdem haben `h1` bis `h6` und `.lux-h1` bis `.lux-h6` die Zeilenhöhe 1.5 (150 %) und bis Breakpoint `sm` (959 px) kleinere Größen für h1 bis h3 (28, 22 und 18 px statt 32, 24 und 20 px).

- Empfehlung: 24 px unter einer Überschrift, kein Abstand nach oben. Im Flex- oder Grid-Container als Gap (`lux-row-gap-6` bzw. `lux-gap-6`), sonst an der Überschrift mit der neuen Klasse `lux-mb-space-6` (siehe [Layout-Klassen](NewLayoutClasses-v22), Abschnitt „Margin und Padding über die Spacing-Skala“). Die bisherigen Klassen `lux-mb-0` bis `lux-mb-6` sind Zweierpotenzen (0 bis 64 px), keine davon ergibt 24 px.
- Abstand zwischen Abschnitten (bisher durch den oberen Margin der Überschrift) ebenfalls über den Container setzen, z. B. `lux-row-gap-8` (32 px).
- Bisherige Werte zur Orientierung: oben 1,2 em bei `h1` bis `h4` (38,4 px bei h1, 28,8 px bei h2, 24 px bei h3, 19,2 px bei h4) und 2 em bei `h5` (28 px) und `h6` (24 px), unten 0,8 rem (12,8 px). Wer das alte Aussehen braucht, setzt diese Werte im eigenen Style.

**Abstandsklassen auf der Spacing-Skala:** Die Margin- und Padding-Klassen `lux-m-N`, `lux-m[t,b,l,r]-N`, `lux-p-N` und `lux-p[t,b,l,r]-N` (Stufen 0 bis 6, Zweierpotenzen von 0 bis 64 px), auch mit Breakpoint-Präfix, sind **deprecated** und entfallen mit Version 23. Sie wirken in Version 22 unverändert. Nachfolger sind die Klassen `lux-m*-space-N` und `lux-p*-space-N` der Spacing-Skala (Faktor × 4 px, siehe [Layout-Klassen](NewLayoutClasses-v22), Abschnitt „Margin und Padding über die Spacing-Skala“) mit demselben Wert: 0 → `space-0`, 1 → `space-0-5`, 2 → `space-1`, 3 → `space-2`, 4 → `space-4`, 5 → `space-8`, 6 → `space-16` (z. B. `lux-mb-3` → `lux-mb-space-2`, `lt-md:lux-p-2` → `lt-md:lux-p-space-1`).

- Der Updater ersetzt die Klassen in `.html`-, `.ts`-, `.scss`- und `.css`-Dateien automatisch.
- Ausnahme: Zeilen, in denen Kurzform und Seitenklasse derselben Eigenschaft mit demselben Präfix zusammen stehen (z. B. `lux-p-3 lux-pt-0`). Bei den alten Klassen gewann wegen der Reihenfolge im CSS meist die Kurzform, bei den space-Klassen gewinnt die Seitenklasse. Diese Zeilen bleiben unverändert und stehen im Bericht. Beim Umstellen das gewünschte Ergebnis direkt schreiben, z. B. `lux-p-space-2` statt `lux-p-3 lux-pt-0`, wenn oben bisher 8 px Abstand zu sehen waren.
- Zusammengesetzte Klassennamen (z. B. `'lux-mt-' + stufe`) erkennt der Updater nicht, sie müssen von Hand umgestellt werden.
- Die Templates der LUX-Komponenten verwenden nur noch die neuen Klassen, das Aussehen bleibt gleich. Eigene Specs und Styles, die eine solche Klasse an einer LUX-Komponente abfragen, müssen angepasst werden (z.B. trägt `lux-radio` jetzt `lux-pb-space-2` statt `lux-pb-3`).

##### Design-Tokens

Die CSS-Variablen des Themes haben neue Namen nach dem Schema `--lux-{primitive|base|component}-…`. Die Zuordnung alter zu neuer Namen steht in der Tabelle [`Token-Umbenennung.csv`](https://github.com/IHK-GfI/lux-components-workspace/blob/develop/projects/lux-components-theme/tokens/Token-Umbenennung.csv) (Spalten „Code alt“ und „Code neu“), eine Übersicht in der README des Themes. Die bisherigen Namen `--lux-theme-*` und `--lux-z-*` bleiben bis Version 23 als Aliase erhalten und sind **deprecated**.

- **Überschreibungen in der Anwendung auf die neuen Namen umstellen.** Die Komponenten Button, Button-Toggle, Link, Divider, die Formulare (Input bis Slider, Optionen, Datepicker, Lookup), Messagebox, Textbox, Badge, Progress, Spinner, Snackbar, Chips, Tabs, Breadcrumb, Menü, das Navigationsmenü von `lux-app-header-ac`, Card, Liste, Kacheln, Accordion, Dialog, Popup, Tooltip, Tabelle, App-Header, App-Footer, Datei-Upload, Stepper-Large und Paginator lesen nur noch die neuen Namen `--lux-component-*`. Eine Überschreibung eines alten Namens (z.B. `--lux-theme-button-flat-primary-container-color` oder `--lux-theme-form-min-height`) wirkt bei diesen Komponenten nicht mehr. Das gilt auch für die Utility-Klassen `.lux-bg-header`, `.lux-bg-footer`, `.lux-app-header-bg` und `.lux-app-footer-bg`. Der Updater meldet alte Namen in `.scss`-, `.css`-, `.ts`- und `.html`-Dateien im Bericht.
- **Alte Namen ohne Alias:** Weicht der Wert des neuen Namens vom alten ab oder gibt es keinen Nachfolger (z.B. `--lux-theme-accent-color`, `--lux-theme-card-outline-color`, `--lux-focus-state-layer-color`), ist der alte Name kein Alias. Er behält bis Version 23 seinen bisherigen Wert und ist **deprecated**, die Komponenten lesen ihn aber nicht mehr. Welcher neue Name passt, steht in der Tabelle `Token-Umbenennung.csv`.
- **Werte, die sich ändern (Figma führt):**
  - Rot in Authentic `#c00013` statt `#ba1a1a` (Buttons der Farbe `warn`, Fehlerrahmen der Formulare, Messagebox, Textbox, Badge)
  - Formularfelder: Höhe 48 px (Green 51 px) statt 50 px (Green 44 px), dense 40 px (Green 43 px) statt 38 px (Green 34 px). Die Zeilen der Auswahllisten sind so hoch wie ein Feld (Green 51 px statt 48 px).
  - Formulare in Green: Rahmen `#003366` statt grau, Platzhalter grün, Fehlerfarbe `#ad000f` statt `#ec2125`, Readonly-Fläche `#f4f0ef` statt `#eff3f6`
  - Formularfelder: Innenabstand seitlich 16 px statt 8 px (dense 12 px), 12 px zwischen Eingabetext und Buttons, Präfix und Suffix (bisher schlossen Präfix und Suffix ohne Abstand an, eigene Abstände wie `&nbsp;` oder `lux-mr-*` am Präfix bzw. Suffix können entfallen), Präfix und Suffix vertikal zentriert, Icons im Feld 20 px (dense 16 px), im dense-Modus 2 px zwischen Label, Feld und Hinweis. Label, Hinweis und Fehlermeldung beginnen in Authentic bündig mit dem Rahmen (bisher 8 px eingerückt). Die Textarea hat die Zeilenhöhe des Eingabetexts (24 px, Green 27 px), mehrzeiliger Text steht dadurch etwas weiter auseinander. Der Editor von `lux-quill` hat denselben Innenabstand wie die Textarea (oben und unten 11 px, dense 7 px, seitlich 16 px bzw. 12 px statt 8 px). Deaktivierte Felder haben einen helleren Rahmen (Authentic `#e5e2e1`, Green `#eff3f6`).
  - Divider in Authentic `#e5e2e1` statt `#003366` mit 10 %, Link-Plain in Authentic unterstrichen
  - Textbox: Fläche statt Verlauf, Titel mit Schriftgewicht 500, in Green größere Schrift (18 und 22 px)
  - Progress: Grün `#56bd66` statt `#198939`, Orange `#fc791f` statt `#c55500`; der Ring des Spinners ist in allen Farben gleich
  - Badge in Green: Rot `#ad000f`, Gelb `#fdc600`, Text auf Grün `#003366`; muted Hellblau über die Palette `lightblue`
  - Messagebox: Rot in Authentic `#c00013` statt `#ad000f`, in Green Gelb `#fdc600` und Text auf Grün `#003366`, Text der weißen Messagebox `#003366` statt `#1c1b1b`
  - Snackbar: Radius 4 px statt 8 px
  - Button-Toggle in Green: Höhe 45 px, Radius 18 px, Schrift 22 px wie der Button
  - Slider: Spur `primary-50` mit 24 % Deckkraft
  - Green: Die Überschriften-Schrift ist der Stack `Korb, "Blogger Sans", Helvetica, Arial, sans-serif`. Ohne eingebundene Schrift Korb zeigen Überschriften und Tabs jetzt Blogger Sans statt Source Sans Pro.
  - Fokus-Schicht der Auswahllisten und der Buttons 10 % statt 12 %
  - `lux-menu`: Einträge mit 16 px Abstand statt 12 px, in Green 51 px hoch
  - Lösch-Button im Eingabefeld in Authentic `#1c1b1b` (Farbe des Iconbuttons) statt Primary, Warn-Einträge in `lux-menu` im neuen Rot
  - Chips (`lux-chips`): Pillenform statt 20 px Radius, Warn in Authentic `#c00013` statt `#ad000f`, Text auf Accent in Green `#003366`. Chips ohne Farbe (neu auch `luxColor="neutral"`) sind weiß mit Rahmen und dunklem Text `#1c1b1b` statt transparent mit `#605e5e`. Zwischen Text und Lösch-Icon liegen 12 px statt 14 px. Deaktivierte Chips zeigen Text und Lösch-Icon in der Disabled-Farbe ohne zusätzliche Deckkraft und haben keine Fläche (Neutral bleibt weiß). Die Chip-Farben lesen nur noch Base Tokens, Überschreibungen von `--lux-theme-custom-red` und `--lux-theme-custom-on-green` wirken an Chips nicht mehr. Neuer Typ von `luxColor` und umbenannte CSS-Klasse siehe [Farben von lux-chips](#farben-von-lux-chips).
  - `lux-menu` in Green: Einträge 18 px, Untertitel 16 px in `#003366`, Sektionsüberschriften 18 px in `#335c85`, Buttons im erweiterten Menü 16 px
  - `lux-menu`: Die Buttons im erweiterten Menü folgen dem Standard-Button `lux-button`: in Green 45 px hoch mit Radius 18 px, in Authentic unverändert (die Nav-Items von `lux-app-header-ac` bleiben 36 px). Einträge im Panel haben kein vertikales Padding mehr (im großen Panel 12 px), Label und Untertitel sind einzeilig und werden mit Auslassungszeichen gekürzt. Im großen Panel (`luxMenuPanelLarge`) stehen Label und Untertitel ohne `<br>` in einem Container `.lux-menu-item-text`.
  - `lux-app-header-ac`: Runde Buttons im Header sind in Green 45 px breit (bisher 36 px), Labels der Nav-Items in Green 18 px
  - Breadcrumb: in Green auf dem Desktop 18 px statt 16 px, mobil in Authentic 14 px statt 16 px, Abstand der Einträge 8 px statt 9 px, Abstand unten auf dem Desktop Authentic 0 und Green 40 px statt 36 px
  - Tabs: Textabstand auf sehr kleinen Bildschirmen 32 px statt 30 px, Labels in Green mit Schriftgewicht 500 statt 600, Trennlinie und Rahmen in Green `#003366` mit 10 % statt `#e5e2e1`
  - Icon-Buttons (`luxIconButton`) in Green: Hover und Fokus in `#003366` wie die übrigen Buttons statt `#e3ebf5`
  - Card, Listeneintrag und `lux-tile-ac`: Die Verläufe (`--lux-base-gradient-*`) entfallen, Hover und Fokus legen eine Zustandsfläche über die Füllung
  - Card: Abstand zwischen Header, Inhalt und Aktionen 24 px statt 20 px, Rahmen in Authentic `#e5e2e1`, in Green `#003366` mit 10 % statt 20 %
  - Listeneintrag (`lux-list-item`): Auswahl mit 1 px Rahmen (Green `#247929`) statt 2 px `#003366` mit Verlauf, Radius der Card (Green 16 px statt 4 px)
  - Listenauswahl (`lux-list-select`): Rahmen und Radius der Card (Green `#003366` mit 10 % und 16 px), Größe `xsmall` mit 12 px statt 16 px Padding oben und unten
  - `lux-tile-ac`: flache Fläche statt Verlauf, Rahmen 1 px mit Schatten, Padding 20 px statt 16 px, 4 px statt 12 px zwischen Titel und Untertitel
  - Accordion und Aria-Accordion: Zustandsfläche bei Hover und Fokus des Kopfs, Symbol in der Primärfarbe (Authentic `#003366` statt `#1c1b1b`), Kopffarben in Green `primary` `#ecf1ff` (bisher weiß), `accent` `#e4f1e4`, `warn` `#ffdad6`. Aria-Accordion in Green eckig statt 14 px Radius, Symbol 16 px, das Minus dreht sich nicht mehr
  - Dialog: Schatten `--lux-base-elevation-level-3` (bisher keiner), Abstand der Aktionen zum Inhalt 24 px, mobil 16 px (siehe [Dialog-Aktionen](#dialog-aktionen))
  - Popup: Schatten (bisher keiner), in Green Text 16 px und Titel 18 px statt 14 und 16 px
  - Tooltip in Green: Radius 8 px statt 14 px, Text 16 px statt 14 px
  - Tabelle: Kopf 56 px statt 44 px hoch, Fußzeile ebenfalls 56 px mit vertikal zentriertem Inhalt (bisher mit Auswahlspalte 65 bzw. 68 px), in Green Zellen 18 px statt 16 px in `#003366` und Radius 14 px statt 4 px, Auswahlspalte 128 px statt 110 px breit, ausgewählte Zeilen in Authentic `#3a5f94` mit 16 %, Linie unter dem Kopf auch ohne Streifenmuster
  - App-Footer: Padding 8 px oben und unten und 24 px seitlich, mobil 4 px (bisher 16 px bzw. 8 px). Das Template setzt die Klassen `lux-p-3` und `lt-md:lux-p-2` nicht mehr
  - `lux-app-header-ac`: Nav-Bar in Green `#e3ebf5` statt weiß, Abstand der Aktionen und der Nav-Items 16 px
  - Stepper-Large: Abstände 32 px statt 30 px, 16 px zwischen Zahl bzw. Icon und Label, Rahmen in Green `#003366` mit 10 % statt `#e5e2e1`
  - Datei-Upload: Drop-Zone als Fläche statt Verlauf, neues Padding der Einträge und des Fehlerkastens, Radien in Green 4 px statt 14 px, Schrift in Green 18 px statt 16 px
  - Paginator (auch in `lux-table`, `lux-list-select` und `lux-message-box`): Das Select für die Seitengröße ist eine Box mit dem Rahmen der Formularfelder (`formFieldAppearance: 'outline'` statt `'fill'`), 40 px hoch, Schrift 12 px, Labels und Icons in Green `#003366`
  - `lux-quill`: Der Platzhalter hat die Farbe der Formular-Platzhalter und ist nicht mehr kursiv
- **Entfallene Variablen:** `--lux-theme-badge-white`, `--lux-theme-badge-on-white`, `--lux-theme-form-control-buffer`, `--lux-theme-panel-option-min-height` und `--lux-theme-panel-option-padding` wurden nirgends gelesen. `--lux-theme-menu-panel-option-min-height` und `--lux-theme-menu-panel-option-padding` entfallen, weil die Menüzeile der Optionszeile folgt. `--lux-theme-form-control-textarea-padding` und `--lux-theme-form-control-textarea-dense-padding` entfallen, weil sich der Innenabstand von `lux-textarea` und `lux-quill` aus Feldhöhe und Zeilenhöhe ergibt. `--lux-theme-tile-ac-hover-bg-color` und `--lux-theme-tile-ac-hover-border-color` entfallen mit dem Verlauf von `lux-tile-ac`. Die mit 22.0.0 neuen Variablen der Snackbar heißen `--lux-component-snackbar-width` und `--lux-component-snackbar-border-radius` (statt `--lux-theme-snackbar-…`).
- **Mixins und Klassen:** Das SCSS-Mixin `lux-selected-mixin-reverse-ac` ist jetzt gleich `lux-selected-mixin-ac` und **deprecated**. Für Hover- und Fokusflächen gibt es das neue Mixin `lux-state-layer` (`_luxfocus.scss`). An `lux-tile` entfallen die Styles `.lux-tile-notification-icon`, `lux-notification-new` und `lux-notification-read`: Zähler und Notification sitzen wie bei `lux-tile-ac` als Badge auf der rechten oberen Ecke. Die farbige Linie unten an `lux-tile` ist jetzt ein Hintergrund statt `::before`. Eigene Überschreibungen von `lux-tile mat-card::before` bitte prüfen.

##### Test-Utilities

Die Test-Utilities aus `@ihk-gfi/lux-components/test-utils` setzen jetzt [Vitest](https://angular.dev/guide/testing) voraus. Jasmine und Karma werden nicht mehr unterstützt, die Abhängigkeit `jasmine-axe` entfällt.

- `LuxTestHelper.wait()`, `LuxTestHelper.click()` und `LuxTestHelper.setInputValue()` sind jetzt asynchron und müssen mit `await` aufgerufen werden. `fakeAsync()` und `tick()` werden nicht mehr benötigt. `wait()` erkennt Fake-Timer von Vitest (`vi.useFakeTimers()`) selbst.
- `LuxA11yTestHelper` verwendet `axe-core` direkt.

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

Ab Node 25 gibt es ein eingebautes globales `localStorage`, das ohne die Option `--localstorage-file` `undefined` liefert. Vitest übernimmt dann den Speicher von jsdom nicht, und Tests mit LUX-Komponenten, die `localStorage` verwenden (z.B. `lux-tour-hint`, `lux-app-header-ac` mit Session-Timer), schlagen mit `Cannot read properties of undefined (reading 'getItem')` fehl. Abhilfe ist eine Datei, die über `setupFiles` in der `test`-Konfiguration der _angular.json_ eingebunden wird:

```typescript
// Ab Node 25: localStorage/sessionStorage von jsdom verwenden, falls Node sie überdeckt.
const jsdomWindow = (globalThis as any).jsdom?.window;
for (const name of ['localStorage', 'sessionStorage'] as const) {
  if ((globalThis as any)[name] === undefined && jsdomWindow?.[name]) {
    Object.defineProperty(globalThis, name, { value: jsdomWindow[name], configurable: true, writable: true });
  }
}
```

Alternativ können die Tests mit `NODE_OPTIONS=--no-experimental-webstorage` gestartet werden. Unter Node 22 und 24 ist nichts zu tun.

#### Update

Wir empfehlen dringend, das Update von einem KI-Assistenten durchführen zu lassen (z.B. Claude Sonnet 5.5 oder besser - Stand 15.12.2026). Dazu kann der [KI-Prompt für das Update](Update-Prompt-v22) kopiert und beim KI-Assistenten eingefügt werden. Der Assistent führt die folgenden Schritte aus und stellt bei Bedarf Rückfragen. Alternativ können die Schritte auch manuell ausgeführt werden.

1. Node 24 (mindestens 24.15.0) installieren, siehe [Vor dem Update](#vor-dem-update).

1. `npm install -g @angular/cli@22`

1. Die Datei _package-lock.json_ löschen.

1. `ng update @angular/cli@22 @angular/core@22 @angular/material@22 angular-eslint@22 --force --allow-dirty`

   Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).

   Bei der Frage nach den optionalen Migrationen nur `use-application-builder` auswählen (ist vorausgewählt), `migrate-karma-to-vitest` nicht. Wer Karma verwendet, kann die Tests später mit `ng update @angular/cli --name migrate-karma-to-vitest` auf Vitest umstellen. Die [Test-Utilities](#test-utilities) der LUX-Components setzen Vitest voraus.

1. `npm install @ihk-gfi/lux-components-update@22 --save-dev --force`

   Die _NPM_-Warnungen in der Console können ignoriert werden.

1. `ng g @ihk-gfi/lux-components-update:update-22.0.0`

   Der Updater prüft Node, Angular und die LUX-Version und stellt automatisch um:
   - die Versionen von `@ihk-gfi/lux-components` und `@ihk-gfi/lux-components-theme` (22.0.0), `@jsverse/transloco` (mindestens `^8.3.0`) und, falls vorhanden, `ngx-cookie-service` (`^22.0.0`) und `marked` (`^18.0.0`)
   - `luxMaxSizeMB` in `luxMaxSizeMiB` und die Platzhalter in eigenen Übersetzungen (siehe [Dateigröße in MiB](#dateigröße-in-mib))
   - `lux-flex-col-revers` in `lux-flex-col-reverse`
   - `lux-chip-color-default` in `lux-chip-color-neutral` (siehe [Farben von lux-chips](#farben-von-lux-chips))
   - die Abstandsklassen `lux-m*-N` und `lux-p*-N` in die Klassen der Spacing-Skala `lux-m*-space-N` und `lux-p*-space-N` (siehe [Styling](#styling))
   - `importProvidersFrom([LuxComponentsConfigModule.forRoot(...)])` in `provideLuxComponentsConfig(...)` (siehe [Konfiguration](#konfiguration))
   - `luxIconName` an `lux-card` und `luxColor` an `lux-slider` werden in HTML-Templates entfernt (siehe [Entfernte Optionen](#entfernte-optionen))
   - die Importe von `LuxSnackbarService`, `LuxSnackbarConfig` und `LuxSnackbarComponent` auf `@ihk-gfi/lux-components/lux-snackbar` (siehe [Snackbar](#snackbar))

   Alle übrigen Stellen schreibt er in die Datei _lux-update-22-bericht.md_ im Projekt, sortiert nach den Abschnitten unter [Breaking Changes](#breaking-changes). Außerdem legt er den KI-Prompt _.github/prompts/lux-update-22.prompt.md_ an.

   Ist das Projekt veraltet (siehe [Veraltete Projekte](#veraltete-projekte)), warnt der Updater am Ende deutlich und führt die Stellen im Bericht ganz oben auf.

1. Die Datei _package-lock.json_ und den Ordner _node_modules_ löschen.

1. `npm install`

   Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).

1. Die Stellen aus _lux-update-22-bericht.md_ und die übrigen [Breaking Changes](#breaking-changes) im eigenen Code umsetzen. Viele Änderungen (z.B. bei [Signal-Inputs](#signal-inputs-und--outputs)) zeigen erst der Build und die Tests.

   Dabei kann ein KI-Assistent helfen: Der Prompt _.github/prompts/lux-update-22.prompt.md_ enthält die Regeln aus diesem Guide und arbeitet den Bericht ab. In VS Code mit GitHub Copilot im Chat `/lux-update-22` eingeben, bei anderen Assistenten die Datei als Anweisung übergeben. Der Prompt fragt vor fachlichen Entscheidungen nach, z.B. welcher Weg für die [Datums- und Zeitwerte](#datums--und-zeitwerte-ohne-zeitzone) gilt. Die Änderungen bitte trotzdem prüfen.

   Den Bericht und den Prompt danach löschen.

1. Fertig!

#### Nach dem Update

- Falls es eigene Abhängigkeiten im Projekt gibt, die nicht über den LUX-Components-Updater aktualisiert wurden, sollten diese jetzt ebenfalls aktualisiert werden.
- Falls die Anwendung `@angular/animations` selbst nicht verwendet, können `provideAnimations()` bzw. `provideNoopAnimations()` und das Paket entfernt werden (`npm uninstall @angular/animations`). Der LUX-Components-Updater entfernt sie nicht automatisch (siehe [Animationen](#animationen)).
- Einen Smoketest (build, lint und test) ausführen:

  `npm run smoketest`

- Anwendung vollständig testen.
- Fertig!

#### Troubleshooting

- Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).
- Wenn sich die Anzeige einer LUX-Komponente nach einer Änderung nicht aktualisiert, wurde vermutlich ein gebundenes Objekt oder Array direkt verändert (siehe [OnPush-Change-Detection](#onpush-change-detection)).

#### Ergänzung für JAST-Projekte

- Falls eine neue Node-Version installiert wurde, muss diese auch in die zentralen Builds eingetragen werden.<br>
  Das heißt, in der _pipeline.yaml_ muss z.B. auf _node:24-alpine_, _node-java-alpine:node24-java21_ und _node-chromium:node-24_ umgestellt werden.

#### Weiterführende Verweise bei Interesse oder Problemen

- [Angular Update Guide von v21 nach v22](https://angular.dev/update-guide?v=21.0-22.0&l=3)
- [Angular Signal Forms](https://angular.dev/guide/forms/signals/overview)

#### Fehlende Pakete bei "npm install"

Am Ende führen die Angular-Updateskripte ("ng update") automatisch ein "npm install" aus. Sollte dabei der Fehler auftreten, dass ein Paket nicht gefunden wird, sind folgende Schritte notwendig:

`npm cache clean --force`

`npm install`

Jetzt kann man mit dem Update fortfahren.

**Hinweis**: _Wenn beispielsweise ein Nexus verwendet wird, kann es vorkommen, dass beim ersten Versuch gemeldet wird, das Paket sei nicht gefunden worden. Im Hintergrund wird das Paket jedoch in den Nexus geladen. Leider speichert der lokale NPM-Cache diese erste (negative) Antwort für etwa 24 Stunden zwischen, sodass weitere Anfragen ebenfalls fehlschlagen. Deshalb ist es wichtig, in diesem Fall den lokalen NPM-Cache zu leeren._
