// FK-145: Leagues › a league › Grid: clubs by days on one screen, every competition, hovers and clicks.
import { expect, test, type Page } from '@playwright/test';
import { section } from './menu';

test.use({ viewport: { width: 1900, height: 870 } });
async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('Premier League › Grid: 20 rows, 14 days; every competition; the hover, ▶, and the clicks', async ({ page }) => {
  const errors = await open(page);
  await section(page, 'leagues');
  await page.getByTestId('how').getByRole('tab', { name: 'Grid', exact: true }).click();
  const grid = page.getByTestId('league-grid');
  await expect(grid.getByTestId('grid-row')).toHaveCount(20);
  await expect(grid.getByTestId('grid-day')).toHaveCount(14);
  await expect(page).toHaveTitle('Premier League grid · Nov 21 – Dec 4 — FootyKit');
  // Man City × Fulham, Sat Nov 21, in both clubs' rows
  const both = grid.locator('[data-match="401879233"]');
  await expect(both).toHaveCount(2);
  const cell = both.filter({ hasText: 'Fulham' });
  await expect(cell).toHaveAttribute('title', /^Sat, Nov 21 · \d\d:\d\d\nManchester City × Fulham\nPremier League · Round 11\nEtihad Stadium/);
  await expect(cell).toHaveAttribute('href', /google/);
  // every competition: a Champions League night in its own colour, named in the key; every club here is known in full
  const cup = grid.locator('[data-testid="grid-game"][data-comp="uefa.champions"]').first();
  const league = grid.locator('[data-testid="grid-game"][data-comp="eng.1"]').first();
  const border = (l: typeof cup) => l.evaluate((e) => getComputedStyle(e).borderTopColor);
  expect(await border(cup)).not.toBe(await border(league));
  await expect(grid.getByTestId('grid-key').locator('[data-comp="uefa.champions"]')).toBeVisible();
  await expect(grid.getByTestId('grid-partial')).toHaveCount(0);
  // the count is the row's cells
  const row = grid.locator('[data-testid="grid-row"]').filter({ has: page.locator('[data-match="401879233"]', { hasText: 'Fulham' }) });
  await expect(row.getByTestId('grid-n')).toHaveText(String(await row.getByTestId('grid-game').count()));
  // ▶ a week, ← back
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(grid).toHaveAttribute('data-start', '2026-11-28');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(grid).toHaveAttribute('data-start', '2026-11-21');
  // a day's head: that day in Matches; a club: its calendar
  await grid.locator('[data-testid="grid-day"][data-day="2026-11-22"] button').click();
  await expect(page.getByTestId('day-list')).toBeVisible();
  await expect(page).toHaveTitle(/^Day · Nov 22/);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await grid.locator('[data-testid="grid-row"][data-team="ARS"]').getByRole('button').click();
  await expect(page).toHaveURL(/view=cal&team=359/);
  expect(errors).toEqual([]);
});

test('every league fits one screen at 1900 × 870, no scrolling; the leagues known in part say so', async ({ page }) => {
  const errors = await open(page);
  for (const [l, n, partial] of [['eng.1', 20, 0], ['esp.1', 20, 1], ['ita.1', 20, 1], ['ger.1', 18, 1], ['fra.1', 18, 1], ['bra.1', 20, 0]] as const) {
    await page.goto(`/football/?view=grid&league=${l}`);
    const grid = page.getByTestId('league-grid');
    await expect(grid.getByTestId('grid-row'), l).toHaveCount(n);
    await expect(grid.getByTestId('grid-partial'), l).toHaveCount(partial);
    const g = await page.evaluate(() => ({
      down: document.documentElement.scrollHeight - window.innerHeight,
      wide: document.documentElement.scrollWidth - window.innerWidth,
      head: document.querySelector('[data-testid="top-bar"]')!.getBoundingClientRect().height,
      inHeader: !!document.querySelector('.fk-head-controls [data-testid="date-text"]'),
      row: document.querySelector('[data-testid="grid-row"]')!.getBoundingClientRect().height,
      cut: [...document.querySelectorAll<HTMLElement>('.fk-grid-opp, .fk-grid-club')].filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
    }));
    expect(g.down, `${l} page scroll`).toBeLessThanOrEqual(0);
    expect(g.wide, l).toBeLessThanOrEqual(0);
    expect([g.head, g.inHeader], l).toEqual([92, true]);
    expect(g.row, l).toBeGreaterThanOrEqual(24);
    expect(g.cut, `${l}: names cut`).toEqual([]);
    await page.screenshot({ path: `test-output/fk145-${l}.png` });
    // weeks already played: a league club's name and the score both fit (a cup's longer names may end in "…", the hover has them)
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Previous', exact: true }).click();
    await expect(grid.locator('.fk-grid-score').first(), l).toBeVisible();
    expect(await page.locator(`[data-testid="grid-game"][data-comp="${l}"] .fk-grid-opp`).evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent)), `${l}: names cut beside a score`).toEqual([]);
    await page.screenshot({ path: `test-output/fk145-${l}-played.png` });
  }
  expect(errors).toEqual([]);
});
