# Design-Tokens: Quellen und Werkzeuge

Dieser Ordner enthält die Quellen der Token-Umbenennung (Issue #394: Primitives und Base Tokens, Issue #395: Component Tokens der Wellen 1 bis 3, Issue #404: Welle 4). Er wird nicht mit dem npm-Paket ausgeliefert.

## Dateien

| Datei                            | Inhalt                                                                                                                                                                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Token-Umbenennung.csv`          | Zuordnung alter zu neuer Namen mit Art der Änderung. Kopie aus dem Doku-Repository `design-system`, Ordner `6 Exploration/Design-System-Neuaufstellung`. Nicht von Hand ändern.                                                                                                                                     |
| `Uebergabe-Component-Tokens.csv` | Component Tokens der Wellen 1 bis 6 mit Art, alten Namen, Werten und Verweisen je Theme (Kopie von `Übergabe-Component-Tokens.csv` aus demselben Ordner, Erläuterung dort in `Übergabe-Component-Tokens.md`). Quelle für den Generator, der nur die Wellen bis `maxWelle` (zurzeit 4) liest. Nicht von Hand ändern. |
| `figma-export/`                  | Export aller Figma-Variablen des Stands `token-umbenennung-v1.12` (`tokens-primitive.jsonl`, `tokens-base.jsonl`, `tokens-component.jsonl`, Feldbeschreibung in `tokens-export.json`). Kopie aus `Skripte/figma-snapshots/`. Nicht von Hand ändern.                                                                 |
| `code-tokens-vorher.json`        | Aufgelöste Werte aller Tokens beider Themes vor der Umbenennung (Stand Branch `Issue_394-design-tokens` vor dem Umbau). Referenz für `check-tokens.mjs`.                                                                                                                                                            |
| `token-config.mjs`               | Ausnahmen und Korrekturen zu den Tabellen, jeweils mit Begründung (siehe unten).                                                                                                                                                                                                                                    |

### Herkunft

- `Token-Umbenennung.csv`, `Uebergabe-Component-Tokens.csv` und `figma-export/`: Git-Tag `token-umbenennung-v1.12` des Repositorys `design-system`, Commit `1b76940` (07.12.2026). Der Hash steht hier, weil ein Tag verschoben werden kann. Gegenüber v1.1 führt die Übergabe Badge, Messagebox und den Leuchtrand der Formulare mit Quelle „Entscheidung“ und Verweis, `form/readonly-background-color` statt `form/disabled-background-color`, die Snackbar-Tokens `width` und `border-radius` und die FAB-Tokens als „Zurückgestellt“ (Issue #334, im Code nicht angelegt, alles v1.2). Seit v1.3 beginnen Label, Hinweis und Fehlermeldung in Authentic bündig mit dem Rahmen (`form/label-margin`, `form/message-margin`), mit v1.4 entfallen `form/textarea-padding` und `form/dense-textarea-padding`. v1.6 und v1.7 bringen Welle 4 (Tabs, Breadcrumb, Menü, Navigationsmenü, Issue #404): `tabs/border-radius` verweist bis zur Welle 5 auf `radius-1` und `radius-4` statt auf `card/border-radius`, neu ist `breadcrumb/padding-bottom`, `menu/panel-option-*` entfallen. v1.8 und v1.9 ergänzen die Wellen 5 und 6 (im Code noch nicht umgesetzt, `maxWelle` in `token-config.mjs`) und ändern in Welle 4 `tabs/label-font-weight` (Green 500, Wertänderung statt Rename) und den Verweis von `tabs/border-radius` auf `card/border-radius` (bis zur Welle 5 per `handoverOverrides` weiter `radius-1` und `radius-4`). v1.10 bestätigt die Rückfragen zu Welle 4 ohne neue Tokens: Tab-Trennlinie an `base/border/color`, Menü-Panel an `base/border/radius`, Nav-Items im Header von `lux-app-header-ac` bleiben 36 px. v1.11 betrifft nur die Wellen 5 und 6. v1.12 übernimmt die Sichtprüfung der Welle 4: Die Buttons im erweiterten Menü folgen `button/border-radius` und `button/height` statt den runden Buttons, `button-icon/state-layer-color` ist in Green `--lux-base-primary-color` (Wertänderung, Quelle „Entscheidung“). Zeilen der Art „Nur Figma“ haben keinen CSS-Namen und werden übersprungen. Die sieben `primitive/font/style-*` stehen als „nur Figma“ ohne Code-Namen in der Tabelle, es gibt dafür bewusst keine `--lux-primitive-font-style-*` im Code (im Code gilt `--lux-primitive-font-weight-*`).
- Figma: Branch `token-umbenennung` der Datei LUX-Components, benannte Version `token-umbenennung-v1.12`. Fingerabdruck laut `fingerabdruck.json`: `gesamt 54c88a2a`, `primitive 365:f0e34f7e`, `base 159:ac320c6c`, `component 344:b37c0af0`.

Der Figma-MCP und der Dev Mode lesen immer den aktuellen Stand des Branches, nicht die benannte Version. Vor jedem neuen Abgleich deshalb zuerst den Fingerabdruck vergleichen (Kurzanleitung im Doku-Repository, Abschnitt 9).

## Aufbau im SCSS

| Datei                                                | Inhalt                                                                                                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/base-templates/tokens/_primitives.scss`         | Mixin mit allen `--lux-primitive-*` (modusfrei). Paletten aus den Sass-Maps des Themes, Stufen mit abweichendem Figma-Wert in `$figma-overrides`.       |
| `src/base-templates/tokens/_material-roles.scss`     | Mixin mit den Base Tokens, die bis zum Ticket „Brücke“ die Material-Rollen `--mat-sys-*` lesen.                                                         |
| `src/theme-*/_variables.scss`                        | Base Tokens mit den Werten des Themes, das Mixin der Component Tokens, die alten Namen mit bisherigem Wert und die Component Tokens der Wellen 5 und 6. |
| `src/theme-*/_component-tokens.scss`                 | **Generiert:** `--lux-component-*` der Wellen 1 bis 4 mit den Werten bzw. Verweisen aus der Übergabe.                                                   |
| `src/base-templates/tokens/_deprecated-values.scss`  | Alte Namen, deren neuer Name seit #395 einen anderen Wert hat. Sie behalten ihren bisherigen Wert (@deprecated).                                        |
| `src/base-templates/tokens/_deprecated-aliases.scss` | **Generiert:** alte Namen als Aliase, gleich in allen Themes.                                                                                           |
| `src/theme-*/_deprecated-aliases-theme.scss`         | **Generiert:** Aliase mit eigenem Ziel je Theme (z. B. `--lux-theme-radius-lg`).                                                                        |
| `src/theme-*/_variablesPreferContrast.scss`          | Überschreibungen für `prefers-contrast: more`, mit den neuen Namen.                                                                                     |
| `src/base-templates/common/_luxutilities.scss`       | `--lux-base-layer-*-z-index` (vorher `--lux-z-*`).                                                                                                      |

Regeln für die Aliase:

- Primitives und Base Tokens: Ein Alias entsteht für jede Zeile mit neuem Namen `--lux-primitive-*` oder `--lux-base-*`, deren alter Name im Bestand vorkommt. Das gilt auch für die Arten Abgleich, Ersatz, Wertänderung und Zusammenführung (Entscheidung vom 26.11.2026).
- Component Tokens: Ein Alias entsteht nur für die Arten Rename und Zusammenführung. Bei Wertänderung und Abgleich behält der alte Name in `_variables.scss` seinen bisherigen Wert und ist mit `@deprecated (#395)` markiert.
- Folgt ein neuer Name seit #395 dem Figma-Wert, wird sein alter Name eigenständig (`noAlias`) und behält in `_deprecated-values.scss` den bisherigen Wert. So ändern sich Komponenten, die noch alte Namen lesen, und Anwendungen nicht.
- Die Alias-Dateien werden nach den Theme-Variablen geladen. Ein alter Name darf deshalb nicht zusätzlich in einer Media Query auf `:root` gesetzt werden (z. B. in `_variablesPreferContrast.scss`), sonst verdeckt der Alias diese Überschreibung. Solche Überschreibungen setzen den neuen Namen.
- Eine lokale Überschreibung eines neuen Namens (z. B. in einer Komponente) erreicht den alten Alias nicht, weil der Alias auf `:root` aufgelöst wird. Liest eine Komponente noch den alten Namen, muss die lokale Überschreibung den alten Namen setzen (Beispiel: `--lux-theme-outline-color-dark` in `_luxMessagebox.scss`, gelesen von `_luxfocus.scss`).

### `token-config.mjs`

| Schlüssel           | Bedeutung                                                                                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `noAlias`           | Alte Namen ohne Alias: verschiedene Werte bei einer Zusammenführung oder der neue Name folgt seit #395 Figma.                                                                                                                              |
| `themeAliases`      | Alias-Ziel je Theme, wenn die Themes verschiedene Primitive-Stufen brauchen.                                                                                                                                                               |
| `notInCode`         | Namen aus der Tabelle, die es im Code bewusst nicht gibt (nur Figma).                                                                                                                                                                      |
| `maxWelle`          | Letzte umgesetzte Welle. Zeilen späterer Wellen der Übergabe werden ignoriert (kein Token, kein Alias, keine Prüfung).                                                                                                                     |
| `handoverOverrides` | Korrekturen zur Übergabe: Verweis, CSS-Wert, erwarteter Wert und Art. Zurzeit der Leuchtrand der Formulare (Verweis innerhalb eines zusammengesetzten Werts) und `tabs/border-radius` (Verweis auf `card/border-radius` erst mit Welle 5). |
| `extendedRefs`      | Badge-Farben ohne Verweis in der Übergabe zeigen auf `--lux-base-extended-*` (wie in Figma).                                                                                                                                               |
| `notInTable`        | Neue Base Tokens, die in der Tabelle keinen CSS-Namen haben (`--lux-base-surface-variant-color`).                                                                                                                                          |
| `figmaDeviations`   | Primitives und Base Tokens, die bewusst vom Figma-Export abweichen (je Theme, mit Grund). Zurzeit nur die drei Material-Rollen in Green bis zum Ticket „Brücke“.                                                                           |
| `changed`           | Alte Namen, deren Wert sich bewusst ändert (Entscheidung des Designs, z. B. Überschriften-Schrift in Green). `check-tokens.mjs` vergleicht sie mit dem neuen Wert.                                                                         |
| `removed`           | Mit #395 gelöschte alte Namen (Art „Entfällt“, nirgends gelesen, oder in 22.0.0 eingeführt und nie ausgeliefert).                                                                                                                          |
| `unmapped`          | Bestandsnamen, die in der Tabelle fehlen.                                                                                                                                                                                                  |

## Befehle (im Theme-Paket)

| Befehl                               | Wirkung                                                                                                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run generate:tokens`            | Component Tokens und Alias-Dateien aus den Tabellen neu erzeugen.                                                                                                                                                  |
| `npm run generate:tokens -- --check` | Prüft nur, ob die generierten Dateien aktuell sind.                                                                                                                                                                |
| `npm run check:tokens`               | Kompiliert beide Themes, vergleicht alle alten Werte mit `code-tokens-vorher.json`, jedes Component Token mit der Übergabe und jedes Primitive und Base Token mit dem Figma-Export, prüft neue Namen und Verweise. |
| `npm run lint:styles`                | Stylelint, Regel `custom-property-pattern`. Legacy-Dateien stehen in `.stylelintrc.json` unter `overrides`.                                                                                                        |
| `npm run test`                       | Build, Stylelint, Token-Prüfung und Generator-Check (läuft auch in der CI über `npm run test:theme`).                                                                                                              |

Zusätzlich lässt sich das Prüfskript des Design-Teams ausführen. `check-tokens.mjs --out` schreibt dafür die Werte im Format von `extract-code-tokens.js`:

```bash
node scripts/check-tokens.mjs --out code-tokens-nachher.json
node <design-system>/Skripte/check-alias-values.js tokens/Token-Umbenennung.csv tokens/code-tokens-vorher.json code-tokens-nachher.json
```

`check-alias-values.js` meldet die Component Tokens der Wellen 4 bis 6, die noch fehlen, und die Wertänderungen aus #395 (sie stehen in der Übergabe und werden von `check-tokens.mjs` gegen Figma geprüft).

## Neue Tabelle übernehmen

1. Fingerabdruck des Figma-Branches prüfen (siehe oben). Weicht er ab, beim Design nachfragen.
2. `Token-Umbenennung.csv` und `Uebergabe-Component-Tokens.csv` aus dem Doku-Repository kopieren, Tag und Commit oben eintragen.
3. Für eine neue Welle `maxWelle` in `token-config.mjs` erhöhen. `npm run generate:tokens`, danach `npm run test`.
4. Neue Base Tokens in beiden `_variables.scss` anlegen, neue Primitives in `_primitives.scss`. Folgt ein bestehendes Token einem neuen Figma-Wert, den alten Namen in `noAlias` und `_deprecated-values.scss` eintragen.
5. Nach einem Release `code-tokens-vorher.json` bewusst neu erzeugen (`check-tokens.mjs --out`), damit die nächsten Änderungen gegen den ausgelieferten Stand geprüft werden.
