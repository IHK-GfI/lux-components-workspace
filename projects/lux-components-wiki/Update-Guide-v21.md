# Update Guide 21

In diesem Update-Guide wird beschrieben, wie man die LUX-Components aktualisieren kann. Es handelt sich um inkrementelle Updates. Das heißt: Alle Updates müssen in der korrekten Reihenfolge (Beispiel: 21.0.0 -> 21.0.1 -> 21.1.0 -> 21.1.1 -> ...) ausgeführt werden. Es darf kein Update übersprungen werden, da jedes Update neben der Versionsaktualisierung in der `package.json` auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- [Update Guide 21](#update-guide-21)
  - [Änderungen](#änderungen)
  - [Local Storage](#local-storage)
    - [lux-theme](#lux-theme)
    - [lux-tour-hint](#lux-tour-hint)
    - [lux-table](#lux-table)
    - [lux-session-timer](#lux-session-timer)
  - [Versionen](#versionen)
    - [Version 21.12.0](#version-21120)
    - [Version 21.11.0](#version-21110)
    - [Version 21.10.0](#version-21100)
    - [Version 21.9.0](#version-2190)
    - [Version 21.8.0](#version-2180)
    - [Version 21.7.0](#version-2170)
    - [Version 21.6.0](#version-2160)
    - [Version 21.5.0](#version-2150)
    - [Version 21.4.0](#version-2140)
      - [WICHTIG! - Die Einwilligung (Consent) muss ggf. ergänzt werden](#wichtig---die-einwilligung-consent-muss-ggf-ergänzt-werden)
    - [Version 21.3.1](#version-2131)
    - [Version 21.3.0](#version-2130)
    - [Version 21.2.0](#version-2120)
    - [Version 21.1.0](#version-2110)
    - [Version 21.0.0](#version-2100)
      - [Allgemein](#allgemein)
      - [Vor dem Update](#vor-dem-update)
      - [Update](#update)
      - [Nach dem Update](#nach-dem-update)
      - [Troubleshooting](#troubleshooting)
      - [Ergänzung für JAST-Projekte](#ergänzung-für-jast-projekte)
      - [Weiterführende Verweise bei Interesse oder Problemen](#weiterführende-verweise-bei-interesse-oder-problemen)
      - [Fehlende Pakete bei "npm install"](#fehlende-pakete-bei-npm-install)

## Änderungen

**Wichtig!** Bitte alle Änderungen in der [CHANGELOG.md](https://github.com/IHK-GfI/lux-components-workspace/blob/main/projects/lux-components-lib/CHANGELOG.md) durchlesen.

## Local Storage

Folgende Komponenten nutzen den Local Storage des Browsers, wenn in der [Config](config-v21) die Property _useLocalStorageForComponentsAllowed_ gesetzt ist.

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

### Version 21.12.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.12.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.11.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.11.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.10.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Hinweis (lux-table mit `luxHttpDAO`)**: Startet die Tabelle einen neuen Request (Sortieren, Blättern, Filtern oder neues `luxHttpDAO`), wird ein noch laufender Request jetzt abgebrochen (Unsubscribe). Nur der neueste Request liefert Daten, und die Tabelle bleibt gesperrt, bis er abgeschlossen ist. Bisher liefen alle Requests weiter und die zuletzt eintreffende Antwort setzte die Daten, auch wenn sie veraltet war. Eine Codeänderung ist nicht nötig. Zu prüfen sind DAOs, deren `loadData()`-Observable Seiteneffekte hat (z.B. Caching oder Logging per `tap`) oder nicht abschließt (z.B. dauerhafte Streams): Diese laufen für überholte Requests nicht mehr weiter.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.10.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.9.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Hinweis (Datums- und Zeitkomponenten)**: Die Verarbeitung von Datumswerten wurde korrigiert (siehe auch [Version 21.5.0](#version-2150)). Dadurch kann sich die Anzeige einzelner Werte ändern:

- `lux-datepicker-ac`: Der Datepicker zeigt jetzt in jeder Zeitzone genau den gespeicherten Tag an (westlich von UTC war es bisher der Vortag). Welcher Tag mit einem übergebenen Wert gemeint ist, wird so bestimmt:
  - Datum ohne Zeitzone (z.B. `2027-03-13`, `13.03.2027`, `2027-03-13T00:00:00`) oder mit Offset (z.B. `2027-03-13T10:00:00+01:00`): der geschriebene Tag.
  - UTC-Zeitpunkt (`...Z`) oder `Date`-Objekt genau auf UTC-Mitternacht (z.B. `2027-03-13T00:00:00.000Z`, so speichert der Datepicker selbst): der UTC-Tag.
  - UTC-Zeitpunkt oder `Date`-Objekt mit anderer Uhrzeit (z.B. `new Date(2027, 2, 13)`): wie bis Version 21.4.0 der lokale Tag des Nutzers.
  - In Kombination mit einem `lux-timepicker` (`luxReferenceControl`) gilt unverändert der UTC-Zeitpunkt.
- `lux-datepicker-ac`: Ein eigener Filter (`luxCustomFilter`) erhält jeden Tag als UTC-Mitternacht. Damit er in jeder Zeitzone den richtigen Tag prüft, müssen die UTC-Methoden verwendet werden (z.B. `getUTCDay()` statt `getDay()`).
- `lux-datetimepicker-ac` und `lux-timepicker`: Uhrzeiten an den Tagen der Zeitumstellung werden jetzt korrekt angezeigt und gespeichert. Im Datetimepicker wird ein als `Date`-Objekt gesetzter Wert jetzt formatiert angezeigt, und `luxMinDate`, `luxMaxDate` sowie `luxStartDate` werden im Kalender auch westlich von UTC am richtigen Tag berücksichtigt.
- Lookups: Die Gültigkeit von Einträgen (`gueltigkeitVon`/`gueltigkeitBis`) wird jetzt anhand des lokalen Tages geprüft. Bisher galt kurz nach Mitternacht noch der Vortag.

**Hinweis (Pflichtfeld-Stern, betrifft Updates von 21.6.0 bis 21.8.0)**: Seit Version 21.6.0 fehlten bei Formularkomponenten in Reactive Forms der Stern (`*`) hinter dem Label sowie die Attribute `required` und `aria-required`, wenn `Validators.required` nicht direkt am FormControl hing, sondern in einem zusammengesetzten Validator steckte (Issue #318). Betroffen waren z.B. `Validators.compose([Validators.required, ...])`, eigene Validatoren, die `Validators.required` aufrufen, und bedingte Validatoren. Die Validierung selbst hat weiterhin funktioniert. Ab Version 21.9.0 erkennen die LUX-Components `required` auch in diesen Fällen wieder. Bei bedingten Validatoren folgt der Stern der Bedingung, sobald `updateValueAndValidity()` am FormControl aufgerufen wird. Eine Codeänderung ist nicht nötig. Nach dem Update bitte Folgendes beachten:

- Die betroffenen Felder zeigen wieder den Stern und werden von Screenreadern wieder als Pflichtfeld vorgelesen. Automatisierte Tests (z.B. E2E-Tests oder Screenshot-Vergleiche), die auf den Stand seit 21.6.0 abgestimmt sind, müssen ggf. angepasst werden.
- Um `required` zu erkennen, führen die LUX-Components die Validatoren eines FormControls zusätzlich mit dem Wert `null` und ohne Zugriff auf die FormGroup aus. Validatoren sollten deshalb mit `null` umgehen können und keine Seiteneffekte haben (z.B. Werte in der Komponente setzen). Wirft ein Validator bei `null` einen Fehler, wird `required` für dieses Feld nicht erkannt.
- Nicht erkannt wird `required` weiterhin bei asynchronen Validatoren und bei Bedingungen, die über `control.parent` auf andere Felder zugreifen. In diesen Fällen `Validators.required` direkt setzen bzw. entfernen:

  ```typescript
  const firma = this.form.get('firma')!;
  if (selbststaendig) {
    firma.addValidators(Validators.required);
  } else {
    firma.removeValidators(Validators.required);
  }
  firma.updateValueAndValidity();
  ```

**Hinweis**: Die `lux-card` verwendet auf `.lux-card-content` jetzt `overflow: clip` statt `overflow-y: hidden`, damit `luxStickyHeader` (siehe [lux-panel](lux‐panel-v21) / [lux-accordion](lux‐accordion-v21)) auch innerhalb einer `lux-card` funktioniert. Beide Werte schneiden überstehenden Inhalt ab, aber nur `hidden` erzeugt einen Scroll-Container — und genau dieser hat die Sticky-Positionierung innerhalb der Card ausgehebelt.

Zu großer Inhalt wird optisch weiterhin genauso abgeschnitten wie bisher. Da `clip` aber keinen Scroll-Container mehr erzeugt, ist abgeschnittener Inhalt jetzt auf **beiden** Achsen endgültig unerreichbar. Beides sollte nach dem Update geprüft werden:

- **Zu hoher Inhalt**: `overflow-y: hidden` zeigte zwar keine Scrollleiste, war aber programmatisch scrollbar — Browser konnten fokussierte Elemente automatisch in den sichtbaren Bereich scrollen, und `scrollIntoView()` funktionierte. Mit `clip` entfällt das. Betroffen sind nur höhenbegrenzte Cards, deren Inhalt höher als die Card ist (z.B. gleich hohe Cards einer Reihe oder die Detail-Card im `lux-master-detail-ac`).
- **Zu breiter Inhalt**: Bisher galt neben `overflow-y: hidden` automatisch `overflow-x: auto`, überbreiter Inhalt war also innerhalb der Card horizontal scrollbar. Jetzt wird er stattdessen am Card-Rand abgeschnitten. Ein Scroll-Container innerhalb der Card ist technisch nicht mit `luxStickyHeader` vereinbar, deshalb ist diese Änderung im Standardverhalten nicht vermeidbar.
- Für `pre`-Elemente ist das Überlaufen bereits im Theme gelöst: Sie erhalten `overflow-x: auto` und scrollen dadurch in sich selbst. Die `lux-table` bringt mit `.lux-table-content` ebenfalls einen eigenen Scroll-Container mit und ist nicht betroffen.
- **`pre`-Elemente in einer `lux-card` benötigen zusätzlich `tabindex="0"`.** Das Theme erzeugt den Scroll-Container, das für die Tastaturbedienung nötige `tabindex` lässt sich aber nur im Markup setzen. Ohne es ist der scrollbare Bereich nur mit der Maus bedienbar (Verstoß gegen WCAG 2.1.1, von Prüfwerkzeugen als "scrollable-region-focusable" gemeldet):

  ```html
  <pre tabindex="0">{{ daten | json }}</pre>
  ```

- Eigene überbreite Inhalte können auf demselben Weg behandelt werden (`overflow-x: auto` am überbreiten Element selbst — dann ebenfalls mit `tabindex="0"`, sofern das Element keinen fokussierbaren Inhalt enthält) oder mit `overflow-wrap: break-word` bzw. der Utility-Klasse `.lux-overflow-wrap-break-word` umbrechend gemacht werden.

**Wichtig (Barrierefreiheit)**: Abgeschnittener Inhalt ist — anders als scrollbarer Inhalt — für Tastaturnutzer nicht mehr erreichbar. Enthält eine `lux-card` fokussierbare Elemente, die über den sichtbaren Bereich der Card hinausragen, kann der Browser diese beim Fokussieren nicht mehr in den sichtbaren Bereich scrollen. Betroffene Cards sollten deshalb entweder so angepasst werden, dass ihr Inhalt in die Card passt (siehe Punkte oben), oder mit der Klasse `lux-card-scroll-content` vom Clipping ausgenommen werden:

```html
<lux-card class="lux-card-scroll-content" luxTitle="Beispiel"> ... </lux-card>
```

Der Card-Inhalt ist damit wie bisher innerhalb der Card scrollbar. Innerhalb einer so markierten Card funktioniert `luxStickyHeader` allerdings nicht, da die Card-Content-Box dadurch wieder zum Scroll-Container wird.

**Hinweis (Endlosschleife bei `valueChanges`, betrifft Updates von 21.8.0)**: In Version 21.8.0 konnten Anwendungen, die in ihren `luxValueChange`/`luxCheckedChange`-Handlern wieder `updateValueAndValidity()` aufrufen, in eine Endlosschleife laufen (Issue #284). Ab Version 21.9.0 liefert die `LuxFormComponentBase` ein `luxValueChange`/`luxCheckedChange` nur noch aus, wenn sich der Wert des FormControls tatsächlich geändert hat. Das Update behebt die Endlosschleife ohne Codeänderung.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.9.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.8.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Hinweis**: Damit beim Logout des Users der SessionTimer richtig beendet wird und der Local Storage geleert wird, muss beim Logout die Funktion LuxAppHeaderAcSessionTimerService.clearTimer() aufgerufen werden.

**Hinweis (Breaking Change)**: Der Import von `LuxTestHelper` und `LuxOverlayHelper` wurde umgestellt. Falls diese Test-Utilities verwendet werden, bitte den Importpfad auf `@ihk-gfi/lux-components/test-utils` ändern (statt des bisherigen Imports über `@ihk-gfi/lux-components`). Der LUX-Components-Updater passt betroffene Imports in `.spec.ts`-Dateien automatisch an.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.8.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.7.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Hinweis**: Damit beim Logout des Users der SessionTimer richtig beendet wird und der Local Storage geleert wird, muss beim Logout die Funktion LuxAppHeaderAcSessionTimerService.clearTimer() aufgerufen werden.

**Hinweis (Breaking Change)**: Der Import von `LuxTestHelper` und `LuxOverlayHelper` wurde umgestellt. Falls diese Test-Utilities verwendet werden, bitte den Importpfad auf `@ihk-gfi/lux-components/test-utils` ändern (statt des bisherigen Imports über `@ihk-gfi/lux-components`). Der LUX-Components-Updater passt betroffene Imports in `.spec.ts`-Dateien automatisch an.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.7.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.6.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Hinweis (Breaking Change)**: Beim Preset-Dialog und bei Dialogen aus `openComponent(...)` wird ab Version 21.6.0 automatisch eine `maxWidth` gesetzt, wenn keine `maxWidth` angegeben ist und `width` auf `auto` steht (oder nicht gesetzt ist). Preset-Dialoge verwenden dabei `minWidth(DIALOG_WIDTH_SMALL_PX)`, eigene Dialog-Components `minWidth(DIALOG_WIDTH_LARGE_PX)`. Verwendet eine Anwendung bereits eine feste `width` oder eine eigene `maxWidth`, bleibt dieses Verhalten unverändert.

**Hinweis (Breaking Change)**: Der Import von `LuxPaginatorIntl` wurde umgestellt. Falls der Typ verwendet wird, bitte den Importpfad auf `@ihk-gfi/lux-components/lux-paginator` ändern (statt des bisherigen Imports über `@ihk-gfi/lux-components`).

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.6.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.5.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Wichtig (lux-datepicker-ac)**: Seit dieser Version bestimmt der Datepicker den Tag eines übergebenen Werts über UTC statt über die lokale Zeit. Gespeichert wird wie bisher UTC-Mitternacht (z.B. `2027-03-13T00:00:00.000Z`). Übergibt eine Anwendung ein Datum in lokaler Zeit, zeigt der Datepicker zwar das richtige Datum an, im FormControl bzw. in `luxValue` steht bei Nutzern in Deutschland aber der **Vortag**. Da der Wert schon beim Laden umgewandelt wird, landet beim Speichern des Formulars der Vortag im Backend, auch wenn das Feld nicht geändert wurde. Betroffen sind:

- ISO-Strings ohne Zeitzone, z.B. `2027-03-13T00:00:00` (Java `LocalDateTime`, .NET `DateTime`): Ab Version 21.9.0 werden diese wieder korrekt verarbeitet.
- Lokale Mitternacht als UTC-Zeitpunkt oder `Date`-Objekt, z.B. `2027-03-12T23:00:00.000Z` aus `new Date(2027, 2, 13).toISOString()` bzw. `new Date(2027, 2, 13)`: Ab Version 21.9.0 wird dieser Wert, wie bis Version 21.4.0, wieder dem lokalen Tag zugeordnet.

Empfohlen sind ein reines Datum (`2027-03-13` bzw. `13.03.2027`) oder UTC-Mitternacht (`2027-03-13T00:00:00.000Z`, z.B. mit `new Date(Date.UTC(2027, 2, 13))`). Seit dem Update gespeicherte Datumswerte sollten auf einen Versatz von einem Tag geprüft werden. Weitere Details siehe [lux-datepicker](lux‐datepicker-v21).

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.5.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.4.0

#### WICHTIG! - Die Einwilligung (Consent) muss ggf. ergänzt werden

In diesem Update wurde für den [lux-session-timer](lux‐session‐timer‐v21) ein neuer Local Storage Key ([siehe hier](#lux-session-timer)) eingeführt.
D.h. wenn die eigene Anwendung den [lux-session-timer](lux‐session‐timer‐v21) verwendet, muss die Einwilligung entsprechend ergänzt werden!!!

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.4.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.3.1

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.3.1`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.3.0

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

**Hinweis**: Im `lux-file-upload` blendet `luxListOnly=true` ab Version 21.3.0 nur noch die Upload-Möglichkeit aus. Die Sichtbarkeit von View/Delete/Custom-Buttons wird über die jeweiligen Action-Configs (insbesondere `hidden`) gesteuert.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.3.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.2.0

**WICHTIG**: Mit der Umstellung auf 21.2.0 wird die temporäre Lösung mit der Property _useLocalStorageForComponentsAllowed_ in der [Config](config-v21) zugunsten eines Einwilligungskonzepts (siehe [lux-consent](lux‐consent-v21)) entfernt.

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.2.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.1.0

**WICHTIG**: Mit der Umstellung auf 21.1.0 speichern die LUX-Components keine Informationen in den [Local Storage](#local-storage) des Browsers mehr. Wenn es gewünscht ist, dass die LUX-Components weiter in den Local Storage schreiben sollen, dann muss in der [Config](config-v21) die Property _useLocalStorageForComponentsAllowed_ auf _true_ gesetzt werden.

In diesem Abschnitt wird beschrieben, wie man die LUX-Components aktualisieren kann. Alle Updates sind inkrementelle Updates. D.h. alle Updates müssen in der korrekten Reihenfolge ausgeführt werden und **es darf kein Update übersprungen werden**, da jedes Update, neben der Versionsaktualisierung in der `package.json`, auch potenziell weitere wichtige Änderungen enthalten kann, die sonst fehlen würden.

- LUX-Components-Updater aktualisieren:
  - `npm update @ihk-gfi/lux-components-update`
- LUX-Components-Updater ausführen:
  - `ng generate @ihk-gfi/lux-components-update:update-21.1.0`
- Wenn Probleme beim Ausführen von `npm install` mit den Abhängigkeiten (z.B. `@angular-devkit/build-angular`,...) auftreten sollten, bitte einmal den `node_modules`-Ordner und die `package-lock.json`-Datei löschen und noch einmal `npm install` ausführen.
- Fertig!

### Version 21.0.0

#### Allgemein

Bitte zuerst die vollständige Anleitung lesen und danach mit dem Update beginnen. Das Update sollte auf einem separaten Branch durchgeführt werden und nicht direkt auf dem Develop-Branch.

#### Vor dem Update

1. **Wichtig!** Bitte alle Änderungen in der [CHANGELOG.md](https://github.com/IHK-GfI/lux-components-workspace/blob/main/projects/lux-components-lib/CHANGELOG.md) durchlesen.
1. LUX-Components auf die letzte Version `19.x.x` (siehe [Version 19.x.x](update-guide-v19)) aktualisieren.
1. Node auf 20, 22 oder 24 (empfohlen) aktualisieren (siehe auch [Ergänzung für JAST-Projekte](#ergänzung-für-jast-projekte)).<br>

#### Update

1. Node 24 installieren.

1. `npm install -g @angular/cli@21`

1. Die Datei _package-lock.json_ löschen.

1. Die Abhängigkeit _ngx-cookie-service_ in der _package.json_ auf die Version _^20.0.0_ setzen, sowie _typescript-eslint_ auf _^8.0.0_ (bitte unter den _devDependencies_ ergänzen, falls das Paket fehlt), aber **ohne** ein `npm install` auszuführen.

1. `ng update @angular/cli@20 @angular/core@20 @angular/material@20 angular-eslint@20 --force --allow-dirty`

   _Die Warnung "[DEP0190] DeprecationWarning: Passing args to a child process with shell" kann ignoriert werden, falls diese auftritt._

   Bitte die folgenden Optionen aktivieren, falls diese abgefragt werden:

   ```plain
   Select the migrations that you'd like to run
   ◉ [use-application-builder] Migrate application projects to the new build system. (https://angular.dev/tools/cli/build-system-migration)

   Select the migrations that you'd like to run
   ◉ [control-flow-migration] Converts the entire application to block control flow syntax.
   ◉ [router-current-navigation] Replaces usages of the deprecated Router.getCurrentNavigation method with the Router.currentNavigation signal.
   ```

   Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).

1. Die Abhängigkeit _ngx-cookie-service_ in der _package.json_ auf die Version _^21.0.0_ setzen.

1. Die Datei _package-lock.json_ und den Ordner _node_modules_ löschen.

1. `npm install --force`

1. `ng update @angular/cli@21 @angular/core@21 @angular/material@21 angular-eslint@21 --force --allow-dirty`

   Bitte die folgenden Optionen aktivieren, falls diese abgefragt werden:

   ```plain
   Select the migrations that you'd like to run
   ❯◉ [use-application-builder] Migrate application projects to the new build system. (https://angular.dev/tools/cli/build-system-migration)

   Select the migrations that you'd like to run
   ❯◉ [router-current-navigation] Replaces usages of the deprecated Router.getCurrentNavigation method with the Router.currentNavigation signal.
   ```

   Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).

1. `npm install @ihk-gfi/lux-components-update@21 --save-dev --force`

   Die _NPM_-Warnungen in der Console können ignoriert werden.

1. `ng g @ihk-gfi/lux-components-update:update-21.0.0`

1. Die Datei _package-lock.json_ und den Ordner _node_modules_ löschen.

1. `npm install`

   Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).

1. `ng generate @angular/core:inject`

   ```plain
   ✔ Which path in your project should be migrated? ./src/
   ✔ Do you want to migrate abstract classes? Abstract classes are not migrated by default, because their parameters aren't guaranteed to be injectable No
   ✔ Do you want to clean up all constructors or keep them backwards compatible? Enabling this option will include an additional signature of `constructor(...args: unknown[]);` that will avoid errors for sub-classes, but will increase the amount of generated code by the migration No
   ✔ Do you want optional inject calls to be non-nullable? Enable this option if you want the return type to be identical to @Optional(), at the expense of worse type safety No
   ```

1. Migration nach [Transloco](transloco-migrate-v21) abschließen.

1. Fertig!

#### Nach dem Update

- Falls es eigene Abhängigkeiten im Projekt gibt, die nicht über den LUX-Components-Updater aktualisiert wurden, sollten diese jetzt ebenfalls aktualisiert werden.
- Einen Smoketest (build, lint und test) ausführen:

  `npm run smoketest`

   Sollten Tests fehlschlagen, bitte in diesen _provideLuxTranslocoTesting()_ als Provider hinzufügen.

- Folgende optionale Schematics können ausgeführt werden:
  - `ng generate @angular/core:standalone-migration` (Umstellung auf die neuen Standalone-Komponenten)
  - `ng generate @angular/core:route-lazy-loading` (Umstellung der Route auf Lazy Loading)
  - `ng generate @angular/core:cleanup-unused-imports` (Importe bereinigen)
- Anwendung vollständig testen.
- Fertig!

#### Troubleshooting

- Bei fehlenden NPM-Paketen siehe [hier](#fehlende-pakete-bei-npm-install).
- JAST-Projekte: Wenn die Fehlermeldung _java.lang.StackOverflowError_ im zentralen Build erscheint, könnte es daran liegen, dass das Skript _move-files.js_ die Dateien aus dem _de_-Ordner nicht in den Root-Ordner kopiert.
- Wenn der Fehler `Can't find stylesheet to import` beim Importieren von SCSS-Dateien aus dem `node_module`-Ordner auftritt, bitte den folgenden Abschnitt in der _angular.json_ unterhalb von `"styles": ["src/styles.scss"],` hinzufügen:

  ```json
  "stylePreprocessorOptions": {
     "includePaths": ["node_modules/"]
   }
  ```

- Falls beim Lint-Aufruf (`npm run lint`) der Fehler `1:1  error  Definition for rule 'jsdoc/newline-after-description' was not found  jsdoc/newline-after-description` auftritt, dann ändert den Wert `jsdoc/newline-after-description` zu `off` in der _.eslintrc.json_.
- Falls noch _entryComponents_ im Projekt vorhanden sind, können diese bedenkenlos gelöscht werden.
- Die Meldung `Could not find Angular Material core theme. Most Material...` in der Browser-Konsole kann ignoriert werden. Das Theme ist ausgelagert, funktioniert aber tadellos. Nur der Checker erkennt das leider nicht und gibt diese Warnung in der Browser-Konsole aus.
- Sollte die Fehlermeldung `Error: PostCSS received undefined instead of CSS string` auftreten, dann gibt es einen leeren Styles-Eintrag (styles: [''] bzw. styles: [""]) in einer Komponente (im @Component-Block einer TypeScript-Datei). Einfach danach suchen und löschen.
- Die Meldung `Type '""' is not assignable to type 'LuxThemePalette'.` kann behoben werden, in dem man `''` durch `undefined` ersetzt. Der Leerstring ist kein gültiger Wert von `LuxThemePalette`.
- JAST-Projekte: Falls der zentrale Build mit der folgenden Fehlermeldung abbricht: `npm error /workspace/source/ui/node_modules/node-gyp-build-optional-packages/node-gyp-build.js`, bitte die Node-Version hochziehen und den Parameter _--no-optional_ entfernen (siehe [Ergänzung für JAST-Projekte](#ergänzung-für-jast-projekte)).

#### Ergänzung für JAST-Projekte

- Falls eine neue Node-Version installiert wurde, muss diese auch in die zentralen Builds eingetragen werden.<br>
   Das heißt, in der _pipeline.yaml_ muss z.B. auf _node:24-alpine_, _node-java-alpine:node24-java21_ und _node-chromium:node-24_ umgestellt werden.
- Bei der Umstellung auf eine neuere Node-Version sollte der Parameter _--no-optional_ aus der _pipeline.yaml_ entfernt werden.
- Bitte unbedingt alle Schritte für die v21 der JAST-Anleitung _"How To: I18N-Funktionalität (Internationalisation) verwenden"_ des JAST-Stacks durchführen.
- Bitte die _CSP_-Abschnitte in der Datei _application.yml_ und allen _application-xxx.yml_ im _UI-Service_ anpassen.

#### Weiterführende Verweise bei Interesse oder Problemen

- [Angular Update Guide von v19 nach v20](https://angular.dev/update-guide?v=19.0-20.0&l=3)
- [Angular Update Guide von v20 nach v21](https://angular.dev/update-guide?v=20.0-21.0&l=3)
- [Angular application build system](https://angular.dev/tools/cli/build-system-migration)

#### Fehlende Pakete bei "npm install"

Am Ende führen die Angular-Updateskripte ("ng update") automatisch ein "npm install" aus. Sollte dabei der Fehler auftreten, dass ein Paket nicht gefunden wird, sind folgende Schritte notwendig:

`npm cache clean --force`

`npm install`

Jetzt kann man mit dem Update fortfahren.

**Hinweis**: _Wenn beispielsweise ein Nexus verwendet wird, kann es vorkommen, dass beim ersten Versuch gemeldet wird, das Paket sei nicht gefunden worden. Im Hintergrund wird das Paket jedoch in den Nexus geladen. Leider speichert der lokale NPM-Cache diese erste (negative) Antwort für etwa 24 Stunden zwischen, sodass weitere Anfragen ebenfalls fehlschlagen. Deshalb ist es wichtig, in diesem Fall den lokalen NPM-Cache zu leeren._
