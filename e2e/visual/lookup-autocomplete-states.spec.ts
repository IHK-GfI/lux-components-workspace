import { expect, test } from '@playwright/test';
import { FormExamplePage } from '../form/support/form-example';
import { openExample, pauseClock, prepareScreenshot } from './vrt-helper';

test('lookup-autocomplete-states/laden', async ({ page }) => {
  await openExample(page, 'lookup-autocomplete');
  // Die Demo setzt luxLoading nach 5 s zurück. Ohne angehaltene Uhr wäre der Ladezustand
  // beim Screenshot je nach Laufzeit schon vorbei.
  await pauseClock(page);
  const toggle = FormExamplePage.forPage(page).options.switch('luxLoading');
  await toggle.click();
  // Der Toggle verarbeitet den Klick erst nach einem Timer (100 ms).
  await page.clock.runFor(100);
  await expect(toggle).toBeChecked();

  // screenshotSoft würde das Optionspanel durch Blur und Viewport-Anpassung wieder schließen.
  // Deshalb den Screenshot vorher vorbereiten und das Panel erst danach öffnen.
  await prepareScreenshot(page);
  await page.locator('example-base-content lux-lookup-autocomplete').first().getByRole('combobox').click();
  await page.mouse.move(0, 0);
  // Das Panel wird erst im nächsten Animationsframe positioniert; die Uhr ist angehalten.
  await page.clock.runFor(100);
  await expect(page.getByRole('listbox')).toBeVisible();
  await expect(page.locator('.lux-skeleton-option lux-skeleton')).toBeVisible();

  await expect.soft(page.locator('lux-card.example-base-container')).toHaveScreenshot('lookup-autocomplete-laden.png');
});
