// Vergleich von Token-Werten aus dem Code (aufgelöstes CSS) mit Werten aus Figma bzw. der Übergabe-Tabelle.
// Farben werden zu RGBA ausgewertet (Hex, rgb()/rgba(), transparent, "#rrggbb@0.12" aus der Übergabe,
// color-mix(in srgb, …)), Längen zu px (1 rem = 16 px). Zahlen aus Figma ohne Einheit sind px.

const NAMED = { transparent: [0, 0, 0, 0], white: [255, 255, 255, 1], black: [0, 0, 0, 1] };

function hexToRgba(hex) {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}

/** Teilt an Kommas der obersten Ebene. */
function splitTop(s, sep = ',') {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === sep && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  parts.push(cur.trim());
  return parts;
}

/** Wertet einen einzelnen Farbausdruck aus, sonst null. */
export function parseColor(input) {
  const s = input.trim().toLowerCase();
  if (NAMED[s]) return [...NAMED[s]];
  let m = s.match(/^(#[0-9a-f]{3,8})(?:@([\d.]+))?$/);
  if (m) {
    const c = hexToRgba(m[1]);
    if (m[2] !== undefined) c[3] = Number(m[2]);
    return c;
  }
  m = s.match(/^rgba?\((.*)\)$/);
  if (m) {
    const p = m[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    return [p[0], p[1], p[2], p[3] ?? 1];
  }
  m = s.match(/^color-mix\(\s*in srgb\s*,(.*)\)$/);
  if (m) {
    const [a, b] = splitTop(m[1]).map((part) => {
      const pm = part.match(/^(.*?)(?:\s+([\d.]+)%)?$/);
      return { color: parseColor(pm[1]), pct: pm[2] !== undefined ? Number(pm[2]) : undefined };
    });
    if (!a.color || !b.color) return null;
    let pa = a.pct;
    let pb = b.pct;
    if (pa === undefined && pb === undefined) pa = pb = 50;
    else if (pa === undefined) pa = 100 - pb;
    else if (pb === undefined) pb = 100 - pa;
    const sum = pa + pb;
    const wa = pa / sum;
    const wb = pb / sum;
    // Mischung mit vormultiplizierter Deckkraft (CSS Color 5)
    const alpha = a.color[3] * wa + b.color[3] * wb;
    const ch = (i) => (alpha === 0 ? 0 : (a.color[i] * a.color[3] * wa + b.color[i] * b.color[3] * wb) / alpha);
    const scale = Math.min(1, sum / 100);
    return [ch(0), ch(1), ch(2), alpha * scale];
  }
  return null;
}

/** Länge in px oder Zahl ohne Einheit, sonst null. */
function parseLength(s) {
  const m = s.trim().match(/^(-?[\d.]+)(px|rem)?$/);
  if (!m) return null;
  return Number(m[1]) * (m[2] === 'rem' ? 16 : 1);
}

const fmtColor = (c) =>
  `rgba(${c
    .slice(0, 3)
    .map((x) => Math.round(x))
    .join(', ')}, ${Math.round(c[3] * 1000) / 1000})`;

/** Lesbare, normalisierte Form eines Werts (für Meldungen und zum Vergleich). */
export function canonical(value) {
  if (value === undefined || value === null) return undefined;
  const v = String(value).trim().replace(/\s+/g, ' ');
  const color = parseColor(v);
  if (color) return color[3] === 0 ? 'transparent' : fmtColor(color);
  const len = parseLength(v);
  if (len !== null) return String(Math.round(len * 1000) / 1000);
  return v
    .replace(/"/g, "'")
    .replace(/(-?[\d.]+)rem\b/g, (_, n) => `${Math.round(Number(n) * 16 * 1e4) / 1e4}px`)
    .replace(/#[0-9a-f]{3,8}\b/gi, (hex) => fmtColor(hexToRgba(hex)))
    .toLowerCase();
}

/** Gleichheit mit kleiner Toleranz (Rundung beim Mischen, Zeilenhöhen aus Figma wie 14.399999618530273). */
export function sameValue(a, b) {
  if (a === undefined || b === undefined) return a === b;
  const ca = parseColor(String(a).trim());
  const cb = parseColor(String(b).trim());
  if (ca && cb) {
    if (ca[3] === 0 && cb[3] === 0) return true;
    return ca.slice(0, 3).every((x, i) => Math.abs(x - cb[i]) <= 1.01) && Math.abs(ca[3] - cb[3]) <= 0.006;
  }
  const la = parseLength(String(a));
  const lb = parseLength(String(b));
  if (la !== null && lb !== null) return Math.abs(la - lb) < 0.01;
  return canonical(a) === canonical(b);
}

/**
 * Gleichheit von Werten aus mehreren Teilen (Kurzschreibweisen wie padding, margin oder border, Issue #407): Die Teile
 * werden einzeln mit sameValue verglichen, Box-Werte aus 1 bis 4 Längen in der Form mit vier Werten
 * ("24px 48px" = "24px 48px 24px 48px", "0" = "0 0 0 0").
 */
export function sameParts(a, b) {
  if (a === undefined || b === undefined) return a === b;
  const parts = (v) => splitTop(String(v).trim().replace(/\s+/g, ' '), ' ');
  const box = (p) =>
    p.length <= 4 && p.every((x) => parseLength(x) !== null) ? [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]] : p;
  const pa = box(parts(a));
  const pb = box(parts(b));
  return pa.length === pb.length && pa.every((x, i) => sameValue(x, pb[i]));
}
