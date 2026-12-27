// FK-142 / FK-148: a link with `day=` and no view (bettracker's "Football" link on a day) opens the day view on that day, not
// on today; a reload keeps it. An old bookmark's `date=` opens today. (Vercel serves /football and /football/ alike; the local preview only the second.)
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-12-22T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

async function showsDec21(page: Page) {
  await expect(page.getByTestId('date-text')).toContainText(/\b21\b/);
  await expect(page.getByTestId('day-list')).toHaveAttribute('aria-label', /\b21\b/);
  await expect(page).toHaveTitle(/^Day · Dec 21/);
  await expect(page).toHaveURL(/\?date=2026-12-21$/);
}

test('FK-142: a link to yesterday opens yesterday, a reload keeps it, and Today goes back to today', async ({ page }) => {
  const errors = await open(page, '?day=2026-12-21&date=2026-12-21');
  await showsDec21(page);
  await page.reload();
  await showsDec21(page);
  await page.getByTestId('today').click();
  await expect(page).toHaveURL(/\?date=2026-12-22$/);
  await expect(page.getByTestId('date-text')).toContainText(/\b22\b/);
  expect(errors).toEqual([]);
});

test('FK-148: a bookmark saved on Nov 14 opens today; ← and → still go back to a day', async ({ page }) => {
  const errors = await open(page, '?date=2026-11-14');
  await expect(page).toHaveTitle(/^Day · Dec 22/);
  await expect(page).toHaveURL(/\?date=2026-12-22$/);
  await expect(page.getByTestId('date-text')).toContainText(/\b22\b/);
  await page.getByLabel('Pick a date').fill('2026-12-21');
  await showsDec21(page);
  await page.goBack();
  await expect(page).toHaveTitle(/^Day · Dec 22/);
  await page.goForward();
  await showsDec21(page);
  // the same address opened anew (a bookmark made just now): today
  await page.goto('about:blank');
  await page.goto('/football/?date=2026-12-21');
  await expect(page).toHaveTitle(/^Day · Dec 22/);
  expect(errors).toEqual([]);
});

test('FK-142: an address without a day still opens today', async ({ page }) => {
  const errors = await open(page, '');
  await expect(page).toHaveTitle(/^Day · Dec 22/);
  expect(errors).toEqual([]);
});
