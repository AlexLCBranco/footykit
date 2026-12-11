// FK-115: the tab title on two pages, and the header, say "FootyKit" (two capitals). Same setup as nav.spec.ts.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search = '') {
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
}

test('FK-115: the tab title and the header read "FootyKit" on two pages', async ({ page }) => {
  for (const search of ['', '?view=relegation&league=bra.1']) {
    await open(page, search);
    await expect(page).toHaveTitle(/ — FootyKit$/);
    await expect(page.getByTestId('app-name')).toHaveText('FootyKit');
  }
});
