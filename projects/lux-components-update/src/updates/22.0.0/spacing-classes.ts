/**
 * Die alten Abstandsklassen lux-m*-N und lux-p*-N (2^N px, Stufe 0 = 0 px) sind deprecated. Nachfolger sind die Klassen
 * der Spacing-Skala lux-m*-space-* und lux-p*-space-* (Faktor x 4 px) mit demselben Pixelwert.
 */
export const SPACING_STEPS: Record<string, string> = { 0: '0', 1: '0-5', 2: '1', 3: '2', 4: '4', 5: '8', 6: '16' };

/** Eine alte Abstandsklasse (Breakpoint-Präfixe wie lt-md: stehen davor und bleiben erhalten). */
export const OLD_SPACING_CLASS = /(?<![\w-])lux-([mp])([tblr]?)-([0-6])(?![\w-])/g;

/** Eine Abstandsklasse alt oder neu mit Breakpoint-Präfix, Eigenschaft, Seite und Stufe. */
const ANY_SPACING_CLASS = /(?<![\w-])((?:[a-z]+(?:-[a-z]+)*\\?:)?)lux-([mp])([tblr]?)-(space-\d+(?:-5)?|[0-6])(?![\w-])/g;

/**
 * Prüft, ob in der Zeile Kurzform und Seitenklasse derselben Eigenschaft mit demselben Präfix zusammen stehen und
 * mindestens eine davon eine alte Klasse ist (z.B. "lux-p-3 lux-pt-0"). Bei den alten Klassen gewann wegen der Reihenfolge
 * im CSS meist die Kurzform, bei den space-Klassen gewinnt die Seitenklasse. Solche Zeilen werden nicht automatisch ersetzt.
 * @param line Die Zeile.
 */
export function hasSpacingMix(line: string): boolean {
  const groups = new Map<string, { short: boolean; side: boolean; old: boolean }>();
  for (const match of line.matchAll(ANY_SPACING_CLASS)) {
    const key = `${match[1]}lux-${match[2]}`;
    const group = groups.get(key) ?? { short: false, side: false, old: false };
    if (match[3]) {
      group.side = true;
    } else {
      group.short = true;
    }
    if (!match[4].startsWith('space-')) {
      group.old = true;
    }
    groups.set(key, group);
  }
  return [...groups.values()].some((group) => group.old && group.short && group.side);
}

/**
 * Ersetzt die alten Abstandsklassen zeilenweise durch die space-Klassen. Zeilen mit gemischter Kurzform und Seitenklasse
 * (siehe {@link hasSpacingMix}) bleiben unverändert.
 * @param content Der Dateiinhalt.
 */
export function replaceSpacingClasses(content: string): string {
  return content
    .split(/(\r?\n)/)
    .map((line) =>
      hasSpacingMix(line)
        ? line
        : line.replace(
            OLD_SPACING_CLASS,
            (_match, property: string, side: string, step: string) => `lux-${property}${side}-space-${SPACING_STEPS[step]}`
          )
    )
    .join('');
}
