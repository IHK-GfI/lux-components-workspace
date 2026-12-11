import { expect, Locator, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FormExamplePage } from '../form/support/form-example';
import { FIXED_TIME, fitViewportToContent, openExample, openStable, pauseClock, screenshotSoft } from './vrt-helper';

/**
 * Screenshot-Test für jede Beispielseite unter /components-overview/example/*.
 *
 * Die Routen werden direkt aus components-overview.routes.ts gelesen,
 * damit neue Beispiele automatisch abgedeckt sind.
 */
const ROUTES_FILE = path.resolve(__dirname, '../../projects/demo-app/src/app/components-overview/components-overview.routes.ts');

/** Seiten, die sich nicht stabil abbilden lassen – jeweils mit Begründung. */
const SKIP: Record<string, string> = {};

/** Pro Seite zu maskierende Bereiche (z. B. dynamische Inhalte). */
const MASKS: Record<string, (page: Page) => Locator[]> = {
  // Die Karte reicht bis in den Footer. Dessen Links verschieben sich mit der Länge der Versionsnummer.
  chat: (page) => [page.locator('lux-app-footer')],
  // Session-Ende des Session-Timers als Zeitstempel ("jetzt" + Laufzeit) – ändert sich bei jedem Aufruf.
  storage: (page) => [page.locator('example-base-content').getByText(/^\s*\d{13}\s*$/)]
};

/**
 * Pro Seite eingefügtes CSS. Listen mit max-height in vh würden mitwachsen, wenn der Test
 * den Viewport auf die Inhaltshöhe vergrößert (fitViewportToContent) – die Höhe hinge dann
 * vom Ladezeitpunkt ab. Deshalb wird der Wert fixiert, der sich beim Standard-Viewport ergibt.
 */
const STYLES: Record<string, string> = {
  list: '.custom-list { max-height: 550px !important; }',
  'infinite-scrolling': '.infinite-list { max-height: 550px !important; }',
  // Test-only override to keep the footer out of screenshots despite application styles.
  chat: 'lux-app-footer { visibility: hidden !important; }'
};

/**
 * Pro Seite das Element, auf das vor dem Screenshot gewartet wird. Standard ist die
 * Beispielkomponente selbst; Seiten, die ihre Daten verzögert laden, warten auf den geladenen Inhalt.
 */
const READY: Record<string, (exampleArea: Locator) => Locator> = {
  // Die Liste zeigt bis zum Ende der simulierten Ladezeit Skeletons.
  list: (exampleArea) => exampleArea.locator('lux-list-item').first(),
  'table-server': (exampleArea) => exampleArea.locator('lux-table .lux-row').first(),
  // Der Quill-Editor entsteht erst nach dem ersten Rendern (afterNextRender).
  quill: (exampleArea) => exampleArea.locator('lux-quill .ql-editor').first(),
  // Die Kundennummer wird per setTimeout (5 s) gesetzt, erst danach lädt das Label seine Bezeichnung.
  // Vorher ist der span leer (nicht sichtbar).
  'lookup-label': (exampleArea) => exampleArea.locator('lux-lookup-label span')
};

/**
 * Pro Seite Aktionen nach dem Laden, damit die Beispielkomponente überhaupt etwas zeigt.
 */
const PREPARE: Record<string, (page: Page, exampleArea: Locator) => Promise<void>> = {
  // Ohne Fehler bleibt lux-http-error leer, die Optionen spielen Beispielfehler ein.
  'http-error': async (page, exampleArea) => {
    await page.getByRole('button', { name: 'Als Map', exact: true }).click();
    await expect(exampleArea.locator('lux-http-error lux-message-box > *').first()).toBeVisible();
  }
};

function readExampleRoutes(): string[] {
  const source = readFileSync(ROUTES_FILE, 'utf8');
  const start = source.indexOf("path: 'example'");
  if (start < 0) {
    throw new Error(`Route "example" nicht gefunden in ${ROUTES_FILE}`);
  }
  const routes = [...source.slice(start).matchAll(/path:\s*'([^']+)'/g)].map((match) => match[1]).filter((route) => route !== 'example');
  if (routes.length === 0) {
    throw new Error(`Keine Beispielrouten gefunden in ${ROUTES_FILE}`);
  }
  return routes;
}

for (const route of readExampleRoutes()) {
  test(`example/${route}`, async ({ page }) => {
    test.skip(!!SKIP[route], SKIP[route]);

    // Die per Router geladene Beispielkomponente steht direkt hinter dem router-outlet.
    const exampleArea = page.locator('.example-base-content');
    const ready = READY[route]?.(exampleArea) ?? exampleArea.locator(':scope > router-outlet + *');
    await openStable(page, `/components-overview/example/${route}`, ready, STYLES[route]);
    if (PREPARE[route]) {
      await PREPARE[route](page, exampleArea);
      await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
      await fitViewportToContent(page);
    }

    // Bevorzugt nur die Beispielkarte ohne Konfiguration. Seiten ohne Beispielkarte
    // (nur Optionen oder eigenes Layout) werden komplett aufgenommen.
    const exampleCard = exampleArea.locator('lux-card.example-base-container');
    const target = (await exampleCard.count()) > 0 ? exampleCard : exampleArea;

    await expect(target).toHaveScreenshot(`${route}.png`, { mask: MASKS[route]?.(page) ?? [] });
  });
}

test('example/breadcrumb-wrap', async ({ page }) => {
  await openStable(page, '/components-overview/example/breadcrumb', page.locator('lux-breadcrumb').first());
  await page.getByRole('switch', { name: 'Mehrzeilig (Umbruch)' }).click();
  await page
    .getByRole('textbox', { name: 'Name' })
    .first()
    .fill('Ein langer Breadcrumb-Eintrag mit mehreren Worten fuer den Umbruch und noch mehr Text');
  await page.addStyleTag({ content: 'lux-breadcrumb:first-of-type .lux-breadcrumb-container { width: 500px; }' });

  const breadcrumb = page.locator('lux-breadcrumb').first();
  const items = breadcrumb.locator('li');
  const title = items.nth(0).locator('a');
  const lines = await title.evaluate((link) => Array.from(link.getClientRects(), (rect) => ({ y: rect.y, bottom: rect.bottom })));
  const decoration = await title.evaluate((link) => {
    const style = getComputedStyle(link);
    return { break: style.boxDecorationBreak, paddingLeft: style.paddingLeft };
  });
  const iconBox = await items.nth(0).locator('lux-icon').boundingBox();
  const secondBox = await items.nth(1).boundingBox();
  expect(lines.length).toBeGreaterThan(1);
  expect(decoration).toEqual({ break: 'clone', paddingLeft: '4px' });
  expect(iconBox).not.toBeNull();
  expect(secondBox).not.toBeNull();
  expect(secondBox!.y).toBeGreaterThan(lines[0].y);
  expect(secondBox!.y).toBeLessThan(lines.at(-1)!.bottom);
  expect(secondBox!.x).toBeGreaterThan(iconBox!.x + iconBox!.width);

  await screenshotSoft(page, breadcrumb, 'breadcrumb-wrap.png');
});

test('example/paginator-loading', async ({ page }) => {
  await openExample(page, 'paginator');
  const options = FormExamplePage.forPage(page).options;
  const paginator = page.locator('example-base-content lux-paginator');
  const controls = paginator.locator('mat-paginator');
  const skeleton = paginator.locator('.lux-paginator-skeleton');
  const range = controls.locator('.mat-mdc-paginator-range-label');

  await options.setText('luxPageIndex', '2');
  await expect(range).toContainText('11');
  const previousRange = await range.innerText();

  await pauseClock(page);
  const loading = options.switch('luxLoading');
  await loading.click();
  await page.clock.runFor(100);
  await expect(loading).toBeChecked();
  await expect(skeleton).toBeVisible();
  await expect(controls).toBeHidden();
  await expect(skeleton.locator('.lux-paginator-skeleton-page-size')).toBeVisible();
  await expect(skeleton.locator('.lux-paginator-skeleton-button')).toHaveCount(4);
  await screenshotSoft(page, paginator.locator('..'), 'paginator-loading.png');

  await options.switch('luxHidePageSize').click();
  await options.switch('luxShowFirstLastButtons').click();
  await page.clock.runFor(100);
  await expect(skeleton.locator('.lux-paginator-skeleton-page-size')).toHaveCount(0);
  await expect(skeleton.locator('.lux-paginator-skeleton-button')).toHaveCount(2);

  await page.clock.runFor(4750);
  await expect(skeleton).toBeVisible();
  await page.clock.runFor(175);
  await expect(loading).not.toBeChecked();
  await expect(skeleton).toHaveCount(0);
  await expect(controls).toBeVisible();
  await expect(range).toHaveText(previousRange);
});

test('example/table-server-loading', async ({ page }) => {
  // Die Server-Demo lädt ihre Daten per Timer (1 s). Der Skeleton ist nur in diesem Zeitfenster sichtbar.
  // Mit laufender Uhr ist das ein Wettlauf gegen den Timer (unter Last rot). Deshalb die Uhr schon vor dem
  // Laden anhalten und nur in kleinen Schritten vorrücken, bis das Skeleton da ist: Der Timer startet mit der
  // Anfrage und kann danach höchstens einen Schritt (20 ms) gelaufen sein.
  await page.clock.install({ time: FIXED_TIME });
  await page.clock.pauseAt(FIXED_TIME + 1000);
  await page.goto('/components-overview/example/table-server');
  const table = page.locator('.example-base-content lux-table').first();
  const skeleton = table.locator('.lux-table-skeleton');
  await expect(async () => {
    if ((await skeleton.count()) === 0) {
      await page.clock.runFor(20);
    }
    expect(await skeleton.count()).toBeGreaterThan(0);
  }).toPass({ timeout: 15_000, intervals: [50] });

  await page.evaluate(() => document.fonts.ready);
  await fitViewportToContent(page);
  await expect(skeleton).toBeVisible();

  await expect(table).toHaveScreenshot('table-server-loading.png', { animations: 'disabled' });
});
