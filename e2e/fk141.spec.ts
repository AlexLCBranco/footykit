// FK-141: on the Tables page a "Last 5 · next 3" square opens the row team's schedule page (its Team Calendar) on one
// click, in the app, and the Google search for the match on a double click, in a new tab. The hover says both.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.context().route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>search</title>' }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const firstRow = (page: Page) => page.locator('[data-testid="league-row"]').first();
const teamOf = async (page: Page) => (await firstRow(page).locator('.fk-team-name').first().textContent())!.trim();

test('FK-141: one click on a table square opens the row team\'s schedule page and no new tab', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const name = await teamOf(page);
  const sq = firstRow(page).locator('[data-testid="league-square"].fk-usq-next').first();
  await expect(sq).toHaveAttribute('data-schedule', 'true');
  const tip = await sq.getAttribute('title');
  expect(tip).toContain(`Click: see ${name}'s games`);
  expect(tip).toContain('Double-click: look this match up on Google');
  let popups = 0;
  page.context().on('page', () => { popups++; });
  await sq.click();
  await expect(page).toHaveURL(/view=cal&team=/);
  await expect(page.getByTestId('league-page')).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(popups).toBe(0);
  expect(errors).toEqual([]);
});

test('FK-141: a double click opens the Google search for the match and the page does not move', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const sq = firstRow(page).locator('[data-testid="league-square"].fk-usq-W, [data-testid="league-square"].fk-usq-D, [data-testid="league-square"].fk-usq-L').first();
  const href = await sq.getAttribute('href');
  const url = page.url();
  const [popup] = await Promise.all([page.waitForEvent('popup'), sq.dblclick()]);
  await popup.waitForLoadState();
  expect(popup.url()).toBe(href);
  await popup.close();
  // the waiting single click was cancelled: still on the table, well past the wait
  await page.waitForTimeout(600);
  expect(page.url()).toBe(url);
  await expect(page.getByTestId('league-page')).toBeVisible();
  expect(errors).toEqual([]);
});

test('FK-141: Enter on a focused square opens the schedule page; Ctrl+click still opens the Google search', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const sq = firstRow(page).locator('[data-testid="league-square"]').first();
  // headless Chromium opens no tab on Ctrl+click, so check the app leaves that click to the browser: the link's own
  // action is not blocked and the page does not move
  await page.evaluate(() => {
    const w = window as { __fkClicks?: boolean[] };
    w.__fkClicks = [];
    window.addEventListener('click', (e) => { e.preventDefault(); w.__fkClicks!.push(e.defaultPrevented); }, { capture: false });
    document.addEventListener('click', (e) => { w.__fkClicks!.push(e.defaultPrevented); });
  });
  await sq.click({ modifiers: ['Control'] });
  expect(await page.evaluate(() => (window as { __fkClicks?: boolean[] }).__fkClicks![0])).toBe(false);
  await page.waitForTimeout(500);
  await expect(page.getByTestId('league-page')).toBeVisible();
  await sq.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/view=cal&team=/);
  expect(errors).toEqual([]);
});

test('FK-141: a team with no schedule page in the app keeps one click = Google', async ({ page }) => {
  const errors = await open(page, '?view=table&league=esp.1');
  const plain = page.locator('[data-testid="league-square"]:not([data-schedule])').first();
  await expect(plain).toHaveAttribute('title', /Search the match on Google$/);
  const [popup] = await Promise.all([page.waitForEvent('popup'), plain.click()]);
  await popup.close();
  await expect(page.getByTestId('league-page')).toBeVisible();
  expect(errors).toEqual([]);
});
