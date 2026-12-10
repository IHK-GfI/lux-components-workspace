import { expect, test } from '@playwright/test';
import { FormExamplePage } from '../form/support/form-example';
import { openStable, screenshotSoft } from './vrt-helper';

test('list-states/laden', async ({ page }) => {
  // Wie in examples.spec.ts: max-height in vh würde sonst beim Anpassen des Viewports mitwachsen.
  await openStable(
    page,
    '/components-overview/example/list',
    page.locator('.example-base-content > router-outlet + *'),
    '.custom-list { max-height: 550px !important; }'
  );
  // Die Demo füllt die Liste per Timer. Vorspulen, damit der Timer sicher abgelaufen ist
  // und das Skeleton ausschließlich vom Schalter abhängt.
  await page.clock.runFor(5 * 60 * 1000);
  const list = page.locator('lux-list');
  await expect(list.locator('lux-list-item').first()).toBeVisible();

  await FormExamplePage.forPage(page).options.setSwitch('luxLoading (Ladestatus mit Skeleton anzeigen)', true);
  await expect(list.locator('lux-skeleton').first()).toBeVisible();
  await expect(list.locator('lux-list-item')).toHaveCount(0);

  await screenshotSoft(page, page.locator('lux-card.example-base-container'), 'list-laden.png');
});
