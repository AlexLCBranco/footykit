// FK-81 / FK-82 (Batch B: league table column sets and record games, competition icon tables). Same setup as
// features.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot, nothing from ESPN.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const num = async (page: Page, row: string, group: string, res = 'p') =>
  Number(await page.locator(`[data-testid="league-row"][data-team="${row}"] [data-testid="lt-rec"][data-group="${group}"][data-res="${res}"]`).first().textContent());

test('FK-81: switch column sets, hover a home record to list its games as links, a click pins it, a round back updates the set', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const pageEl = page.getByTestId('league-page');
  await expect(pageEl).toHaveAttribute('data-set', 'main');
  // Main is today's table: Pts first, the last 5 · next 3 squares
  await expect(page.locator('[data-testid="league-row"]').first().getByTestId('league-square').first()).toBeVisible();

  await page.locator('[data-testid="lt-set"][data-value="homeAway"]').click();
  await expect(pageEl).toHaveAttribute('data-set', 'homeAway');
  await expect(page.getByTestId('lt-group').first()).toHaveText('Home');
  await expect(page.getByTestId('league-square')).toHaveCount(0);

  const homeP = await num(page, 'ARS', 'home');
  const awayP = await num(page, 'ARS', 'away');
  const round = Number(await page.getByTestId('lt-round').getAttribute('data-round'));
  // every Premier League team has played once per round
  expect(homeP + awayP).toBe(round);

  const cell = page.locator('[data-testid="league-row"][data-team="ARS"] [data-testid="lt-rec"][data-group="home"][data-res="p"]').first();
  await cell.hover();
  const pop = page.getByTestId('lt-games-popup');
  await expect(pop).toBeVisible();
  const games = pop.getByTestId('lt-game');
  await expect(games).toHaveCount(homeP);
  for (let i = 0; i < homeP; i++) {
    await expect(games.nth(i)).toHaveAttribute('data-home', 'true');
    await expect(games.nth(i)).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=Arsenal/);
    await expect(games.nth(i)).toHaveAttribute('target', '_blank');
  }

  // a click pins it: it stays after the pointer leaves
  await cell.click();
  await expect(pop).toHaveAttribute('data-pinned', 'true');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(300);
  await expect(pop).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);

  // a hover closes when the pointer leaves
  await page.locator('[data-testid="league-row"][data-team="ARS"] [data-testid="lt-rec"][data-group="away"][data-res="w"]').first().hover();
  await expect(pop).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(pop).toHaveCount(0);

  // a round back: the set stays, its records are counted over one round fewer
  await page.getByTestId('lt-prev').click();
  await expect(page.getByTestId('lt-round')).toHaveAttribute('data-round', String(round - 1));
  await expect(pageEl).toHaveAttribute('data-set', 'homeAway');
  expect((await num(page, 'ARS', 'home')) + (await num(page, 'ARS', 'away'))).toBe(round - 1);

  // the halves add up to the Main record too
  await page.locator('[data-testid="lt-set"][data-value="halves"]').click();
  expect((await num(page, 'ARS', 'top')) + (await num(page, 'ARS', 'bottom'))).toBe(round - 1);
  await expect(page.getByTestId('lt-group').first()).toContainText('top half');
  // no scroll bars inside tables (FK-5)
  const overflow = await page.getByTestId('league-split').evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});
