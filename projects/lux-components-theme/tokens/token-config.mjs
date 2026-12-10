// Manuelle Ausnahmen zur Token-Tabelle (Token-Umbenennung.csv), gelesen von scripts/generate-tokens.mjs und scripts/check-tokens.mjs.
// Jede Ausnahme braucht eine Begründung. Die Tabelle selbst wird nicht von Hand geändert (Quelle: Doku-Repository design-system).

export default {
  // Alte Namen ohne Alias: Zusammenführung mit verschiedenen Werten. Der alte Name bleibt eigenständig und ist @deprecated.
  noAlias: {
    '--lux-focus-state-layer-color':
      'primary mit 12 %, das Base Token --lux-base-focus-state-layer-color nutzt die Option-Schicht (secondary-container mit 12 %)',
    '--lux-theme-panel-option-selected-state-layer-color':
      'Green: color-mix 12 %, das Base Token --lux-base-selected-background-color hat wie --lux-theme-selected-bg-color #e3ebf5',
    // Issue #395: Der neue Name folgt jetzt Figma, der alte behält seinen Wert (src/base-templates/tokens/_deprecated-values.scss).
    '--lux-theme-warn-20': '#395: Primitive folgt der Figma-Palette error (#690006), bisher Material #690005',
    '--lux-theme-warn-25': '#395: Primitive folgt der Figma-Palette error (#7d0008), bisher Material #7e0007',
    '--lux-theme-warn-30': '#395: Primitive folgt der Figma-Palette error (#93000c), bisher Material #93000a',
    '--lux-theme-warn-35': '#395: Primitive folgt der Figma-Palette error (#a9000f), bisher Material #a80710',
    '--lux-theme-warn-40': '#395: Primitive folgt der Figma-Palette error (#c00013), bisher Material #ba1a1a',
    '--lux-theme-warn-60': '#395: Primitive folgt der Figma-Palette error (#ff544a), bisher Material #ff5449',
    '--lux-theme-warn-70': '#395: Primitive folgt der Figma-Palette error (#ff897e), bisher Material #ff897d',
    '--lux-theme-contrast-custom-red': '#395: --lux-base-extended-red-high-contrast-color liest error-35 (Figma #a9000f), bisher #a80710',
    '--lux-theme-custom-red': '#395: --lux-base-extended-red-color ist in Authentic jetzt error-40 (#c00013), bisher #ad000f',
    '--lux-theme-custom-yellow': '#395: --lux-base-extended-yellow-color ist in Green jetzt brand-warning (#fdc600), bisher #fbd12c',
    '--lux-theme-custom-yellow-80': '#395: Primitive yellow-80 folgt Figma (#fbd12c), bisher Material #f5bf00',
    '--lux-theme-accent-90': '#395: Primitive tertiary-90 folgt Figma (#b2f2b3), bisher Material #90f99b',
    '--lux-theme-custom-lightblue-70': '#395: Primitive lightblue-70 ist in Figma die Ausgangsfarbe #4fa8e8, bisher Material #33b5ff',
    '--lux-theme-custom-orange-60': '#395: Primitive orange-60 ist in Figma die Ausgangsfarbe #fc791f, bisher Material #ed6900',
    '--lux-theme-custom-pink-60': '#395: Primitive pink-60 ist in Figma die Ausgangsfarbe #fc6b85, bisher Material #ff45a0',
    '--lux-theme-custom-purple-40': '#395: Primitive purple-40 ist in Figma die Ausgangsfarbe #715289, bisher Material #664db2',
    '--lux-theme-contrast-custom-purple':
      '#395: extended-purple-high-contrast-color ist in Figma neutral-variant-10 (#191c21), bisher #1c1b1b',
    '--lux-theme-contrast-custom-yellow': '#395: extended-yellow-high-contrast-color ist in Green brand-warning (#fdc600), bisher #fbd12c',
    '--lux-theme-focus-color': '#395: --lux-base-focus-state-layer-color ist in Figma 10 % (Green aus brand-primary-400), bisher 12 %',
    '--lux-theme-panel-option-focus-state-layer-color': '#395: --lux-base-focus-state-layer-color ist in Figma 10 %, bisher 12 %',
    '--lux-theme-focus-state-layer-opacity':
      '#395: --lux-base-focus-state-layer-opacity ist jetzt primitive/opacity/10 (Tabelle: Wertänderung 0.12 → 0.10, M3 focus)',
    '--lux-theme-selected-bg-color':
      '#395: --lux-base-selected-background-color ist in Authentic 16 % (Figma), bisher 12 %; Altwert je Theme in _variables.scss',
    '--lux-theme-custom-on-green': '#395: --lux-base-extended-green-content-color ist in Green jetzt #003366 (Figma), bisher #1c1b1b',
    '--lux-theme-app-border-color': '#395: --lux-base-border-color ist in Green jetzt #003366 mit 10 %, bisher #e5e2e1',
    '--lux-theme-hover-color': '#395: --lux-base-hover-state-layer-color ist in Green jetzt brand-primary-400 mit 8 %',
    '--lux-theme-panel-option-hover-state-layer-color':
      '#395: --lux-base-hover-state-layer-color ist in Green jetzt brand-primary-400 mit 8 %'
  },

  // Alias-Ziel je Theme, wenn die Themes verschiedene Stufen brauchen. Primitives haben keine Modi,
  // deshalb zeigt der alte Name je Theme auf die Stufe mit seinem bisherigen Wert.
  themeAliases: {
    authentic: {
      '--lux-theme-radius-lg': '--lux-primitive-radius-4',
      '--lux-theme-radius-xl': '--lux-primitive-radius-6'
    },
    green: {
      '--lux-theme-radius-lg': '--lux-primitive-radius-4-5',
      '--lux-theme-radius-xl': '--lux-primitive-radius-5'
    }
  },

  // Neue Namen aus der Tabelle, die es im Code bewusst nicht gibt (Präfix oder genauer Name).
  // Seit design-system a6440de führt die Tabelle primitive/font/style-* ohne CSS-Namen, die Ausnahme ist entfallen.
  notInCode: {},

  // Letzte umgesetzte Welle der Übergabe. Zeilen späterer Wellen bleiben unberücksichtigt (kein Token, kein Alias, keine Prüfung).
  // Welle 6 seit Issue #407.
  maxWelle: 6,

  // Component Tokens (Issue #395): Korrekturen zur Übergabe-Tabelle (Uebergabe-Component-Tokens.csv).
  // ref: Verweis in beiden Themes, css: CSS-Wert je Theme, value: erwarteter Wert je Theme, art: ersetzt die Art aus der Tabelle.
  // Seit token-umbenennung-v1.2 führt die Übergabe Badge, Messagebox und Leuchtrand mit Quelle „Entscheidung“ und Verweis,
  // seit v1.3 auch label-margin und message-margin; die früheren Korrekturen sind entfallen.
  handoverOverrides: {
    '--lux-component-form-error-box-shadow': {
      css: {
        authentic: '0 0 0 1px var(--lux-component-form-error-border-color) inset',
        green: '0 0 0 2px var(--lux-component-form-error-border-color), 0 0 4px 2px var(--lux-component-form-error-border-color)'
      },
      reason:
        'Die Übergabe nennt den Verweis form/error-border-color und den aufgelösten Schatten; der Generator setzt den Verweis nur für ganze Werte ein'
    },
    // Issue #406 (Welle 5), Antworten des Designs vom 04.12.2026 (design-system 6637898, Komponente-Container-Dialoge.md, 6e)
    '--lux-component-accordion-aria-panel-box-shadow': {
      css: {
        authentic: '0 0 0 var(--lux-component-accordion-aria-panel-outline-width) var(--lux-base-border-outline-variant-color)',
        green: '0 0 0 var(--lux-component-accordion-aria-panel-outline-width) var(--lux-base-border-outline-variant-color)'
      },
      reason:
        'Die Übergabe nennt nur den aufgelösten Wert; gemeint ist die Zusammensetzung aus panel-outline-width und der Rahmenfarbe outline-variant'
    },
    // Die Übergabe führt die Textfarben des Aria-Accordions als "Code bisher" ohne Verweis. Im Code lasen sie
    // --lux-theme-dark-primary-text (heute --lux-base-text-primary-color), wie die Textfarben des Accordions.
    ...Object.fromEntries(
      ['accent', 'neutral', 'primary', 'warn'].flatMap((v) =>
        ['text-color', 'description-text-color'].map((p) => [
          `--lux-component-accordion-aria-header-${v}-${p}`,
          {
            ref: '--lux-base-text-primary-color',
            reason: 'Übergabe ohne Verweis (Code bisher); bisher --lux-theme-dark-primary-text, gleicher Wert'
          }
        ])
      )
    ),
    '--lux-component-tile-hover-text-color': {
      ref: '--lux-base-tertiary-container-content-color',
      reason:
        'Übergabe Green ohne Verweis (Entscheidung 04.12.2026: Wert wie der Code); der Code las in beiden Themes on-tertiary-container'
    },
    '--lux-component-tile-ac-background-color': {
      value: { authentic: '#f9f9ff', green: '#fdfbff' },
      reason:
        'Green: container-medium liefert bis zum Ticket "Brücke" den Material-Wert #fdfbff (Figma #f9f9ff), bekannte Abweichung wie --lux-base-surface-container-medium-color'
    },
    '--lux-component-accordion-aria-panel-border-bottom-color': {
      value: { authentic: '#e5e2e1', green: '#e5e2e1' },
      reason:
        'Green: outline-variant liefert bis zum Ticket "Brücke" den Material-Wert #e5e2e1 (Figma #eff3f6), bekannte Abweichung, bestätigt vom Design am 04.12.2026'
    },
    // Issue #407 (Welle 6)
    '--lux-component-stepper-large-nav-item-number-background-color': {
      css: {
        authentic: 'var(--lux-base-surface-container-lowest-color)',
        green: 'var(--lux-primitive-brand-gray-light)'
      },
      reason:
        'Übergabe ohne Verweis (Code bisher); gleiche Werte und Verweise wie nav-item-not-touched-background-color (der Zahlenkreis liegt auf dieser Fläche)'
    }
  },

  // Badge- und Messagebox-Farben hängen in Figma an base/extended/* (Status-Feedback, Abschnitt 1 und 4). Für Zeilen ohne
  // Verweis setzt der Generator den passenden extended-Verweis; check-tokens.mjs prüft, dass der Wert dem der Übergabe
  // entspricht. Zeilen mit abweichendem Wert behalten per handoverOverrides (noExtendedRef) den Wert der Übergabe.
  extendedRefs: {
    pattern: '^--lux-component-(?:badge|message-box)-(\\w+)-(background-color|content-color|muted-background-color|muted-content-color)$',
    roles: {
      'background-color': '',
      'content-color': '-content',
      'muted-background-color': '-container',
      'muted-content-color': '-container-content'
    }
  },

  // Neue primitive/base-Namen, die nicht in der Tabelle stehen (die Tabelle führt sie ohne CSS-Namen).
  notInTable: {
    '--lux-base-surface-variant-color':
      'Tabelle: --mat-sys-surface-variant "Code-Alias bei Bedarf später"; #395 braucht es für --lux-component-toggle-unselected-track-color',
    '--lux-base-surface-inverse-color':
      'Tabelle: --mat-sys-inverse-surface "Code-Alias bei Bedarf später"; seit v1.2 zeigt --lux-component-snackbar-background-color darauf',
    '--lux-base-surface-container-low-color':
      'Tabelle: --mat-sys-surface-container-low "Code-Alias bei Bedarf später"; #406 braucht es für --lux-component-tile-background-color (Entscheidung Design 04.12.2026)'
  },

  // Primitives und Base Tokens, die bewusst vom Figma-Export abweichen (je Theme). Diese Base Tokens lesen bis zum Ticket
  // "Brücke" die Material-Rollen --mat-sys-*. Stellt man sie vorher auf Figma um, hätten Lux- und Material-Komponenten
  // verschiedene Werte. Design-Entscheidung 30.11.2026: Figma gilt, die Brücke stellt beide gemeinsam um (Breaking in Green).
  figmaDeviations: {
    '--lux-base-border-outline-variant-color': {
      green: 'Brücke: Figma brand/gray-light #eff3f6, Material outline-variant #e5e2e1'
    },
    '--lux-base-surface-container-highest-color': {
      green: 'Brücke: Figma palette/primary/90 #d5e3ff, Material surface-container-highest #ecf1ff'
    },
    '--lux-base-surface-container-medium-color': {
      green: 'Brücke: Figma palette/primary/98 #f9f9ff, Material surface-container #fdfbff'
    }
  },

  // Alte Namen, deren Wert sich bewusst ändert (Entscheidung des Designs). Der Alias bleibt, check-tokens.mjs vergleicht
  // mit dem neuen Wert statt mit code-tokens-vorher.json.
  changed: {
    '--lux-theme-app-headline-font': {
      green: 'Korb, "Blogger Sans", Helvetica, Arial, sans-serif',
      reason:
        'Design 27.11.2026: Stack mit Korb vorne, danach Blogger Sans (wie Figma). Bisher Korb, "Source Sans Pro", …; ohne Korb zeigen Überschriften in Green jetzt Blogger Sans'
    },
    '--lux-theme-tabs-text-font': {
      green: 'Korb, "Blogger Sans", Helvetica, Arial, sans-serif',
      reason: 'liest --lux-theme-app-headline-font; in Figma zeigt component/tabs/font-family in Green ebenfalls auf headline-font-family'
    }
  },

  // Bestandsnamen, die mit Issue #395 oder #404 gelöscht sind (Art "Entfällt" in der Tabelle, im Code nicht mehr gelesen).
  removed: {
    '--lux-theme-badge-white': 'kein weißes Badge in SCSS und Figma, LuxBadgeColor kennt white nicht',
    '--lux-theme-badge-on-white': 'kein weißes Badge in SCSS und Figma, LuxBadgeColor kennt white nicht',
    '--lux-theme-form-control-buffer': 'im Code nirgends gelesen',
    '--lux-theme-form-control-textarea-padding':
      'v1.4 (Entscheidung 30.11.2026): Innenabstand von lux-textarea und lux-quill ergibt sich aus form/height und input-line-height',
    '--lux-theme-form-control-textarea-dense-padding':
      'v1.4 (Entscheidung 30.11.2026): Innenabstand von lux-textarea und lux-quill ergibt sich aus form/dense-height und input-line-height',
    '--lux-theme-panel-option-min-height': 'nirgends gelesen, das Menü nutzt menu-panel-option-min-height',
    '--lux-theme-panel-option-padding': 'nirgends gelesen, das Menü nutzt menu-panel-option-padding',
    '--lux-theme-snackbar-border-radius':
      'mit Issue #386 in 22.0.0 eingeführt und nie ausgeliefert; ersetzt durch --lux-component-snackbar-border-radius (4 px statt 8 px, v1.2)',
    '--lux-theme-snackbar-width':
      'mit Issue #386 in 22.0.0 eingeführt und nie ausgeliefert; ersetzt durch --lux-component-snackbar-width (v1.2)',
    // Issue #404 (Welle 4)
    '--lux-theme-menu-panel-option-min-height':
      'v1.6 (Entscheidung 02.12.2026): Die Menüzeile folgt der Optionszeile, Mindesthöhe aus --lux-component-option-min-height',
    '--lux-theme-menu-panel-option-padding':
      'v1.6 (Entscheidung 02.12.2026): kein vertikales Padding mehr, Inhalt zentriert; luxMenuPanelLarge behält 12 px (--lux-primitive-spacing-3)',
    // Issue #406 (Welle 5)
    '--lux-theme-tile-ac-hover-bg-color':
      'v1.8 (Entscheidung 03.12.2026): kein Verlauf im Hover, die Kachel nutzt --lux-component-tile-ac-background-color und die Zustandsfläche',
    '--lux-theme-tile-ac-hover-border-color':
      'v1.8 (Entscheidung 03.12.2026): Rahmen im Hover bleibt --lux-base-border-color, der Fokus nutzt --lux-base-focus-outline-color'
  },

  // Bestandsnamen, die in der Tabelle fehlen. Sie gehören nicht zu primitive/base und bleiben bis zur Ergänzung der Tabelle unverändert.
  unmapped: {}
};
