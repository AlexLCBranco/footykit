// FK-147: a click on a row of a league table lights it, several at once; they stay lit through the rounds, the columns,
// the Relegation page and a reload; the box says how they stand against each other. "Now" is 2026-11-21 (the fixture).
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('league-row').first()).toBeVisible();
  return errors;
}

const rows = (page: Page) => page.getByTestId('league-row');
const lit = (page: Page) => page.locator('[data-testid="league-row"].fk-row-lit');
/** a click on row `i`'s place: no link there */
const pick = (page: Page, i: number) => rows(page).nth(i).locator('.fk-rank').click();

test('three rows: lit, the box lists their games; a round on, other columns, a reload: still lit; Esc clears', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const before = await page.getByTestId('league-split').locator('table').first().boundingBox();
  const names: string[] = [];
  for (const i of [0, 2, 4]) { names.push((await rows(page).nth(i).getAttribute('data-team'))!); await pick(page, i); }
  await expect(lit(page)).toHaveCount(3);
  await expect(page.getByTestId('picked-count')).toHaveText('3 picked · Clear');
  const box = page.getByTestId('picked-box');
  await expect(box.getByTestId('picked-row')).toHaveCount(3);
  expect(await box.getByTestId('picked-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-team')))).toEqual(names);
  await expect(box.getByTestId('picked-gap')).toHaveCount(6);
  await expect(box.getByTestId('picked-game')).toHaveCount(6);
  // beside the table at this width, which stays where it was
  await expect(page.getByTestId('beside-table')).toHaveAttribute('data-place', 'beside');
  const after = await page.getByTestId('league-split').locator('table').first().boundingBox();
  expect([after!.x, after!.width, after!.height]).toEqual([before!.x, before!.width, before!.height]);
  await page.screenshot({ path: 'test-output/fk147/three.png' });

  const litTeams = () => lit(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-team')).sort());
  const want = [...names].sort();
  await page.getByTestId('lt-prev').click();
  await page.getByTestId('lt-prev').click();
  expect(await litTeams()).toEqual(want);
  await page.getByTestId('lt-next').click();
  expect(await litTeams()).toEqual(want);
  for (const set of await page.getByTestId('lt-set').all()) { await set.click(); expect(await litTeams()).toEqual(want); }
  await page.reload();
  await expect(lit(page)).toHaveCount(3);
  expect(await litTeams()).toEqual(want);
  // away and back
  await page.getByTestId('lt-race').click();
  await expect(page.getByTestId('rel-page')).toBeVisible();
  await expect(page.getByTestId('picked-count')).toHaveText('3 picked · Clear');
  await page.goBack();
  await expect(lit(page)).toHaveCount(3);
  // a second click turns one off
  await lit(page).first().locator('.fk-rank').click();
  await expect(lit(page)).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(lit(page)).toHaveCount(0);
  await expect(page.getByTestId('picked-count')).toHaveCount(0);
  await expect(page.getByTestId('picked-box')).toHaveCount(0);
  await expect(page).not.toHaveURL(/team=/);
  expect(errors).toEqual([]);
});

test('a team\'s name still opens its calendar and lights nothing; a number still lists its games', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  await rows(page).first().getByTestId('lt-rec').first().click();
  await expect(page.getByTestId('lt-games-popup')).toBeVisible();
  await expect(lit(page)).toHaveCount(0);
  // Esc is for the pop-up first
  await pick(page, 3);
  await rows(page).first().getByTestId('lt-rec').first().click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('lt-games-popup')).toHaveCount(0);
  await expect(lit(page)).toHaveCount(1);
  await page.getByTestId('picked-clear').click();
  await expect(lit(page)).toHaveCount(0);
  await rows(page).first().locator('.fk-ucl-team .fk-team-link').click();
  await expect(page).toHaveURL(/view=cal&team=\d+/);
  await page.goBack();
  await expect(rows(page).first()).toBeVisible();
  await expect(lit(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('one team: its next five games with each opponent\'s place; a click low on the page does not move it', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  const errors = await open(page, '?view=table&league=esp.1');
  const row = rows(page).nth(15).locator('.fk-rank');
  await row.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  await row.click();
  await expect(lit(page)).toHaveCount(1);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  await expect(page.getByTestId('picked-next')).toHaveCount(5);
  for (const t of await page.getByTestId('picked-place').allTextContents()) expect(t).toMatch(/^\d+(st|nd|rd|th)$/);
  // no room at the right: under the table
  await expect(page.getByTestId('beside-table')).toHaveAttribute('data-place', 'below');
  expect(errors).toEqual([]);
});

for (const league of ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1']) {
  test(`${league}: the Relegation page lights the same rows, and its own clicks count in the table`, async ({ page }) => {
    const errors = await open(page, `?view=table&league=${league}`);
    await rows(page).last().locator('.fk-rank').click();
    await expect(lit(page)).toHaveCount(1);
    const last = await rows(page).last().getAttribute('data-team');
    await page.getByTestId('lt-race').click();
    const rel = page.locator('[data-testid="rel-row"].fk-row-lit');
    await expect(rel).toHaveCount(1);
    await expect(rel).toHaveAttribute('data-team', last!);
    await page.locator('[data-testid="rel-row"]:not(.fk-row-lit)').first().locator('.fk-rank').click();
    await expect(rel).toHaveCount(2);
    await expect(page.getByTestId('picked-box')).toHaveAttribute('data-teams', '2');
    await page.screenshot({ path: `test-output/fk147/rel-${league}.png` });
    await page.getByTestId('rel-to-table').click();
    await expect(lit(page)).toHaveCount(2);
    await page.screenshot({ path: `test-output/fk147/table-${league}.png` });
    expect(errors).toEqual([]);
  });
}

test('a league\'s calendar page: its table lights rows the same way, and the address keeps them', async ({ page }) => {
  const errors = await open(page, '?view=league&comp=eng.1&team=359');
  await expect(lit(page)).toHaveCount(1);
  await expect(lit(page)).toHaveAttribute('data-team', 'ARS');
  await expect(lit(page)).toBeInViewport();
  await page.locator('[data-testid="league-row"]:not(.fk-row-lit)').first().locator('.fk-rank').click();
  await expect(lit(page)).toHaveCount(2);
  await expect(page).toHaveURL(/view=league&comp=eng\.1&team=359-\d+/);
  await page.reload();
  await expect(lit(page)).toHaveCount(2);
  expect(errors).toEqual([]);
});
