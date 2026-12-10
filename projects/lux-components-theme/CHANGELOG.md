# Changelog

- [Changelog](#changelog)
  - [Version 22.0.0](#version-2200)
    - [Issues](#issues)
  - [Version 21.11.0](#version-21110)
    - [Issues](#issues-1)
  - [Version 21.10.0](#version-21100)
    - [Issues](#issues-2)
  - [Version 21.9.0](#version-2190)
    - [Issues](#issues-3)
  - [Version 21.8.0](#version-2180)
    - [Issues](#issues-4)
  - [Version 21.7.0](#version-2170)
    - [Issues](#issues-5)
  - [Version 21.6.0](#version-2160)
    - [Issues](#issues-6)
  - [Version 21.5.0](#version-2150)
    - [Issues](#issues-7)
  - [Version 21.4.0](#version-2140)
    - [Issues](#issues-8)
  - [Version 21.3.0](#version-2130)
    - [Issues](#issues-9)
  - [Version 21.2.0](#version-2120)
    - [Issues](#issues-10)
  - [Version 21.1.0](#version-2110)
    - [Issues](#issues-11)
  - [Version 21.0.0](#version-2100)
    - [Issues](#issues-12)
  - [Version 19.3.0](#version-1930)
    - [Issues](#issues-13)
  - [Version 19.2.0](#version-1920)
    - [Issues](#issues-14)
  - [Version 19.1.0](#version-1910)
    - [Issues](#issues-15)
  - [Version 19.0.1](#version-1901)
    - [Issues](#issues-16)
  - [Version 19.0.0](#version-1900)
    - [Issues](#issues-17)

## Version 22.0.0

### Issues

- Issue #394: Design-Tokens nach neuer Namenskonvention anlegen, alte Namen als Alias erhalten
  - Neue Token-Namen für Primitive (`--lux-primitive-*`: Paletten, Markenfarben, Skalen) und Base Tokens (`--lux-base-*`: Rollen und Zustände), in beiden Themes mit den bisherigen Werten. Das Aussehen ändert sich nicht.
  - Die bisherigen Namen (`--lux-theme-*`, `--lux-z-*`) sind Aliase der neuen Namen und **deprecated**. Sie entfallen mit Version 23. Überschreibungen in Anwendungen sollten künftig die neuen Namen setzen.
  - Ohne Alias, weil der Wert vom neuen Namen abweicht: `--lux-focus-state-layer-color` und `--lux-theme-panel-option-selected-state-layer-color`. Ebenfalls deprecated, aber ohne Nachfolger: u. a. `--lux-theme-accent-color`, `--lux-theme-warn-color`, `--lux-theme-component-bg-*` und `--lux-theme-component-font-color-*`.
  - Component Tokens (`--lux-component-*`) folgen mit Issue #395. Bis dahin behalten die Komponenten-Variablen ihre bisherigen Namen.
- Issue #395: Component Tokens der Wellen 1 bis 3 nach neuer Namenskonvention anlegen
  - **Umbenannt (Alias vorhanden):** Button, Button-Toggle, Link-Plain, Divider, Formulare (Input bis Slider, Optionen, Dropdown, Datepicker, Lookup), Messagebox, Textbox, Badge, Progress, Spinner und Snackbar haben Component Tokens `--lux-component-*` mit den Werten aus Figma. Die bisherigen Namen sind Aliase und **deprecated** (entfallen mit Version 23). Neu sind u. a. Tokens für Disabled-Zustände der Buttons, `form/*` (Textfarben, Höhen, Auswahl-Farben von Checkbox und Radio), `toggle/*`, `slider/*`, `option/*` und die Schriftgrößen der Badges.
  - **Breaking Change:** Diese Komponenten lesen nur noch die neuen Namen. Überschreibungen der alten Namen (z. B. `--lux-theme-form-min-height`) wirken dort nicht mehr und müssen auf die neuen Namen umgestellt werden (siehe Update-Guide v22, Abschnitt „Design-Tokens“).
  - **Breaking Change, Werte geändert (Figma führt):** Rot in Authentic `#c00013` statt `#ba1a1a` (Error-Palette, Buttons `warn`, Formularfehler, Messagebox, Textbox), Formularhöhen 48 und 40 px (Green 51 und 43 px) statt 50 und 38 px (Green 44 und 34 px), Optionszeilen so hoch wie ein Feld, Formulare in Green mit Rahmen `#003366`, grünem Platzhalter und Fehlerfarbe `#ad000f`, Checkbox und Radio über `form/selection-*`, Divider in Authentic `#e5e2e1`, Link-Plain in Authentic unterstrichen, Textbox als Fläche statt Verlauf mit Titelgewicht 500, Progress Grün `#56bd66` und Orange `#fc791f` mit einheitlichem Ring im Spinner, Badge und Messagebox in Green (Rot, Gelb `#fdc600`, Text auf Grün `#003366`), Text der weißen Messagebox `#003366` (beide Themes), muted Hellblau im Badge, Button-Toggle in Green (Höhe 45 px, Radius 18 px, Schrift 22 px), Slider-Spur `primary-50` mit 24 %, Snackbar mit Radius 4 px statt 8 px und Schatten `--lux-base-elevation-level-3`. Readonly-Felder in Green mit Fläche `#f4f0ef` statt `#eff3f6`, deaktivierte Felder mit hellerem Rahmen (Authentic `#e5e2e1`, Green `#eff3f6`). Der Leuchtrand von Formularfeldern mit Fehler folgt der neuen Fehlerfarbe, die Fehlermeldungen von Button-Toggle und File-Upload ebenfalls. Der Lösch-Button im Feld hat die Farbe des Iconbuttons (Authentic `#1c1b1b` statt Primary). Warn-Einträge in `lux-menu` nutzen das Rot der Buttons (Authentic `#c00013`).
  - Primitives und Base Tokens folgen jetzt Figma: Error-Palette, die Ausgangsfarben `palette-lightblue-70`, `orange-60`, `pink-60`, `purple-40`, dazu `palette-tertiary-90` und `palette-yellow-80`, Fokus-Schicht 10 % statt 12 % (Green aus `brand-primary-400`), Auswahl in Authentic 16 %, High-Contrast Lila und Gelb (Green), in Green Rahmen, Hover, `surface-container-high` und Text auf Grün. Die alten Namen, die darauf zeigten, behalten ihren bisherigen Wert. Ausnahme bis zum Ticket „Brücke“: die Material-Rollen `border-outline-variant`, `surface-container-highest` und `surface-container-medium` in Green.
  - **Breaking Change, Maße der Formularfelder (Figma):** Innenabstand seitlich 16 px statt 8 px (dense 12 px), 12 px Abstand zwischen Eingabetext und Buttons, Präfix und Suffix im Feld (bisher schlossen Präfix und Suffix ohne Abstand an; eigene Abstände wie `&nbsp;` oder `lux-mr-*` am Präfix/Suffix können entfallen), Präfix und Suffix vertikal zentriert (auch in `lux-autocomplete`), Icons und Lösch-Button-Icon im Feld 20 px (dense 16 px), im dense-Modus 2 px zwischen Label, Feld und Hinweis. Label, Hinweis und Fehlermeldung beginnen in Authentic bündig mit dem Rahmen (bisher 8 px eingerückt, `--lux-component-form-label-margin` und `-message-margin` wie in Green), ebenso der Hinweis des Button-Toggles. Die Textarea hat die Zeilenhöhe des Eingabetexts (24 px, Green 27 px) und ist so hoch wie die übrigen Felder, eine Zeile steht mittig. Der Innenabstand von `lux-textarea` und `lux-quill` ergibt sich aus Feldhöhe und Zeilenhöhe (oben und unten 11 px, dense 7 px). `lux-quill` hat seitlich wie die übrigen Felder 16 px (dense 12 px) statt 8 px. Einträge in `lux-menu` mit 16 px Abstand statt 12 px und in Green 51 px hoch wie eine Option.
  - Fokus-Deckkraft `--lux-base-focus-state-layer-opacity` 0.1 statt 0.12 (Buttons, M3 focus); der alte Name behält 0.12.
  - Die mit Issue #386 eingeführten Variablen `--lux-theme-snackbar-width` und `--lux-theme-snackbar-border-radius` heißen `--lux-component-snackbar-width` und `--lux-component-snackbar-border-radius`. Die Fläche der Snackbar ist `--lux-component-snackbar-background-color` (zeigt auf `--lux-base-surface-inverse-color`, wie bisher `#313030`).
  - **Wert geändert:** Die Überschriften-Schrift in Green ist der Stack `Korb, "Blogger Sans", Helvetica, Arial, sans-serif` (bisher `Korb, "Source Sans Pro", …`). Ohne eingebundenes Korb zeigen Überschriften und Tabs in Green jetzt Blogger Sans wie in Figma.
  - Entfallen (nirgends gelesen): `--lux-theme-badge-white`, `--lux-theme-badge-on-white`, `--lux-theme-form-control-buffer`, `--lux-theme-panel-option-min-height`, `--lux-theme-panel-option-padding`.
  - Entfallen (Innenabstand jetzt aus Feldhöhe und Zeilenhöhe): `--lux-theme-form-control-textarea-padding` und `--lux-theme-form-control-textarea-dense-padding`.
  - Die Farbliste der Snackbar hat nur noch die sechs Farben mit Tokens (white, red, blue, green, orange, yellow).
  - Korrekturen aus dem Test:
    - Die Fläche der Fehlermeldung beginnt bündig mit dem Feldrand.
    - Icons in Präfix und Suffix werden in Green dense nicht mehr unten abgeschnitten.
    - Der Wert von `lux-select` und `lux-lookup-combobox` hat die Farbe des Eingabetexts (`--lux-component-form-input-text-color`, Green `#003366`).
    - Hover, Fokus und Klick von Button-Toggle, Toggle, Checkbox und Radio zeigen den State-Layer in der Primärfarbe (`--lux-base-primary-color`) statt in `on-surface`.
    - Snackbar:
      - Der Schatten wird nicht mehr abgeschnitten.
      - Die Buttons haben Radius und Höhe der LUX-Buttons.
      - Der Hinweis „und X weitere Nachrichten“ ist ein weißer Button auf der Fläche der Snackbar, ohne zusätzlichen Rand.
- Issue #398: Überschriften `h1` bis `h6` und `.lux-h1` bis `.lux-h6` auf Typografie-Tokens umstellen, Margins entfallen
  - **Breaking Change:** Überschriften haben keine eigenen Außenabstände mehr (`margin: 0` an `h1` bis `h6`). Bisher oben 1,2 em bei `h1` bis `h4` (38,4 px bei h1, 19,2 px bei h4) und 2 em bei `h5` (28 px) und `h6` (24 px), unten 0,8 rem (12,8 px). Der Abstand gehört zum Layout. Empfehlung: 24 px unter der Überschrift, kein Abstand nach oben, als Gap im Container (`lux-row-gap-6`, `lux-gap-6`) oder als `lux-mb-space-6` an der Überschrift. Das gilt auch für Überschriften in Komponenten.
  - **Breaking Change:** Zeilenhöhe 1.5 (150 %) statt `normal`. Bis Breakpoint `sm` (959 px) gelten die mobilen Größen `--lux-base-text-mobile-headline-*` (h1 28 px, h2 22 px, h3 18 px statt 32, 24 und 20 px; h4 bis h6 unverändert).
  - Schrift, Größe und Gewicht lesen die Tokens `--lux-base-text-headline-font-family`, `--lux-base-text-headline-N-font-size` und `--lux-base-text-headline-N-font-weight` (Werte unverändert).
  - Neue Margin-Klassen über die Spacing-Skala: `lux-m-space-N` und `lux-m[t,b,l,r]-space-N` (auch mit Breakpoint-Präfix) mit dem Wert `--lux-primitive-spacing-N`, z. B. `lux-mb-space-6` = 24 px. Die bisherigen Klassen `lux-m*-0` bis `-6` (0 bis 64 px, Zweierpotenzen) ergeben keine 24 px (siehe unten „Abstandsklassen“).
- Issue #399: `lux-chips`: Radius, Textfarbe auf Accent, Variante Neutral und Warn-Füllung an Figma angleichen
  - **Breaking Change, Werte geändert (Figma führt):** Chips sind Pillen (`--lux-primitive-radius-full`) statt 20 px Radius. Warn-Chips nutzen `--lux-base-error-color` (Authentic `#c00013` statt `#ad000f`, Green unverändert `#ad000f`). Text und Icon auf Accent folgen `--lux-base-tertiary-content-color` (Green `#003366` statt `#1c1b1b`, Authentic unverändert). Chips ohne Farbe (Variante Neutral) sind weiß mit Rahmen `--lux-base-surface-variant-content-color` und Text `--lux-base-surface-content-color` (`#1c1b1b` statt `#605e5e`, bisher ohne Fläche).
  - **Disabled:** Text und Lösch-Icon `--lux-base-text-disabled-color` ohne zusätzliche Deckkraft (bisher Material-Default mit 38 %), Rahmen `--lux-base-border-color`. Neutral behält die weiße Fläche, Rahmen `--lux-base-border-outline-variant-color`.
  - **Breaking Change:** Die Klasse `lux-chip-color-default` heißt `lux-chip-color-neutral`. Das Update-Schematic benennt die Klasse in eigenen Styles um.
  - Die Chip-Farben lesen nur noch Base Tokens (`--lux-base-primary-*`, `--lux-base-tertiary-*`, `--lux-base-error-*`, `--lux-base-surface-*`). Überschreibungen von `--lux-theme-custom-red` und `--lux-theme-custom-on-green` wirken an Chips nicht mehr.
  - **Wert geändert:** Der Abstand zwischen Text und Lösch-Icon beträgt 12 px (`--lux-primitive-spacing-3`) statt 14 px. Er liegt jetzt im Theme statt als Inline-Margin am Icon. Die übrigen Maße (Höhe 32 px, Schrift 14 px, links 12 px, rechts 8 px) und die Filter-Chips bleiben unverändert.
- Issue #404: Component Tokens der Welle 4 (Tabs, Breadcrumb, Menü, Navigationsmenü) nach neuer Namenskonvention anlegen
  - **Umbenannt (Alias vorhanden):** `--lux-component-tabs-border-radius`, `-tabs-label-font-size`, `--lux-component-menu-item-text-color`, `-menu-item-icon-size`, `-menu-item-icon-large-size`, `--lux-component-menu-panel-header-text-color` und `-menu-panel-header-font-weight`. `--lux-theme-breadcrumb-hover-color` ist ein Alias auf `--lux-component-link-plain-hover-text-color`. Die bisherigen Namen sind **deprecated** (entfallen mit Version 23).
  - Neu: `--lux-component-breadcrumb-padding-bottom` (Abstand unter dem Breadcrumb auf dem Desktop).
  - Ohne Alias, weil der neue Name einen anderen Wert hat (alte Namen behalten ihren Wert, **deprecated**): `--lux-theme-tabs-text-font`, `-tabs-label-text-weight`, `--lux-theme-menu-item-font-size`, `-menu-item-subtitle-font-size`, `-menu-item-subtitle-font-color`, `-menu-panel-header-font-size`, `-menu-button-item-font-size`, `-menu-button-text-container-shape`, `-menu-container-height` und `--lux-theme-state-layer-color` (siehe Fehlerbehebung Icon-Buttons).
  - **Breaking Change:** Tabs, Breadcrumb, Menü und das Navigationsmenü von `lux-app-header-ac` lesen nur noch die neuen Namen. Überschreibungen der alten Namen wirken dort nicht mehr.
  - **Wert geändert (Breaking, Figma führt):**
    - Tabs in Green: Labels mit Schriftgewicht 500 (bisher 600).
    - Menü in Green: Einträge 18 px, Untertitel 16 px in `#003366` (bisher `#335c85`), Sektionsüberschriften (`lux-menu-section-title`) 18 px in `#335c85` (bisher 16 px in `#605e5e`), Buttons im erweiterten Menü 16 px (bisher jeweils 16 und 14 px).
    - Buttons im erweiterten Menü folgen dem Standard-Button `lux-button`: in Authentic unverändert (36 px, Radius 4 px), in Green 45 px hoch mit Radius 18 px (bisher 36 px und 4 px). Nur der Trigger ist rund. Die Nav-Items im Header von `lux-app-header-ac` bleiben 36 px hoch, die Header von `lux-app-header` und `lux-app-header-ac` werden nicht höher (Menüs im Header ohne den vertikalen Innenabstand des Menübereichs).
    - Menüzeilen haben kein vertikales Padding mehr, die Höhe kommt aus `--lux-component-option-min-height` (48 px, Green 51 px), die Zeilenhöhe aus `--lux-component-option-label-line-height`. Labeltext und Untertitel sind einzeilig und werden mit Auslassungszeichen gekürzt (bisher Umbruch). Im großen Panel (`luxMenuPanelLarge`) bleiben 12 px oben und unten, Label und Untertitel haben 120 % Zeilenhöhe und 4 px Abstand.
    - `lux-app-header-ac`: Runde Buttons im Header sind quadratisch mit `--lux-component-button-rounded-height` (Green 45 px statt 36 px breit), das Icon des Navigationsmenü-Triggers ist 18 px groß, die Labels der Nav-Items haben `--lux-base-text-body-font-size` (Green 18 px statt 16 px).
    - Breadcrumb: Schrift über `--lux-base-text-body-font-size` und mobil `--lux-base-text-body-small-font-size` (Green auf dem Desktop 18 px statt 16 px, Authentic mobil 14 px statt 16 px, der aktuelle Eintrag mobil ebenfalls), Abstand der Einträge 8 px statt 9 px, Radius des Fokusrahmens 4 px statt 2 px, Abstand unten auf dem Desktop Authentic 0 und Green 40 px (bisher 36 px als `margin`, jetzt `padding-bottom`).
    - Tabs: Textabstand in `xs` 32 px statt 30 px, Benachrichtigungspunkt mit `--lux-primitive-radius-full`, Trennlinie und Rahmen (`luxShowBorder`) mit `--lux-base-border-color` (Green `#003366` mit 10 % statt `#e5e2e1`).
  - Entfallen: `--lux-theme-menu-panel-option-min-height` und `--lux-theme-menu-panel-option-padding` (die Menüzeile folgt der Optionszeile).
  - Fehlerbehebung: Die Utility-Klasse `.lux-hover-dark-bg` war wirkungslos (fehlerhafte Deklaration `var(--lux-theme-hover-color)-for-dark-background`). Sie setzt jetzt `--lux-primitive-palette-primary-40`, den Wert von `--lux-theme-hover-color-for-dark-background`.
  - Fehlerbehebung: Icon-Buttons (`lux-button` mit `luxIconButton`, auch der Default-Trigger von `lux-menu`) zeigen in Green Hover und Fokus in `#003366` wie die übrigen Buttons. Bisher war die Fläche mit `#e3ebf5` auf Weiß kaum sichtbar. Neuer Wert von `--lux-component-button-icon-state-layer-color` in Green: `--lux-base-primary-color`.
  - Fehlerbehebung: Bei `lux-tabs` mit `luxShowBorder` ragte die Hover- und Fokusfläche des ersten und letzten Tabs über die runden Ecken des Rahmens hinaus (in Green deutlich sichtbar).
  - Fehlerbehebung: Bei deaktivierten Formularfeldern mit Fehlermeldung blieb das Warn-Icon rot, es hat jetzt wie die Meldung die Disabled-Farbe.
- Issue #406: Component Tokens der Welle 5 (Card, Liste, Listenauswahl, Kacheln, Accordion, Dialog, Popup, Tooltip, Tabelle) nach neuer Namenskonvention anlegen
  - **Umbenannt (Alias vorhanden):** `--lux-component-card-background-color`, `-card-padding`, `-card-border-radius` (bisher `--lux-theme-card-shape`), `-card-title-font-size`, `-card-title-font-weight`, `-card-title-line-height`, `-card-subtitle-font-size`, `-card-subtitle-font-weight`, `-card-subtitle-text-color`, `--lux-component-accordion-header-neutral-background-color`, `-accordion-header-{neutral,primary,warn}-text-color`, `-accordion-panel-container-elevation-shadow-width`, `--lux-component-accordion-aria-header-{farbe}-text-color` und `-description-text-color` (bisher `--lux-theme-accordion-header-text-color-*` und `-description-color-*`), `-accordion-aria-panel-border-radius`, `--lux-component-dialog-close-button-hover-text-color`, `--lux-component-popup-background-color`, `-popup-fade-in-duration`, `-popup-font-weight`, `-popup-line-height`, `-popup-panel-padding`, `-popup-title-font-weight`, `-popup-title-line-height`, `--lux-component-table-alternate-row-background-color` (bisher `--lux-theme-tabble-alternate-row-bg-color`), `--lux-component-tile-ac-icon-color`, `--lux-component-tile-bottom-line-color`, `-tile-hover-text-color` und `-tile-icon-color`. Die bisherigen Namen sind **deprecated** (entfallen mit Version 23).
  - Neu: `--lux-component-card-icon-color`, `--lux-component-tile-ac-background-color`, `--lux-component-tile-background-color`, `--lux-component-tooltip-border-radius`, `--lux-component-accordion-aria-panel-outline-width`, `-panel-border-bottom-width`, `-panel-border-bottom-color`, `-panel-first-border-top-width` und `-panel-first-border-top-color`, Base Token `--lux-base-surface-container-low-color` (Material `surface-container-low`, in Green jetzt gesetzt, bisher leer).
  - Ohne Alias, weil der neue Name einen anderen Wert hat (alte Namen behalten ihren Wert, **deprecated**): `--lux-theme-card-outline-color`, `--lux-theme-accordion-header-color-{primary,accent,warn}`, `-header-color-on-accent`, `-header-hover-color-on-*`, `-header-focus-color-on-*`, `--lux-theme-accordion-aria-panel-border-bottom`, `-panel-first-border-top` und `-panel-box-shadow`, `--lux-theme-dialog-close-button-hover-background-color`, `--lux-theme-popup-font-size`, `-popup-title-font-size` und `--lux-theme-tile-border-radius`.
  - **Breaking Change:** Card, Liste, Listenauswahl, Kacheln, Accordion, Aria-Accordion, Dialog, Popup, Tooltip, Tabelle und der Schließen-Button von `lux-tour-hint` lesen nur noch die neuen Namen. Überschreibungen der alten Namen wirken dort nicht mehr.
  - **Wert geändert (Breaking, Figma führt):**
    - Die Verläufe (`--lux-base-gradient-*`) entfallen an Card, Listeneintrag und `lux-tile-ac`. Hover und Fokus legen eine Zustandsfläche (`--lux-base-hover-state-layer-color`, `--lux-base-focus-state-layer-color`) über die Füllung, der Rahmen bleibt. Neues Mixin `lux-state-layer` in `_luxfocus.scss`.
    - Card: Abstand zwischen Header, Inhalt und Aktionen 24 px statt 20 px (das Padding außen bleibt 20 px). Rahmen Authentic `#e5e2e1` statt `rgba(0, 0, 0, 0.12)`, Green `#003366` mit 10 % statt 20 %. Das Icon im Header hat `--lux-component-card-icon-color` (`#003366`).
    - Listeneintrag (`lux-list-item`): Auswahl mit 1 px Rahmen in `--lux-base-selected-border-color` (Green `#247929`) statt 2 px `#003366` mit Verlauf, Radius der Card (Green 16 px statt 4 px). Das Mixin `lux-selected-mixin-reverse-ac` ist gleich `lux-selected-mixin-ac` und **deprecated**.
    - Listenauswahl (`lux-list-select`): Rahmen und Radius der Card (Green `#003366` mit 10 % und 16 px statt `#e5e2e1` und 4 px), im Hover bleibt der Rahmen, Fokus mit 4 px Rahmen innen, deaktivierte Einträge mit Rahmen `--lux-component-button-disabled-border-color`, Größe `xsmall` mit 12 px statt 16 px Padding oben und unten.
    - `lux-tile-ac`: flacher Ton `--lux-component-tile-ac-background-color` (Authentic `#f9f9ff`, Green bis zur Brücke `#fdfbff`), Rahmen 1 px `--lux-base-border-color` mit Schatten `--lux-base-elevation-level-1` (im Hover `level-2`), Padding 20 px statt 16 px, Abstand Titel und Untertitel 4 px statt 12 px, Untertitel `--lux-base-text-body-small-font-size` (Authentic 14 px, Green 16 px statt 15 px).
    - Accordion und Aria-Accordion: Hover und Fokus des Kopfs zeigen eine Zustandsfläche je Farbe (bisher ohne sichtbare Wirkung), bei `lux-accordion` auch am geöffneten Kopf. Das Symbol hat `--lux-base-primary-color` (Authentic `#003366` statt `#1c1b1b`). Kopffarben in Green nach Figma: `primary` `#ecf1ff` (bisher weiß), `accent` `#e4f1e4` (bisher `#ccebd1`), `warn` `#ffdad6` (bisher `#ffcacf`).
    - Aria-Accordion: Kopf und Toggle folgen `--lux-component-accordion-aria-panel-border-radius` (Green eckig statt 14 px), Symbol 16 px mit 16 px Abstand zum Text (bisher 13,3 px und 12 px), das Minus in Green dreht sich beim Aufklappen nicht mehr.
    - Dialog: Schatten `--lux-base-elevation-level-3` (bisher keiner, die Regel für `lux-elevation-z24` und den Rahmen griff nicht), Radius `--lux-base-border-radius`. Abstand der Aktionen zum Inhalt 24 px, mobil 16 px (bisher 20 und 8 px). Die Aktionszeile hat kein eigenes Padding und keine Mindesthöhe mehr (bisher Material `16px 24px` und 52 px, im Session-Timer-Dialog mobil `16px 0`), unter den Buttons wirkt nur das Padding des Dialogs von 24 px (bisher 40 px). Mobil (kleiner als `md`) stehen die Aktionen immer untereinander über die volle Breite. Hover des Schließen-Buttons (auch in `lux-tour-hint`) mit `--lux-base-hover-state-layer-color` (Green `#335c85` mit 8 % statt `#003366`) und Radius 4 px.
    - Popup: Schatten `--lux-base-elevation-level-2` (bisher keiner), in Green Text 16 px und Titel 18 px (bisher 14 und 16 px).
    - Tooltip: in Green Radius 8 px statt 14 px und Text 16 px statt 14 px.
    - Tabelle: Schrift der Zellen `--lux-base-text-body-font-size` (Green 18 px statt 16 px), Textfarbe `--lux-base-text-primary-color` (Green `#003366`), Fußzeile `--lux-base-text-body-small-font-size` (Authentic 14 px, Green 16 px statt 15 px), 56 px hoch wie der Kopf mit vertikal zentriertem Inhalt (bisher 15 px Abstand unten, mit Auswahlspalte 65 bzw. 68 px hoch), Radius `--lux-base-border-radius` (Green 14 px statt 4 px), Rahmen und Trennlinien `--lux-base-border-color`, Auswahlspalte 128 px statt 110 px breit, ausgewählte Zeilen `--lux-base-selected-background-color` (Authentic `#3a5f94` mit 16 %). Kopf 56 px hoch wie der Material-Standard (bisher 44 px) mit 16 px Padding rundum (bisher unten 8 px), Linie unter dem Kopf in `--lux-base-border-color` wie über der Fußzeile, auch ohne Streifenmuster (bisher keine, mit `luxHideBorders` weiterhin keine).
  - Unverändert: Die Themen-Kachel `lux-tile` bindet nur die Tokens, ihr Styling bleibt (Entscheidung Design).
  - Fehlerbehebung: Das Badge von `luxBadgeNotification` mit Überlappung (Standard, z. B. an `lux-tile-ac`) sitzt in den Größen `small` und `large` wie in `medium` mittig auf der Ecke. Bisher lag es 3 px zu weit außen, weil die Versätze von Material nur zu dessen eigenen Badge-Größen passen.
  - Fehlerbehebung: Bei `lux-tile` liegen Zähler (`luxCounter`) und Notification wie bei `lux-tile-ac` als Badge mittig über der rechten oberen Ecke. Bisher wurde der Zähler dort abgeschnitten (`overflow: hidden` an der Kachel), die Notification war ein Punkt von 12 px innen in der Ecke (siehe Changelog der Components, die Styles `.lux-tile-notification-icon`, `lux-notification-new` und `lux-notification-read` an `lux-tile` entfallen). Mit Zähler oder Notification war die Kachel bisher 16 px niedriger (Material setzt das Padding unten nur am letzten Kind der Karte, das Badge hängt dahinter), jetzt bleibt die Höhe gleich. Die farbige Linie unten ist jetzt ein Hintergrund statt `::before`, sie folgt so weiter dem Radius der Kachel. Anwendungen, die `lux-tile mat-card::before` überschreiben, sollten das prüfen.
  - Entfallen: `--lux-theme-tile-ac-hover-bg-color` und `--lux-theme-tile-ac-hover-border-color` (der Verlauf entfällt).
- Issue #407: Component Tokens der Welle 6 (App-Footer, App-Header, Datei-Upload, Stepper-Large, Paginator) nach neuer Namenskonvention anlegen
  - **Umbenannt (Alias vorhanden):** `--lux-component-app-footer-background-color` und `-app-footer-border-color` (bisher `--lux-theme-app-footer-bg` und `-app-footer-border-color`), `--lux-component-app-header-background-color` und `-app-header-item-border-radius` (bisher `--lux-theme-app-header-bg` und `-app-header-item-border-radius`), `--lux-component-file-upload-item-background-color`, `--lux-component-stepper-large-backdrop-background-color`, `-nav-item-{active,completed,disabled,not-touched}-background-color` und `-text-color` (bisher `-bg`, `-fc` bzw. `-fg`), `-nav-item-font-weight`, `-nav-item-number-background-color` und `-nav-item-number-padding` (bisher `-nav-item-number-container-*`). Die bisherigen Namen sind **deprecated** (entfallen mit Version 23).
  - Aus den neuen Einzel-Tokens zusammengesetzt (gleicher Wert, **deprecated**): `--lux-theme-file-upload-padding`, `-item-margin`, `-item-border-bottom` und `-item-disabled-border-bottom`.
  - Neu: `--lux-component-app-header-ac-background-color` (Nav-Bar von `lux-app-header-ac`) mit der Utility-Klasse `.lux-bg-header-ac`, für den Datei-Upload `drop-zone-background-color`, `drop-zone-focus-state-layer-color`, `error-padding-*`, `error-border-radius`, `item-padding-{top,right,bottom,left}`, `item-border-*`, `item-container-*` und `item-disabled-*` als Breite, Farbe und Radius getrennt, für Stepper-Large `nav-item-icon-*`, `nav-item-mobile-*`, `nav-item-touched-text-color`, `nav-item-border-radius`, `mobile-header-font-size` und `mobile-nav-header-font-size`, für den Paginator `container-height`, `page-size-select-width`, `page-size-select-height`, `text-font-size`, `text-color`, `icon-color` und `icon-disabled-color`.
  - Ohne Alias, weil der neue Name einen anderen Wert hat oder der Wert aufgeteilt ist (alte Namen behalten ihren Wert, **deprecated**): `--lux-theme-file-upload-background-image`, `-item-container-border`, `-item-disabled-container-border`, `-item-padding`, `-item-border` und `-item-disabled-border`, `--lux-theme-stepper-large-nav-item-font-size`, `-nav-item-line-height`, `-nav-item-completed-font-size`, `-completed-font-weight`, `-completed-line-height`, `-completed-icon-width`, `-completed-icon-height`, `-nav-item-number-container-width`, `-height`, `-radius` und `--lux-theme-stepper-large-completed-fc`.
  - Ohne Nachfolger (**deprecated**, behalten ihren Wert): `--lux-theme-file-upload-item-border-bottom-left-radius`, `-item-border-bottom-right-radius` und `--lux-theme-stepper-large-nav-item-completed-icon-margin`.
  - **Breaking Change:** App-Footer, App-Header, `lux-app-header-ac`, Datei-Upload, Dateiliste, Stepper-Large, Paginator und die Utility-Klassen `.lux-bg-header`, `.lux-bg-footer`, `.lux-app-header-bg` und `.lux-app-footer-bg` lesen nur noch die neuen Namen. Überschreibungen der alten Namen wirken dort nicht mehr.
  - **Wert geändert (Breaking, Figma führt):**
    - App-Footer: Padding 8 px oben und unten und 24 px seitlich, mobil 4 px ringsum (bisher 16 px, mobil 8 px, über die Klassen `lux-p-3` und `lt-md:lux-p-2` im Template), 24 px zwischen Version und Links. Die Version hat kein eigenes Padding mehr (bisher `0 16px`).
    - `lux-app-header-ac`: Die Nav-Bar liest `--lux-component-app-header-ac-background-color` (Green `#e3ebf5` wie der App-Footer statt weiß, der alte `lux-app-header` bleibt weiß). Abstand der Aktionen 16 px, auch mobil (bisher 8 px, mobil 4 px), Abstand der Nav-Items 16 px statt `1em`, der Titel mobil mit Gewicht 500 (bisher 400).
    - Stepper-Large: Abstände 32 px statt 30 px, Rahmen `--lux-base-border-color` (Green `#003366` mit 10 % statt `#e5e2e1`), 16 px zwischen Zahl bzw. Icon und Label, Icons in Green 24 px statt 23 px (mobil 18 px in beiden Themes), die Zahl eines bearbeiteten Schritts in Green weiß (`nav-item-touched-text-color`), der Zahlenkreis mobil in Green mit Radius 18 px statt rund, Fokusrahmen über `--lux-base-focus-outline-*`.
    - Datei-Upload: Padding der Einträge Authentic 12/16/12/20 px statt 11/15/11/26 px, Green 18/16/18/24 px statt 18/15/18/26 px. Die Drop-Zone ist eine Fläche (`drop-zone-background-color`) statt Verlauf, Ziehen und Fokus legen eine Zustandsfläche darüber. Der Fehlerkasten hat eigenes Padding (Authentic 12 px, Green 16 px oben und unten, 16 px rechts, links wie die Einträge) und Radius 4 px, die Farbe kommt aus `--lux-primitive-palette-error-20`. Radien der Einträge und der Liste nach Figma (Green 4 px statt 14 px). Drop-Zone und Einträge haben die Schrift `--lux-base-text-body-font-size` (Green 18 px statt 16 px).
    - Dateiliste (`lux-file-list`): Fokusrahmen der Karte mit `--lux-component-card-border-radius` (Green 16 px statt 14 px).
    - Paginator: Das Select für die Seitengröße ist eine Box mit dem Rahmen der Formularfelder (`--lux-component-form-border-*`) statt eines Unterstrichs. Labels in Green `#003366` (`text-color`), aktive Icons in Green `#003366` (`icon-color`), Schrift 12 px und Select 40 px hoch in beiden Themes.
    - `lux-quill`: Der Platzhalter hat die Farbe der Formular-Platzhalter (`--lux-component-form-placeholder-text-color`, im Zustand disabled `--lux-component-form-disabled-text-color`) und ist nicht mehr kursiv.
  - Der alte `lux-app-header` liest nur noch neue Namen. Außer den folgenden Fehlerbehebungen ändert sich sein Aussehen nicht.
  - Fehlerbehebung: Im mobilen `lux-app-header` steht das Kürzel des Benutzernamens in einem runden Kreis (24 px) in der Primärfarbe mit `--lux-base-primary-content-color` als Schrift. Bisher war es ein Oval mit Rahmen ohne Füllung, weil die Farben aus `--mdc-theme-primary` und `--mdc-theme-on-primary` kamen, die es seit Material 3 nicht mehr gibt.
  - Fehlerbehebung: Im mobilen `lux-app-header` stehen Kürzel und Pfeil nebeneinander mittig im Button. Bisher stand das Kürzel über dem Pfeil, ragte über den Button hinaus und saß wegen `margin-right: 5px` links von der Mitte.
  - Fehlerbehebung: Die senkrechte Trennlinie vor dem Benutzermenü im `lux-app-header` (`.lux-show-border`) hat die Farbe der Divider (`--lux-component-divider-color`) statt der Primärfarbe.
  - Fehlerbehebung: Im Zustand disabled ist der Link der Drop-Zone von `lux-file-upload` in Green ausgegraut (`--lux-base-text-disabled-color`) und reagiert nicht mehr auf Hover. Bisher behielt er Linkfarbe und Hover-Fläche der globalen Link-Regel.
- Abstandsklassen auf der Spacing-Skala
  - Neu: Padding-Klassen `lux-p-space-N` und `lux-p[t,b,l,r]-space-N` (auch mit Breakpoint-Präfix) mit dem Wert `--lux-primitive-spacing-N`, wie die Margin-Klassen `lux-m*-space-N` aus Issue #398.
  - **Deprecated:** `lux-m-N`, `lux-m[t,b,l,r]-N`, `lux-p-N` und `lux-p[t,b,l,r]-N` (Stufen 0 bis 6, Zweierpotenzen von 0 bis 64 px, auch mit Breakpoint-Präfix). Sie entfallen mit Version 23 und wirken bis dahin unverändert. Nachfolger mit demselben Wert: 0 → `space-0`, 1 → `space-0-5`, 2 → `space-1`, 3 → `space-2`, 4 → `space-4`, 5 → `space-8`, 6 → `space-16` (z. B. `lux-mb-3` → `lux-mb-space-2`). Das Update-Schematic stellt die Klassen in eigenen Dateien um.
  - Bei den space-Klassen gewinnt die Seitenklasse gegen die Kurzform (`lux-p-space-4 lux-pt-space-0` ergibt oben 0). Bei den alten Klassen gewann wegen der Reihenfolge im CSS meist die Kurzform. Das gilt auch für die Margin-Klassen aus Issue #398, dort konnte bisher je nach Stufe die Kurzform gewinnen.

## Version 21.11.0

### Issues

- Issue #356: Session-Timer: Warn-Dialog erscheint nach Verlängerung der Session nicht erneut (#370)
- Issue #361: Rechtschreibfehler im Lizenztext (#364)
- Issue #363: Der Hinweis im Tour-Hint wird (bei kleinen Bildschirmen) abgeschnitten (#368)

## Version 21.10.0

### Issues

- Issue #292: WYSIWYG-Editor quill.js als Komponente anbieten (#335)
- Issue #293: lux-menu erweitern, die Divider auch im Extended-Menu anzeigen (#340)
- Issue #315: lux-menu-item: luxLoading (Spinner) wie bei lux-button (#325)
- Issue #327: Lux-Badge: Farben an die Figma-Vorlage angleichen (#328)
- Issue #329: Kontrastoptimierte Farben und Muted-Variante für die Progressbar (#345)
- Issue #336: Text aus lux-popup läuft bei zu langem Text ohne Leerzeichen aus dem Rahmen (#337)
- Issue #338: Button-Toggle bricht nicht um (#339)
- Issue #343: Lange Multi Line Bread Crump mit unterschiedlicher Einrückung (#347)

## Version 21.9.0

### Issues

- Issue #38: Neue Komponente lux-chat
- Issue #230: Neue lux-panel-Komponente mit Header-Buttons, CDK-basiert, WCAG-konform (#299)
- Issue #270: Neue Komponente lux-list-select für Single- und Multiselect mit einheitlichem Styling (#301)
- Issue #277: lux-card: overflow-y hidden am Card-Content verhindert position sticky innerhalb von Cards (#287)

## Version 21.8.0

### Issues

- Issue #264: Weitere Farbpaletten dem Theme hinzugefügt (#273)
- Issue #267: lux-sr-only auf das clip-Muster umgestellt
- Issue #269: lux-table deaktiviert die alternierenden Zeilenfarben bei semantischer Hervorhebung und nutzt zur Zeilentrennung horizontale Trennlinien (#280)

## Version 21.7.0

### Issues

- Issue #247: Menu-Panels-Items analog zu Button-Farben darstellen (#258)
- Issue #248: Muted-Colors für Badges anbieten (#260)

## Version 21.6.0

### Issues

- Issue #128: Eigene Paginator Komponente im Lux Components Design (#243)
- Issue #189: lux-menu-panel soll auch rechteckige Icons anzeigen können (#239)
- Issue #237: Umstellung Anrede und Dialoge (#255)
- Issue #242: Lookup-autocomplete-ac Text zurücksetzen (#244)

## Version 21.5.0

### Issues

- Issue #167: lux-tabs: Notification soll in andern Farben darstellbar sein (#231)
- Issue #168: Neue Komponente Timepicker (#236)
- Issue #227: Neue Utility-Klassen aus Camara-Components übernehmen (#235)

## Version 21.4.0

### Issues

- Issue #18: lux-checkbox-container: Erweiterung (#219)
- Issue #127: Erweiterung des Tenant-Logo um Fehlerbehandlung (#229)
- Issue #154: Lux-Stepper überarbeiten (#228)
- Issue #182: Lux-Card: Card-Actions werden bei mobiler Ansicht nicht übereinander angezeigt (#209)
- Issue #190: lux-message-box: die Paginator-Background-Color auf Transparent setzen (#211)
- Issue #201: Scrollbar in einzeiligen Snackbars wenn in Edge geöffnet (#213)
- Issue #202: Layout-Bruch in LUX-Menu Einträgen mit Icons in Firefox (#214)
- Issue #203: lux-message-box im ausklappbaren Bereich von lux-card (#215)
- Issue #223: lux-accordion - Panel-Ränder nicht sichtbar (#224)

## Version 21.3.0

### Issues

- Issue #166: Feinschliff Styletokens v21 (#187)
- Issue #183: LuxDialogService: Error in ui when setting percentage for width/height in dialogConfig (#186)

## Version 21.2.0

### Issues

- Issue #141: Selectable Filter (#158)
- Issue #155: reine Icon-Buttons (#175)
- Issue #169: Neue Komponte "Button-Toggle" (#173)
- Issue #170: Neue Komponente "Cookie Consent" (#172)

## Version 21.1.0

### Issues

- Issue #156: Chips mit langem Inhalt laufen aus der Ansicht (#163)
- Issue #153: Enhance lux-breadcrumb component with multi-line support … (#159)
- Issue #161: Dialog Breite einstellen funktioniert nicht (#162)

## Version 21.0.0

### Issues

- Issue #7: Session Countdown
- Issue #62: Komponenten lux-link und lux-link-plain sollen sich wie HTML-Anchor-Tags verhalten (#149)
- Issue #68: Umstellung auf Angular v20
- Issue #75: Readonly-Status der Form-Controls soll optisch überarbeitet werden (#150)
- Issue #108: I18N auf Transloco umstellen (#115)
- Issue #121: Farbe des Nativen Links entspricht nicht den Themefarben (#142)
- Issue #122: Umstellung auf das neue Material-Theme 3 inklusive Design Tokens (#136)
- Issue #129: Neue Popup-Komponente (Tooltip-/Popover-ähnlich) (#140)
- Issue #134: Erweiterung Button-Komponente: luxDisabledAria & ClickNotAllowed Event (#145)
- Issue #137: Umstellung auf Angular v21 (#147)
- Issue #157: Finalisierung Release v21: Bugfixes, Dokumentation, Updater,... (#160)

## Version 19.3.0

### Issues

- Issue #110: Bei hohem Kontrast fehlt das Öffnen-Icon des LUX-Selects (#123)

## Version 19.2.0

### Issues

- Issue #67: lux-menu-panel neue Optionen einführen
- Issue #93: Filter ist nicht barrierefrei (#120)
- Issue #101: Kontraste im Green Theme (#107)
- Issue #102: Text Overflow in Tiles und Panels (#106)
- Issue #113: Farbe der zweiten Zeile im großen Menü Panel korrigieren
- Issue #117: LUX-Tile verwendet die noch Schriftart "Roboto" (#118)

## Version 19.1.0

### Issues

- Issue #12: LuxTable: Spalten ein- und ausblenden (#103)
- Issue #88: Stylingklassen für Texthighlight (#92)
- Issue #94: Master-Detail ist nicht barrierefrei (#96)
- Issue #99: Lux-Card: Unerwünschtes Padding und Ausrichtung der Action-Buttons

## Version 19.0.1

### Issues

- Issue #86: Fehlermeldungen in editierbaren Tabellen verschoben (#87)

## Version 19.0.0

### Issues

- Issue #36: LUX-Componentsversion 19 umsetzen
