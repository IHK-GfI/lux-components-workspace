import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { parse } from 'jsonc-parser';
import { styleText } from 'node:util';
import { findDateValueUsages, findUsages, LuxUsagePattern } from '../../utility/date-values-check';
import { logInfo, logSuccess, logWarn } from '../../utility/logging';
import { Options } from '../../utility/types';

export const REPORT_FILE = 'lux-update-22-bericht.md';
export const PROMPT_FILE = '.github/prompts/lux-update-22.prompt.md';
export const UPDATE_GUIDE_URL = 'https://github.com/IHK-GfI/lux-components-workspace/wiki/Update-Guide-v22';

/**
 * Die Kategorien des Berichts in der Reihenfolge der Ausgabe. Der Anker verweist auf den Abschnitt im Update-Guide v22.
 */
export const CATEGORIES = {
  project: { title: 'Veraltetes Projekt', anchor: 'veraltete-projekte' },
  config: { title: 'Konfiguration', anchor: 'konfiguration' },
  signals: { title: 'Signal-Inputs und -Outputs', anchor: 'signal-inputs-und--outputs' },
  forms: { title: 'Formulare und Signal Forms', anchor: 'formulare-und-signal-forms' },
  dates: { title: 'Datums- und Zeitwerte ohne Zeitzone', anchor: 'datums--und-zeitwerte-ohne-zeitzone' },
  snackbar: { title: 'Snackbar', anchor: 'snackbar' },
  animations: { title: 'Animationen', anchor: 'animationen' },
  options: { title: 'Entfernte Optionen', anchor: 'entfernte-optionen' },
  menu: { title: 'Default-Trigger von lux-menu', anchor: 'default-trigger-von-lux-menu' },
  optionLabel: { title: 'Default von luxOptionLabelProp', anchor: 'default-von-luxoptionlabelprop' },
  chips: { title: 'Farben von lux-chips', anchor: 'farben-von-lux-chips' },
  styling: { title: 'Styling', anchor: 'styling' },
  tokens: { title: 'Design-Tokens', anchor: 'design-tokens' },
  tests: { title: 'Test-Utilities', anchor: 'test-utilities' },
  ac: { title: 'Komponenten ohne "-ac" (optional)', anchor: 'komponenten-ohne--ac' }
} as const;

export type LuxV22Category = keyof typeof CATEGORIES;

export interface LuxV22Pattern extends LuxUsagePattern {
  category: LuxV22Category;
  /** Nur die erste Fundstelle pro Datei melden (z.B. bei Klassennamen, die auch im Import stehen). */
  oncePerFile?: boolean;
}

export interface LuxV22Finding {
  category: LuxV22Category;
  filePath: string;
  line: number;
  hint: string;
  /** Kurzfassung für die Warnung auf der Konsole (nur Kategorie "project"). */
  summary?: string;
}

/** Ein Suchmuster für ein veraltetes Projekt, mit Kurzfassung für die Warnung auf der Konsole. */
interface LuxOutdatedPattern extends LuxUsagePattern {
  summary: string;
}

const SUMMARY_BUILDER = 'Kein Application Builder (@angular/build:application) in der angular.json';
const SUMMARY_STANDALONE = 'NgModules statt Standalone (bootstrapModule, @NgModule, standalone: false)';
const SUMMARY_APP_CONFIG = 'Die Datei app.config.ts fehlt';
const SUMMARY_OLD_FILES = 'Dateien aus der Projektstruktur vor Angular 15';

/** Dateien aus der Projektstruktur vor Angular 15 (unter sourceRoot) mit ihrem Hinweis, falls sie nicht leer sind. */
const OLD_FILE_HINTS: Record<string, string> = {
  'polyfills.ts':
    'Die Datei stammt aus der Projektstruktur vor Angular 15. Polyfills gehören unter "polyfills" in die angular.json. ' +
    'Den Inhalt dorthin übernehmen, dann die Datei und ihre Verweise (angular.json, tsconfig*.json) entfernen.',
  'test.ts':
    'Die Datei stammt aus der Projektstruktur vor Angular 15, der Test-Builder braucht sie nicht mehr. ' +
    'Eigene Initialisierungen daraus prüfen, dann die Datei und ihre Verweise (angular.json, tsconfig*.json) entfernen.'
};

/** Suchmuster für Projekte, die noch nicht auf Standalone umgestellt sind (ohne .spec.ts). */
const OUTDATED_PATTERNS: LuxOutdatedPattern[] = [
  {
    regexp: /\bbootstrapModule\s*\(/,
    fileEndings: ['.ts'],
    summary: SUMMARY_STANDALONE,
    hint:
      'Die Anwendung startet über ein NgModule (bootstrapModule). Auf Standalone umstellen: "ng g @angular/core:standalone-migration" ' +
      '(drei Durchläufe, zuletzt "Bootstrap the application using standalone APIs"), danach die Provider in app.config.ts auslagern.'
  },
  {
    regexp: /@NgModule\s*\(/,
    fileEndings: ['.ts'],
    summary: SUMMARY_STANDALONE,
    hint: 'NgModule. Auf Standalone umstellen ("ng g @angular/core:standalone-migration", Durchlauf "Remove unnecessary NgModule classes").'
  },
  {
    regexp: /\bstandalone\s*:\s*false\b/,
    fileEndings: ['.ts'],
    summary: SUMMARY_STANDALONE,
    hint:
      'Komponente, Direktive oder Pipe ohne Standalone. Auf Standalone umstellen ' +
      '("ng g @angular/core:standalone-migration", Durchlauf "Convert all components, directives and pipes to standalone").'
  }
];

/** Die Selektoren mit "-ac", die ab Version 22 deprecated sind (lux-app-header-ac, lux-tile-ac und lux-lang-select-ac bleiben). */
const DEPRECATED_AC_SELECTORS = [
  'autocomplete-ac',
  'checkbox-ac',
  'checkbox-container-ac',
  'chip-ac',
  'chip-ac-group',
  'chips-ac',
  'datepicker-ac',
  'datepicker-ac-custom-header',
  'detail-header-ac',
  'detail-view-ac',
  'detail-wrapper-ac',
  'file-input-ac',
  'input-ac',
  'input-ac-prefix',
  'input-ac-suffix',
  'lookup-autocomplete-ac',
  'lookup-combobox-ac',
  'master-detail-ac',
  'master-footer-ac',
  'master-header-ac',
  'master-header-content-ac',
  'master-list-ac',
  'radio-ac',
  'select-ac',
  'slider-ac',
  'textarea-ac',
  'toggle-ac'
];

/** Die Klassennamen mit "Ac", die ab Version 22 nur noch als deprecated Alias exportiert werden. */
const DEPRECATED_AC_CLASSES = [
  'LuxAutocompleteAcComponent',
  'LuxCheckboxAcComponent',
  'LuxCheckboxContainerAcComponent',
  'LuxChipAcComponent',
  'LuxChipAcGroupComponent',
  'LuxChipsAcComponent',
  'LuxChipsAcOrientation',
  'LuxDatepickerAcComponent',
  'LuxDatepickerAcCustomHeaderComponent',
  'LuxDateFilterAcFn',
  'LuxStartAcView',
  'LuxDetailHeaderAcComponent',
  'LuxDetailViewAcComponent',
  'LuxDetailWrapperAcComponent',
  'LuxFileInputAcComponent',
  'LuxInputAcComponent',
  'LuxInputAcPrefixComponent',
  'LuxInputAcSuffixComponent',
  'LuxLookupAutocompleteAcComponent',
  'LuxLookupComboboxAcComponent',
  'LuxAutocompleteErrorStateMatcherAc',
  'LuxMasterDetailAcComponent',
  'LuxMasterFooterAcComponent',
  'LuxMasterHeaderAcComponent',
  'LuxMasterHeaderContentAcComponent',
  'LuxMasterListAcComponent',
  'LuxRadioAcComponent',
  'LuxSelectAcComponent',
  'LuxSliderAcComponent',
  'LuxSliderAcTickInterval',
  'LuxDisplayWithAcFnType',
  'LuxTextareaAcComponent',
  'LuxToggleAcComponent'
];

export const PATTERNS: LuxV22Pattern[] = [
  {
    category: 'config',
    regexp: /\bLuxComponentsConfigModule\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'LuxComponentsConfigModule entfällt. Stattdessen provideLuxComponentsConfig(config) in den Providern verwenden (auch in TestBed).'
  },
  {
    category: 'signals',
    regexp: /\bLuxErrorStoreService\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'error, config und lastErrors sind jetzt Signals (lesen mit "()"). Statt "error = ..." setError(...) aufrufen.'
  },
  {
    category: 'forms',
    regexp: /\b(LuxFormComponentBase|LuxFormCheckableBaseClass)\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'Die Form-Komponenten erben nicht mehr von LuxFormComponentBase. LuxFormCheckableBaseClass entfällt.'
  },
  {
    category: 'snackbar',
    // Nur Aufrufe am Service (Variable mit "snackbar" im Namen, aber keine LuxSnackbarRef wie "snackbarRef").
    regexp: /\b(?!\w*Ref\b)\w*[sS]nackbar\w*(\(\))?!?\??\.(onAction|afterDismissed)\(/,
    fileEndings: ['.ts'],
    hint:
      'onAction() und afterDismissed() am LuxSnackbarService entfallen. Stattdessen die LuxSnackbarRef verwenden, ' +
      'die open(), openText() und openComponent() liefern (z.B. snackbar.openText(...).onAction().subscribe(...)).'
  },
  {
    category: 'snackbar',
    regexp: /\b(MAT_SNACK_BAR_DATA|MatSnackBarRef|MatSnackBarDismiss)\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint:
      'Die LUX-Snackbar basiert nicht mehr auf MatSnackBar. Wird die Komponente über LuxSnackbarService.openComponent() geöffnet, ' +
      'LUX_SNACKBAR_DATA, LuxSnackbarRef und LuxSnackbarDismiss aus @ihk-gfi/lux-components/lux-snackbar verwenden.'
  },
  {
    category: 'snackbar',
    regexp: /\.(mat-mdc-snack-bar|mat-snack-bar|mdc-snackbar)[\w-]*/,
    fileEndings: ['.scss', '.css'],
    oncePerFile: true,
    hint: 'Das Theme nutzt die Material-Selektoren der Snackbar nicht mehr. Eigene Styles für die LUX-Snackbar auf .lux-snackbar umstellen.'
  },
  {
    category: 'animations',
    regexp: /\b(sideNavAnimation|sideNavOverlayAnimation|expansionAnim)\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'Die Exporte sideNavAnimation, sideNavOverlayAnimation und expansionAnim entfallen.'
  },
  {
    category: 'animations',
    regexp: /\b(provideAnimations|provideAnimationsAsync|provideNoopAnimations|NoopAnimationsModule|BrowserAnimationsModule)\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint:
      'Die LUX-Components brauchen @angular/animations nicht mehr. Entfernen, falls die Anwendung es selbst nicht nutzt. ' +
      'In Specs mit Material-Overlays ggf. MATERIAL_ANIMATIONS mit animationsDisabled: true verwenden.'
  },
  {
    category: 'options',
    regexp: /\balignIconWithLabel\b/,
    fileEndings: ['.ts', '.html'],
    hint: 'alignIconWithLabel hatte keine Wirkung und entfällt.'
  },
  {
    category: 'options',
    regexp: /<lux-card\b[^>]*\bluxIconName\b/,
    fileEndings: ['.ts'],
    hint: 'luxIconName an lux-card hatte keine Wirkung und entfällt (Inline-Template).'
  },
  {
    category: 'options',
    // Das Start-Tag steht oft über mehrere Zeilen: die Datei muss luxColor im Start-Tag von lux-slider enthalten,
    // gemeldet wird die Zeile mit luxColor.
    regexp: /\bluxColor\b/,
    fileRegexp: /<lux-slider(-ac)?\b[^>]*\bluxColor\b/,
    fileEndings: ['.ts'],
    hint: 'luxColor an lux-slider entfällt, der Slider hat nur noch die Primary-Darstellung (Inline-Template).'
  },
  {
    category: 'options',
    regexp: /\b(LuxSliderColor|LuxSliderAcColor)\b/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'Der Typ LuxSliderColor (LuxSliderAcColor) entfällt mit luxColor an lux-slider.'
  },
  {
    category: 'options',
    // Nur Zugriffe über eine Variable, deren Name "tooltip" enthält, sonst gäbe es zu viele Fehltreffer (z.B. eigenes "luxMenu").
    regexp: /\b\w*[tT]ooltip\w*(\(\))?!?\??\.(luxButton|luxLinkPlain|luxLink|luxMenu|luxActionNavAc|luxActionNav)\b/,
    fileEndings: ['.ts'],
    hint: 'Die Felder luxButton, luxLink, luxLinkPlain, luxMenu, luxActionNav und luxActionNavAc der LuxTooltipDirective entfallen.'
  },
  {
    category: 'menu',
    // Nur melden (#404): Ob der Text sichtbar bleiben soll (dann <lux-menu-trigger>), entscheidet die Anwendung.
    regexp: /\b(luxMenuLabel|luxMenuTriggerIconShowRight)\b/,
    fileEndings: ['.html', '.ts'],
    hint:
      'Der Default-Trigger von lux-menu ist ein runder Icon-Button, luxMenuLabel ist nur noch für Screenreader (nicht sichtbar), ' +
      'luxMenuTriggerIconShowRight ist ohne Wirkung. Soll der Text sichtbar bleiben, einen <lux-menu-trigger> mit lux-button verwenden.'
  },
  {
    category: 'optionLabel',
    // Nur Dateien mit einem lux-radio, das luxOptionLabelProp und ein ng-template hat (Start-Tag oft über mehrere Zeilen).
    // Gemeldet wird die Zeile mit luxOptionLabelProp.
    regexp: /\bluxOptionLabelProp\b/,
    fileRegexp: /<lux-radio(-ac)?\b[^>]*\bluxOptionLabelProp\b[^>]*>(?:(?!<\/lux-radio)[\s\S])*<ng-template\b/,
    fileEndings: ['.html', '.ts'],
    hint:
      'Bei lux-radio hat ein ng-template jetzt Vorrang vor luxOptionLabelProp (bisher wurde das Template ignoriert). ' +
      'Soll weiter das Label erscheinen, das Template entfernen.'
  },
  {
    category: 'chips',
    regexp: /\bLuxThemePalette\b/,
    fileRegexp: /lux-chip|LuxChip|LuxFilterItem/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint:
      'luxColor an lux-chip und lux-chip-group hat den Typ LuxChipColor statt LuxThemePalette und liefert ohne Farbe "neutral" statt undefined. ' +
      'LuxFilterItem.color ist LuxChipColor | undefined. Typen für Chip-Farben umstellen.'
  },
  {
    category: 'styling',
    regexp: /\b(lux-bold|lux-uppercase|lux-lowercase|lux-vertical-align-baseline)\b/,
    fileEndings: ['.html', '.ts', '.scss', '.css'],
    oncePerFile: true,
    hint: 'Die Klasse setzt kein !important mehr und setzt sich gegen spezifischere Regeln ggf. nicht mehr durch. Darstellung prüfen.'
  },
  {
    category: 'styling',
    // Templates und Inline-Templates (ohne .spec.ts, weil Tests kein Layout haben).
    regexp: /<h[1-6][\s>]/,
    fileEndings: ['.html', '.ts'],
    ignoreSpecFiles: true,
    oncePerFile: true,
    hint:
      'h1 bis h6 haben keine eigenen Margins mehr. Unter Überschriften 24 px Abstand setzen: im Flex- oder Grid-Container lux-row-gap-6 ' +
      '(bzw. lux-gap-6), sonst lux-mb-space-6 an der Überschrift. Keinen Abstand nach oben ergänzen. Ist das Layout ohne Sichtprüfung unklar, melden.'
  },
  {
    category: 'styling',
    regexp: /lux.*!important/,
    fileEndings: ['.scss', '.css'],
    oncePerFile: true,
    hint: 'Eigenes !important gegen LUX-Styles ist ggf. nicht mehr nötig, weil das Theme kaum noch !important verwendet.'
  },
  {
    category: 'styling',
    // Der Updater ersetzt die alten Abstandsklassen. Übrig bleiben nur Zeilen mit gemischter Kurzform und Seitenklasse.
    regexp: /(?<![\w-])lux-[mp][tblr]?-[0-6](?![\w-])/,
    fileEndings: ['.html', '.ts', '.scss', '.css'],
    hint:
      'Abstandsklasse (deprecated bis Version 23), nicht automatisch ersetzt, weil Kurzform und Seitenklasse gemischt sind (z.B. lux-p-3 lux-pt-0). ' +
      'Bisher gewann meist die Kurzform, mit den space-Klassen gewinnt die Seitenklasse. Das sichtbare Ergebnis direkt mit space-Klassen schreiben ' +
      '(0 -> space-0, 1 -> space-0-5, 2 -> space-1, 3 -> space-2, 4 -> space-4, 5 -> space-8, 6 -> space-16).'
  },
  {
    category: 'styling',
    regexp: /(?<![\w-])lux-[mp][tblr]?-(?=['"`]|\$\{|\{\{)/,
    fileEndings: ['.html', '.ts'],
    hint:
      'Zusammengesetzte Abstandsklasse (z.B. "lux-mt-" + stufe), der Updater kann sie nicht ersetzen. Auf lux-m*-space-N bzw. lux-p*-space-N umstellen ' +
      '(0 -> space-0, 1 -> space-0-5, 2 -> space-1, 3 -> space-2, 4 -> space-4, 5 -> space-8, 6 -> space-16).'
  },
  {
    category: 'tokens',
    // Auch Komponenten-Styles in .ts (styles: [...]) und style-Attribute bzw. [style.--…]-Bindungen in .html
    regexp: /--lux-(theme|z)-[\w-]+/,
    fileEndings: ['.scss', '.css', '.ts', '.html'],
    hint:
      'Alter Token-Name (deprecated bis Version 23). Überschreibungen auf den neuen Namen umstellen (Tabelle Token-Umbenennung.csv, siehe Update-Guide). ' +
      'Bei Button, Button-Toggle, Link, Divider, Formularen, Messagebox, Textbox, Badge, Progress, Snackbar, Chips, Tabs, Breadcrumb, Menü, ' +
      'Navigationsmenü (lux-app-header-ac), Card, Liste, Kacheln, Accordion, Dialog, Popup, Tooltip, Tabelle, App-Header, App-Footer, ' +
      'Datei-Upload, Stepper-Large und Paginator wirkt der alte Name nicht mehr.'
  },
  {
    category: 'tokens',
    regexp: /(?<![\w-])(lux-tile-notification-icon|lux-notification-new|lux-notification-read|lux-selected-mixin-reverse-ac)(?![\w-])/,
    fileEndings: ['.html', '.ts', '.scss', '.css'],
    oncePerFile: true,
    hint:
      'Das Mixin lux-selected-mixin-reverse-ac ist deprecated (gleich lux-selected-mixin-ac). An lux-tile entfallen ' +
      '.lux-tile-notification-icon, lux-notification-new und lux-notification-read, Zähler und Notification sitzen als Badge oben rechts.'
  },
  {
    category: 'tokens',
    // Auch verschachtelt (lux-tile { mat-card::before { ... } }): gemeldet wird ::before an mat-card in Dateien mit lux-tile.
    regexp: /mat-card::before/,
    fileRegexp: /\blux-tile(?![\w-])/,
    fileEndings: ['.scss', '.css'],
    hint: 'Die farbige Linie unten an lux-tile ist jetzt ein Hintergrund statt ::before. Eigene Überschreibung prüfen.'
  },
  {
    category: 'tests',
    regexp: /['"]@ihk-gfi\/lux-components\/test-utils['"]/,
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'Die Test-Utilities setzen Vitest voraus. wait(), click() und setInputValue() mit await aufrufen, fakeAsync()/tick() entfernen.'
  },
  {
    category: 'ac',
    regexp: new RegExp(`</?lux-(${DEPRECATED_AC_SELECTORS.join('|')})(?=[\\s/>])`),
    fileEndings: ['.html', '.ts'],
    oncePerFile: true,
    hint: 'Deprecated "-ac"-Selektor. Funktioniert weiter, kann z.B. von lux-input-ac in lux-input umbenannt werden (eigene CSS-Selektoren mit anpassen).'
  },
  {
    category: 'ac',
    regexp: new RegExp(`\\b(${DEPRECATED_AC_CLASSES.join('|')})\\b`),
    fileEndings: ['.ts'],
    oncePerFile: true,
    hint: 'Deprecated "Ac"-Klassenname. Funktioniert weiter, kann z.B. von LuxInputAcComponent in LuxInputComponent umbenannt werden.'
  }
];

/**
 * Sucht alle Stellen, die nach dem Updater noch von Hand (oder mit dem KI-Prompt) umgestellt werden müssen.
 * @param tree Der Tree der Anwendung.
 * @param rootPath Der Pfad, ab dem gesucht wird.
 * @param project Optional: Der Name des Projekts in der angular.json (sonst alle Anwendungen).
 */
export function findV22Findings(tree: Tree, rootPath: string, project?: string): LuxV22Finding[] {
  const findings: LuxV22Finding[] = [...findOutdatedProject(tree, rootPath, project)];
  const reported = new Set<string>();

  findUsages(tree, rootPath, PATTERNS).forEach((usage) => {
    const key = `${usage.filePath}|${PATTERNS.indexOf(usage.pattern)}`;
    if (usage.pattern.oncePerFile) {
      if (reported.has(key)) {
        return;
      }
      reported.add(key);
    }
    findings.push({ category: usage.pattern.category, filePath: usage.filePath, line: usage.line, hint: usage.pattern.hint });
  });

  findDateValueUsages(tree, rootPath).forEach((finding) => findings.push({ category: 'dates', ...finding }));

  const snackbarProvider = findSnackbarWithoutProvider(tree, rootPath);
  if (snackbarProvider) {
    findings.push(snackbarProvider);
  }

  const root = normalizeRoot(rootPath);
  const karmaConf = `${root}/karma.conf.js`;
  if (tree.exists(karmaConf)) {
    findings.push({
      category: 'tests',
      filePath: karmaConf,
      line: 1,
      hint: 'Das Projekt verwendet Karma. Die Test-Utilities von LUX setzen Vitest voraus (siehe Angular-Doku zur Umstellung auf Vitest).'
    });
  }

  const packageJson = `${root}/package.json`;
  if (tree.exists(packageJson)) {
    tree
      .readText(packageJson)
      .split(/\r?\n/)
      .forEach((text, index) => {
        if (text.includes('"jasmine-axe"')) {
          findings.push({
            category: 'tests',
            filePath: packageJson,
            line: index + 1,
            hint: 'jasmine-axe wird von LUX nicht mehr verwendet. LuxA11yTestHelper nutzt axe-core direkt.'
          });
        }
      });
  }

  return findings;
}

/** Der Ausschnitt der angular.json, den die Prüfung auf ein veraltetes Projekt liest. */
interface LuxWorkspaceProject {
  projectType?: string;
  root?: string;
  sourceRoot?: string;
  architect?: Record<string, LuxWorkspaceTarget | undefined>;
  targets?: Record<string, LuxWorkspaceTarget | undefined>;
}

interface LuxWorkspaceTarget {
  builder?: string;
  options?: { browser?: string; main?: string };
}

/**
 * Sucht Merkmale eines veralteten Projekts: kein Application Builder, NgModules statt Standalone,
 * keine app.config.ts und Dateien aus der Projektstruktur vor Angular 15.
 * Der Updater bricht deshalb nicht ab, meldet die Stellen aber deutlich (Kategorie "project").
 * @param tree Der Tree der Anwendung.
 * @param rootPath Der Pfad, ab dem die Dateien durchsucht werden.
 * @param project Optional: Der Name des Projekts in der angular.json (sonst alle Anwendungen).
 */
export function findOutdatedProject(tree: Tree, rootPath: string, project?: string): LuxV22Finding[] {
  const findings = findOutdatedWorkspace(tree, project);
  const reported = new Set<string>();

  findUsages(tree, rootPath, OUTDATED_PATTERNS)
    .filter((usage) => !usage.filePath.endsWith('.spec.ts'))
    .forEach((usage) => {
      const key = `${usage.filePath}|${OUTDATED_PATTERNS.indexOf(usage.pattern)}`;
      if (!reported.has(key)) {
        reported.add(key);
        findings.push({
          category: 'project',
          filePath: usage.filePath,
          line: usage.line,
          hint: usage.pattern.hint,
          summary: usage.pattern.summary
        });
      }
    });

  return findings;
}

/**
 * Prüft Builder, app.config.ts und alte Dateien der Anwendungen in der angular.json (liegt immer im Workspace-Root).
 */
function findOutdatedWorkspace(tree: Tree, project?: string): LuxV22Finding[] {
  const angularJsonPath = '/angular.json';
  if (!tree.exists(angularJsonPath)) {
    return [];
  }

  const content = tree.readText(angularJsonPath);
  const projects = (parse(content) as { projects?: Record<string, LuxWorkspaceProject | undefined> } | undefined)?.projects;
  if (!projects || typeof projects !== 'object') {
    return [];
  }

  const names =
    project && projects[project] ? [project] : Object.keys(projects).filter((name) => projects[name]?.projectType === 'application');
  const angularJsonLines = content.split(/\r?\n/);
  const findings: LuxV22Finding[] = [];

  names.forEach((name) => {
    const config = projects[name] ?? {};
    const build = config.architect?.['build'] ?? config.targets?.['build'];
    const builder = build?.builder;

    if (builder && !/:application$/.test(builder)) {
      findings.push({
        category: 'project',
        filePath: angularJsonPath,
        line: lineOf(angularJsonLines, (text) => text.includes(`"${builder}"`)),
        summary: SUMMARY_BUILDER,
        hint:
          `Das Projekt "${name}" verwendet den Builder "${builder}" statt des Application Builders "@angular/build:application". ` +
          'Umstellen mit "ng update @angular/cli --name use-application-builder", danach outputPath und Deploy-Skripte prüfen.'
      });
    }

    const sourceRoot = toTreePath(config.sourceRoot ?? (config.root ? `${config.root}/src` : 'src'));
    const mainPath = toTreePath(build?.options?.browser ?? build?.options?.main ?? `${sourceRoot}/main.ts`);
    if (!tree.exists(`${sourceRoot}/app/app.config.ts`)) {
      const mainExists = tree.exists(mainPath);
      findings.push({
        category: 'project',
        filePath: mainExists ? mainPath : angularJsonPath,
        line: mainExists
          ? lineOf(tree.readText(mainPath).split(/\r?\n/), (text) => /\bbootstrap(Application|Module)\s*\(/.test(text))
          : lineOf(angularJsonLines, (text) => text.includes(`"${name}"`)),
        summary: SUMMARY_APP_CONFIG,
        hint:
          `Die Datei ${sourceRoot.replace(/^\//, '')}/app/app.config.ts fehlt. Die Provider der Anwendung gehören dorthin ` +
          '(export const appConfig: ApplicationConfig = { providers: [...] }), die main.ts ruft bootstrapApplication(AppComponent, appConfig) auf.'
      });
    }

    const oldFiles = Object.entries(OLD_FILE_HINTS).filter(([file]) => tree.exists(`${sourceRoot}/${file}`));
    const oldFilesSummary = `${SUMMARY_OLD_FILES} (${oldFiles.map(([file]) => file).join(', ')})`;
    oldFiles.forEach(([file, hint]) => {
      const filePath = `${sourceRoot}/${file}`;
      const isEmpty = tree.readText(filePath).trim() === '';
      findings.push({
        category: 'project',
        filePath,
        line: 1,
        summary: oldFilesSummary,
        hint: isEmpty
          ? 'Die leere Datei stammt aus der Projektstruktur vor Angular 15. Die Datei und ihre Verweise (angular.json, tsconfig*.json) entfernen.'
          : hint
      });
    });
  });

  return findings;
}

/** Die Zeilennummer (ab 1) der ersten passenden Zeile, sonst 1. */
function lineOf(lines: string[], matches: (text: string) => boolean): number {
  const index = lines.findIndex(matches);
  return index >= 0 ? index + 1 : 1;
}

/** Wandelt einen Pfad aus der angular.json (relativ zum Workspace-Root) in einen Pfad im Tree. */
function toTreePath(path: string): string {
  return (
    '/' +
    path
      .replace(/\\/g, '/')
      .replace(/^\.?\/+/, '')
      .replace(/\/+$/, '')
  );
}

/**
 * Gibt die Warnung für ein veraltetes Projekt auffällig auf der Konsole aus (am Ende, damit sie nicht wegscrollt).
 */
function logOutdatedProject(findings: LuxV22Finding[]) {
  const summaries = [
    ...new Set(findings.filter((finding) => finding.category === 'project').map((finding) => finding.summary ?? finding.hint))
  ];
  if (summaries.length === 0) {
    return;
  }

  const separator = '='.repeat(80);
  const text = [
    '',
    separator,
    'ACHTUNG: Das Projekt ist veraltet!',
    'Es entspricht nicht dem aktuellen Angular-Stand:',
    ...summaries.map((summary) => `  - ${summary}`),
    '',
    `Details stehen ganz oben in "${REPORT_FILE}" (Abschnitt "${CATEGORIES.project.title}"),`,
    `die Umstellung beschreibt ${UPDATE_GUIDE_URL}#${CATEGORIES.project.anchor}.`,
    `Der KI-Prompt "${PROMPT_FILE}" bietet die Umstellung an.`,
    separator,
    ''
  ];
  console.log(styleText(['redBright', 'bold'], text.join('\n')));
}

/**
 * Meldet die erste Verwendung von LuxSnackbarService bzw. lux-stepper-large, wenn das Projekt nirgends provideLuxSnackbar() aufruft.
 * Ohne den Provider zeigt die Snackbar nur eine Nachricht, und lux-stepper-large zeigt seine Meldung nicht als Snackbar an.
 */
function findSnackbarWithoutProvider(tree: Tree, rootPath: string): LuxV22Finding | undefined {
  const hasProvider = findUsages(tree, rootPath, [{ regexp: /\bprovideLuxSnackbar\b/, fileEndings: ['.ts'], hint: '' }]).length > 0;
  if (hasProvider) {
    return undefined;
  }

  const usage = findUsages(tree, rootPath, [
    { regexp: /\bLuxSnackbarService\b/, fileEndings: ['.ts'], hint: '' },
    { regexp: /<lux-stepper-large\b/, fileEndings: ['.html', '.ts'], hint: '' }
  ]).find((found) => !found.filePath.endsWith('.spec.ts'));

  return usage
    ? {
        category: 'snackbar',
        filePath: usage.filePath,
        line: usage.line,
        hint:
          'provideLuxSnackbar() fehlt. In den Providern der Anwendung (app.config.ts) eintragen, ' +
          'sonst zeigt die Snackbar nur eine Nachricht und lux-stepper-large seine Meldung nicht als Snackbar an.'
      }
    : undefined;
}

/**
 * Schreibt den Bericht mit den offenen Stellen als Markdown.
 * @param findings Die Fundstellen.
 * @param rootPath Der Projektpfad (wird in den Dateipfaden des Berichts weggelassen).
 */
export function createReport(findings: LuxV22Finding[], rootPath: string): string {
  const root = normalizeRoot(rootPath);
  const lines: string[] = [
    '# LUX-Components 22: offene Stellen',
    '',
    'Dieser Bericht wurde von `ng g @ihk-gfi/lux-components-update:update-22.0.0` erzeugt. ' +
      'Er listet die Stellen, die der Updater nicht automatisch umstellen konnte.',
    `Details stehen im [Update-Guide v22](${UPDATE_GUIDE_URL}). Mit dem KI-Prompt \`${PROMPT_FILE}\` lassen sich die Stellen abarbeiten.`,
    '',
    'Die Datei bitte löschen, sobald alle Stellen umgesetzt sind.',
    ''
  ];

  if (findings.some((finding) => finding.category === 'project')) {
    lines.push(
      '> [!WARNING]',
      '> **Das Projekt ist veraltet.** Es entspricht nicht dem aktuellen Angular-Stand (Standalone, Application Builder, app.config.ts).',
      '> Die Beispiele im Update-Guide und in der Doku der LUX-Components setzen diesen Stand voraus. Bitte das Projekt umstellen, ' +
        `siehe Abschnitt „${CATEGORIES.project.title}“ unten und [Update-Guide v22](${UPDATE_GUIDE_URL}#${CATEGORIES.project.anchor}).`,
      ''
    );
  }

  if (findings.length === 0) {
    lines.push('Es wurden keine Stellen gefunden.', '');
    return lines.join('\n');
  }

  (Object.keys(CATEGORIES) as LuxV22Category[]).forEach((category) => {
    const categoryFindings = findings.filter((finding) => finding.category === category);
    if (categoryFindings.length === 0) {
      return;
    }

    const { title, anchor } = CATEGORIES[category];
    lines.push(`## ${title} (${categoryFindings.length})`, '', `Siehe [Update-Guide v22](${UPDATE_GUIDE_URL}#${anchor}).`, '');
    categoryFindings.forEach((finding) => lines.push(`- \`${relativePath(finding.filePath, root)}:${finding.line}\`: ${finding.hint}`));
    lines.push('');
  });

  return lines.join('\n');
}

/**
 * Meldet die offenen Stellen auf der Konsole (Anzahl pro Kategorie) und schreibt den Bericht {@link REPORT_FILE} ins Projekt.
 * @param options Die Optionen.
 */
export function checkBreakingChanges(options: Options): Rule {
  return (tree: Tree, _context: SchematicContext) => {
    const findings = findV22Findings(tree, options.path, options.project);
    const reportPath = `${normalizeRoot(options.path)}/${REPORT_FILE}`;
    const report = createReport(findings, options.path);

    if (tree.exists(reportPath)) {
      tree.overwrite(reportPath, report);
    } else {
      tree.create(reportPath, report);
    }

    if (findings.length === 0) {
      logSuccess(`Keine offenen Stellen gefunden (siehe "${REPORT_FILE}").`);
      return tree;
    }

    logWarn(
      `${findings.length} Stelle(n) bitte prüfen. Details stehen in "${REPORT_FILE}", der KI-Prompt "${PROMPT_FILE}" hilft beim Umsetzen.`
    );
    (Object.keys(CATEGORIES) as LuxV22Category[]).forEach((category) => {
      const count = findings.filter((finding) => finding.category === category).length;
      if (count > 0) {
        logInfo(`${CATEGORIES[category].title}: ${count}`);
      }
    });
    logOutdatedProject(findings);

    return tree;
  };
}

function normalizeRoot(rootPath: string | undefined): string {
  const root = (rootPath ?? '').trim().replace(/\/+$/, '');
  return root && !root.startsWith('/') ? '/' + root : root;
}

function relativePath(filePath: string, root: string): string {
  const relative = root && filePath.startsWith(root + '/') ? filePath.slice(root.length + 1) : filePath;
  return relative.replace(/^\//, '');
}
