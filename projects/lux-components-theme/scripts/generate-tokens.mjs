// Erzeugt die Alias-Dateien der alten Token-Namen aus tokens/Token-Umbenennung.csv (Issue #394) und die
// Component Tokens der Wellen 1–6 aus tokens/Uebergabe-Component-Tokens.csv (Issues #395, #404, #406 und #407).
// Aufruf: node scripts/generate-tokens.mjs           schreibt die Dateien
//         node scripts/generate-tokens.mjs --check   prüft nur, ob die Dateien aktuell sind (Exit-Code 1 sonst)
//
// Ein Alias entsteht für jede Zeile mit neuem Namen --lux-primitive-* oder --lux-base-*, deren alter Name
// (--lux-theme-*, --lux-z-*) im Bestand (tokens/code-tokens-vorher.json) vorkommt. Ausnahmen: tokens/token-config.mjs.
// Component Tokens: je Theme ein Mixin src/theme-*/_component-tokens.scss. Alte Namen mit Art Rename oder
// Zusammenführung werden Aliase, bei Wertänderung, Abgleich und Neu behält der alte Name seinen Wert in _variables.scss.
import fs from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import {
  buildAliases,
  componentTokens,
  cssValue,
  readBaseline,
  readConfig,
  readHandover,
  readTable,
  themeDir,
  themes
} from './token-table.mjs';

const check = process.argv.includes('--check');

const header = (scope) => `// GENERIERT von scripts/generate-tokens.mjs aus tokens/Token-Umbenennung.csv – nicht von Hand ändern.
// Neu erzeugen: npm run generate:tokens (im Theme-Paket).
//
// ${scope}
// @deprecated Die alten Namen (--lux-theme-*, --lux-z-*) sind Aliase der neuen Namen und entfallen mit Version 23.
// Neuer Code und Überschreibungen in Anwendungen verwenden die neuen Namen (--lux-primitive-*, --lux-base-*, --lux-component-*).
//
// Die Datei wird nach den Theme-Variablen geladen. Ein alter Name darf deshalb nicht zusätzlich in einer
// Media Query auf :root gesetzt werden, der Alias würde diese Überschreibung verdecken (prüft check-tokens.mjs).
`;

function render(scope, pairs) {
  const body = pairs.map(([old, neu]) => `  ${old}: var(${neu});`).join('\n');
  return `${header(scope)}\n:root {\n${body}\n}\n`;
}

const componentHeader = (
  theme
) => `// GENERIERT von scripts/generate-tokens.mjs aus tokens/Uebergabe-Component-Tokens.csv – nicht von Hand ändern.
// Neu erzeugen: npm run generate:tokens (im Theme-Paket). Korrekturen zur Übergabe: tokens/token-config.mjs.
//
// Component Tokens der Wellen 1–6 (Issues #395, #404, #406 und #407), Theme ${theme}. Das Mixin wird in :root von _variables.scss
// eingebunden, damit _variablesPreferContrast.scss die Werte in der Media Query überschreiben kann.
`;

function renderComponents(theme, tokens) {
  const lines = [];
  let group = '';
  for (const t of tokens) {
    if (t.komponente !== group) {
      group = t.komponente;
      if (lines.length) lines.push('');
      lines.push(`  // ${group} (Welle ${t.welle})`);
    }
    lines.push(`  ${t.name}: ${cssValue(t, theme)};`);
  }
  return [componentHeader(theme), '@mixin lux-component-tokens() {', ...lines, '}', ''].join('\n');
}

const rows = readTable();
const baseline = readBaseline();
const config = await readConfig();
const components = componentTokens(readHandover(), config);
const { shared, perTheme } = buildAliases(rows, baseline, config, components);

const files = [
  [path.join(themeDir, 'src/base-templates/tokens/_deprecated-aliases.scss'), render('Aliase, die in allen Themes gleich sind.', shared)],
  ...themes.map((theme) => [
    path.join(themeDir, `src/theme-${theme}/_deprecated-aliases-theme.scss`),
    render(`Aliase mit einem eigenen Ziel in diesem Theme (Theme ${theme}).`, perTheme[theme])
  ]),
  ...themes.map((theme) => [path.join(themeDir, `src/theme-${theme}/_component-tokens.scss`), renderComponents(theme, components)])
];

let stale = 0;
for (const [file, raw] of files) {
  const rel = path.relative(themeDir, file).replace(/\\/g, '/');
  // Mit Prettier und der Projektkonfiguration formatieren, damit lint-staged die Dateien beim Commit nicht ändert
  // (sonst schlägt generate:tokens --check danach fehl).
  const content = await prettier.format(raw, { ...(await prettier.resolveConfig(file)), filepath: file });
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (check) {
    if (current !== content) {
      console.error(`Veraltet: ${rel} (npm run generate:tokens ausführen)`);
      stale++;
    }
  } else if (current !== content) {
    fs.writeFileSync(file, content);
    console.log(`Geschrieben: ${rel}`);
  }
}
console.log(`Component Tokens: ${components.length}`);
console.log(`Aliase: ${shared.length} gemeinsam, ${themes.map((t) => `${perTheme[t].length} ${t}`).join(', ')}`);
process.exit(stale ? 1 : 0);
