// Gemeinsame Hilfen für generate-tokens.mjs und check-tokens.mjs: Token-Tabelle lesen und Alias-Regeln.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const themeDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const tokensDir = path.join(themeDir, 'tokens');
export const themes = ['authentic', 'green'];

/** Liest die Token-Tabelle (Semikolon, jedes Feld in Anführungszeichen, UTF-8 mit BOM). */
export function readTable(file = path.join(tokensDir, 'Token-Umbenennung.csv')) {
  return fs
    .readFileSync(file, 'utf8')
    .replace(/^﻿/, '')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.slice(1, -1).split('";"'))
    .map((c) => ({ status: c[0], hinweis: c[2], codeOld: c[5], codeNew: c[6], art: c[10], merge: c[12] === 'ja' }));
}

/**
 * Liest die Übergabe der Component-Tokens (Wellen 1–6, umgesetzt bis config.maxWelle). Zeilen ohne CSS-Namen (Art „Nur Figma“) haben name = ''.
 * Die Übergabe-CSV maskiert Anführungszeichen doppelt ("Source Sans Pro" steht als """"Source Sans Pro"""" im Feld),
 * deshalb werden genau zwei Ebenen entfernt: """" -> "" -> ".
 */
export function readHandover(file = path.join(tokensDir, 'Uebergabe-Component-Tokens.csv')) {
  return fs
    .readFileSync(file, 'utf8')
    .replace(/^﻿/, '')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) =>
      line
        .slice(1, -1)
        .split('";"')
        .map((f) => f.replace(/""/g, '"').replace(/""/g, '"'))
    )
    .map((c) => ({
      welle: Number(c[0]),
      komponente: c[1],
      name: c[2].startsWith('--') ? c[2] : '',
      figma: c[3],
      art: c[4],
      old: c[5] ? c[5].split(/,\s*/) : [],
      value: { authentic: c[6], green: c[7] },
      ref: { authentic: c[8], green: c[9] },
      quelle: c[10],
      codeBisher: c[11],
      hinweis: c[12]
    }));
}

/**
 * Liest den Figma-Export (tokens/figma-export/tokens-{stufe}.jsonl). Ergebnis je Variable:
 * { name: CSS-Name, figma, type, hidden, value: {authentic, green}, ref: {authentic, green} }.
 */
export function readFigmaExport(stufen = ['primitive', 'base', 'component']) {
  return stufen.flatMap((stufe) =>
    fs
      .readFileSync(path.join(tokensDir, 'figma-export', `tokens-${stufe}.jsonl`), 'utf8')
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line))
      .map((r) => {
        const green = r.g === 0 || r.g === undefined ? r.a : r.g;
        return {
          name: '--lux-' + r.n.replace(/\//g, '-'),
          figma: r.n,
          type: r.t,
          hidden: r.h === 1,
          value: { authentic: r.a[1], green: green[1] },
          ref: { authentic: r.a[0], green: green[0] }
        };
      })
  );
}

export function readBaseline(file = path.join(tokensDir, 'code-tokens-vorher.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export async function readConfig() {
  return (await import(pathToFileURL(path.join(tokensDir, 'token-config.mjs')).href)).default;
}

/** Stufe der neuen Namen, die dieses Paket (Issue #394) umsetzt. */
export const isPrimitiveOrBase = (name) => /^--lux-(primitive|base)-/.test(name);

/** Bestandsnamen, für die ein Alias entstehen kann (Theme-Tokens und die Utility-Properties). */
export const isOldLuxName = (name) =>
  name.startsWith('--lux-theme-') || name.startsWith('--lux-z-') || name === '--lux-focus-state-layer-color';

/** Arten, bei denen der alte Name ein Alias des neuen wird (Entscheidung: auch Stufe 3 mit dem bisherigen Code-Wert). */
export const ALIAS_ARTS = new Set(['Rename', 'Zusammenführung', 'Abgleich', 'Ersatz', 'Wertänderung']);

/** Arten der Übergabe, bei denen der alte Name ein Alias des neuen Component Tokens wird (wertgleich). */
export const COMPONENT_ALIAS_ARTS = new Set(['Rename', 'Zusammenführung']);

/**
 * Component Tokens der Übergabe mit den Korrekturen aus token-config.mjs (handoverOverrides, extendedRefs).
 * Ergebnis je Token: { name, art, old, komponente, welle, value: {theme: Figma-Wert}, ref: {theme: Verweis oder ''},
 * css: {theme: CSS-Wert} (nur bei handoverOverrides mit css) }. Zeilen ohne CSS-Namen (nur Figma) und zurückgestellte
 * Tokens (Art „Zurückgestellt“, z. B. button-fab-* bis Issue #334), entfallene Tokens (Art „Entfällt“) und Zeilen späterer
 * Wellen (config.maxWelle) fehlen.
 * handoverOverrides: ref (Verweis in beiden Themes), css (CSS-Wert je Theme), value (erwarteter Wert je Theme),
 * art (ersetzt die Art), noExtendedRef (Wert der Übergabe behalten, kein extended-Verweis).
 */
export function componentTokens(handover, config) {
  const extended = config.extendedRefs && new RegExp(config.extendedRefs.pattern);
  // Art „Entfällt“ (seit Welle 6): Das Token wird nicht angelegt, der alte Name behält in _variables.scss seinen Wert (@deprecated).
  return handover
    .filter((r) => r.name && !['Zurückgestellt', 'Entfällt'].includes(r.art) && (!config.maxWelle || r.welle <= config.maxWelle))
    .map((r) => {
      const o = config.handoverOverrides?.[r.name];
      const ref = { ...r.ref };
      const m = !o?.noExtendedRef && extended && r.name.match(extended);
      if (m) {
        for (const theme of themes) {
          if (!ref[theme]) ref[theme] = `--lux-base-extended-${m[1]}${config.extendedRefs.roles[m[2]]}-color`;
        }
      }
      return {
        name: r.name,
        art: o?.art ?? r.art,
        old: r.old,
        komponente: r.komponente,
        welle: r.welle,
        value: o?.value ? { ...o.value } : { ...r.value },
        ref: o?.ref ? Object.fromEntries(themes.map((t) => [t, o.ref])) : ref,
        css: o?.css ? { ...o.css } : undefined
      };
    });
}

/** Zahl ohne unnötige Nachkommastellen. */
const num = (n) => String(Math.round(n * 1e4) / 1e4);

/**
 * CSS-Wert eines Component Tokens in einem Theme: Verweis als var(), Alpha-Primitives aus Figma als color-mix,
 * sonst der Wert der Übergabe (Zahlen in px, Schriftgrößen in rem, Gewicht und Deckkraft ohne Einheit).
 */
export function cssValue(token, theme) {
  if (token.css?.[theme]) return token.css[theme];
  const ref = token.ref[theme];
  const value = token.value[theme];
  if (ref?.startsWith('--')) return `var(${ref})`;
  if (ref === 'Figma: primitive/color/transparent') return 'transparent';
  const alpha = ref?.match(/^Figma: primitive\/alpha\/([\w-]+)\/(\d+)$/);
  if (alpha) return `color-mix(in srgb, var(--lux-primitive-palette-${alpha[1]}) ${alpha[2]}%, transparent)`;
  const hexAlpha = value.match(/^(#[0-9a-f]{6})@([\d.]+)$/i);
  if (hexAlpha) return `color-mix(in srgb, ${hexAlpha[1]} ${num(Number(hexAlpha[2]) * 100)}%, transparent)`;
  if (/^-?[\d.]+$/.test(value)) {
    const n = Number(value);
    if (/-font-size$/.test(token.name)) return `${num(n / 16)}rem`;
    // Zeilenhöhe als Faktor (z. B. 1.5, stepper-large, Welle 6) bleibt ohne Einheit, Pixelwerte (24, 32) bekommen px.
    if (/-(font-weight|opacity)$/.test(token.name) || n === 0 || (/-line-height$/.test(token.name) && n < 4)) return num(n);
    return `${num(Math.round(n * 100) / 100)}px`;
  }
  return value;
}

/**
 * Aliase alter Namen auf neue primitive/base-Namen und (mit components) auf neue Component Tokens.
 * Ergebnis: { shared: [[alt, neu]], perTheme: { authentic: [[alt, neu]], green: [...] } }
 */
export function buildAliases(rows, baseline, config, components = []) {
  const aliases = new Map();
  for (const c of components) {
    if (!COMPONENT_ALIAS_ARTS.has(c.art)) continue;
    for (const old of c.old) {
      if (!baseline[old] || config.noAlias[old]) continue;
      if (aliases.has(old) && aliases.get(old) !== c.name) {
        throw new Error(`${old} hat in der Übergabe zwei Ziele: ${aliases.get(old)} und ${c.name}`);
      }
      aliases.set(old, c.name);
    }
  }
  for (const r of rows) {
    if (!r.codeOld || !isPrimitiveOrBase(r.codeNew) || !ALIAS_ARTS.has(r.art)) continue;
    if (!isOldLuxName(r.codeOld) || !baseline[r.codeOld] || config.noAlias[r.codeOld]) continue;
    if (aliases.has(r.codeOld) && aliases.get(r.codeOld) !== r.codeNew) {
      throw new Error(`${r.codeOld} hat in der Tabelle zwei Ziele: ${aliases.get(r.codeOld)} und ${r.codeNew}`);
    }
    aliases.set(r.codeOld, r.codeNew);
  }
  const themeSpecific = new Set(Object.values(config.themeAliases).flatMap((m) => Object.keys(m)));
  const byName = ([a], [b]) => a.localeCompare(b, 'en', { numeric: true });
  const shared = [...aliases].filter(([old]) => !themeSpecific.has(old)).sort(byName);
  const perTheme = Object.fromEntries(
    themes.map((theme) => [
      theme,
      [...themeSpecific]
        .map((old) => [old, config.themeAliases[theme]?.[old] ?? aliases.get(old)])
        .filter(([, neu]) => neu)
        .sort(byName)
    ])
  );
  return { shared, perTheme };
}
