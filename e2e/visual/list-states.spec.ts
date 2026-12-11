import { expect, test } from '@playwright/test';
import { FormExamplePage } from '../form/support/form-example';
import { openStable, screenshotSoft } from './vrt-helper';

test('list-states/laden', async ({ page }) => {
  const list = page.locator('lux-list');
  // Wie in examples.spec.ts: max-height in vh würde sonst beim Anpassen des Viewports mitwachsen.
  await openStable(
    page,
    '/components-overview/example/list',
    list.locator('lux-list-item').first(),
    '.custom-list { max-height: 550px !important; }'
  );

  await FormExamplePage.forPage(page).options.setSwitch('luxLoading (Ladestatus mit Skeleton anzeigen)', true);
  await expect(list.locator('lux-skeleton').first()).toBeVisible();
  await expect(list.locator('lux-list-item')).toHaveCount(0);

  await screenshotSoft(page, page.locator('lux-card.example-base-container'), 'list-laden.png');

  const textSkeleton = list.locator('.lux-list-skeleton-text').first();
  await list.evaluate((element) => element.style.setProperty('--lux-component-list-skeleton-text-width', '50%'));
  const widthRatio = await textSkeleton
    .locator('.lux-skeleton__item')
    .first()
    .evaluate((line) => {
      return line.getBoundingClientRect().width / line.parentElement!.getBoundingClientRect().width;
    });
  expect(widthRatio).toBeCloseTo(0.5);
});
