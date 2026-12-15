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

Breaking Changes und Hinweise zur Aktualisierung stehen im [Update-Guide v22](https://github.com/IHK-GfI/lux-components-workspace/wiki/Update-Guide-v22).

- Issue #249: Styling-Klassen enthalten "!important" (#380)
- Issue #252: Custom Trigger-Korrektur für LuxMenu hinzugefügt, Fokus-Ring-Problem behoben und Tests erweitert (#348)
- Issue #288: Umstellung auf Angular v22
- Issue #289: Components inklusive Tests auf den aktuellen Angular-Standard migrieren (#309)
- Issue #291: Skeleton-Komponente und Ladezustand in die LUX-Components integrieren (#415)
- Issue #306: `@angular/animations` durch `animate.enter` / `animate.leave` (CSS-basiert) ersetzen (#382)
- Issue #351: Darstellung des Leave-Guards auf Mobilgeräten ist fehlerhaft (#378)
- Issue #352: Dokumentierte Layout-Klassen werden vom Theme nicht erzeugt (#353)
- Issue #366: CSP-Kompatibilität: statische style-Attribute in Templates entfernen (style-src-attr) (#385)
- Issue #375: Datums- und Zeitwerte ohne Zeitzone (lux-datepicker, lux-timepicker) (#376)
- Issue #386: Mehrere Snackbar-Meldungen gleichzeitig ermöglichen (#393)
- Issue #388: Angular-Update auf 22.2 inklusive Auflösung der zirkulären Abhängigkeiten (#389)
- Issue #394: Design-Tokens nach neuer Namenskonvention anlegen, alte Namen als Alias erhalten (#402)
- Issue #395: Component-Tokens der Komponenten aus Welle 1–3 nach neuer Namenskonvention anlegen (#401)
- Issue #398: Überschriften h1 bis h6 und .lux-h1 bis .lux-h6 auf Typografie-Tokens umstellen, Margins entfallen (#403)
- Issue #399: lux-chips: Radius, Textfarbe auf Accent, Variante Neutral und Warn-Füllung an Figma angleichen (#405)
- Issue #404: Component-Tokens der Komponenten aus Welle 4 (Tabs, Breadcrumb, Menü, Navigationsmenü) nach neuer Namenskonvention anlegen (#408)
- Issue #406: Komponenten-Welle 5 (Container und Dialoge) (#411)
- Issue #407: Komponenten-Welle 6 (App-Footer, App-Header, Datei-Upload, Stepper-Large, Paginator) (#414)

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
