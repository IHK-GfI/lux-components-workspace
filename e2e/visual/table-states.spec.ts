import { expect, test } from '@playwright/test';
import { FormExamplePage } from '../form/support/form-example';
import { openExample, screenshotSoft } from './vrt-helper';

test('table-states/laden', async ({ page }) => {
  await openExample(page, 'table');
  // Mit dem Schalter liefert das simulierte DAO nie ein Ergebnis: Die Tabelle bleibt dauerhaft im Ladezustand.
  await FormExamplePage.forPage(page).options.setSwitch('Ladezustand simulieren (Skeleton)', true);
  await expect(page.locator('lux-table .lux-table-skeleton')).toBeVisible();

  await screenshotSoft(page, page.locator('lux-card.example-base-container'), 'table-laden.png');
});
