// FK-120: the Slate's line of leagues lists only the leagues and cups that have a game on the day shown; a day change
// the open competition doesn't play on goes to "All matches". Fixture days: Nov 30 = LaLiga and Serie A only; Dec 1 =
// Premier League, Coppa Italia and DFB-Pokal.
import { expect, test, type Page } from '@playwright/test';
import { litPart } from './menu';

const NOW = '2026-11-30T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** Every part of the Slate line, on the row and in "More". */
async function parts(page: Page) {
  await page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]').first().waitFor();
  const row = await page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.value!));
  const more = page.getByTestId('sub-more');
  if (!(await more.count())) return row;
  await more.click();
  const rest = await page.getByTestId('sub-more-menu').locator('[data-value]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.value!));
  await page.keyboard.press('Escape');
  return [...row, ...rest];
}

test('FK-120: a day with games in 2 leagues shows exactly those 2; a new day changes the line', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await expect(page.getByTestId('date-text')).toHaveText(/Nov 30/);
  await expect.poll(() => parts(page)).toEqual(['all', 'mine', 'notes', 'spots', 'esp.1', 'ita.1']);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('date-text')).toHaveText(/Dec 1/);
  await expect.poll(() => parts(page)).toEqual(['all', 'mine', 'notes', 'spots', 'eng.1', 'ita.coppa_italia', 'ger.dfb_pokal']);
  expect(errors).toEqual([]);
});

test('FK-120: a new day the open league has no game on goes to "All matches"', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  // the Premier League has no game on Nov 30 (today here): its part stays lit so you see where you are
  await expect(litPart(page)).toHaveAttribute('data-value', 'eng.1');
  await page.getByLabel('Pick a date').fill('2026-12-01');
  await expect(page).toHaveTitle('Premier League Slate · Dec 1 — FootyKit');
  await page.getByLabel('Pick a date').fill('2026-11-30');
  await expect(page).toHaveTitle('All matches · Nov 30 — FootyKit');
  await expect(litPart(page)).toHaveAttribute('data-value', 'all');
  await expect.poll(() => parts(page)).toEqual(['all', 'mine', 'notes', 'spots', 'esp.1', 'ita.1']);
  expect(errors).toEqual([]);
});
