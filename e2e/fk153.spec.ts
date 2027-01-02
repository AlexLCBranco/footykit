// FK-153: a right-click on a match, a club or a competition opens its own small menu; links, text boxes and the empty
// page keep the browser's.
import { expect, test, type Locator, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((n) => {
    (window as { __FK_NOW__?: string }).__FK_NOW__ = n;
    window.addEventListener('contextmenu', (e) => { (window as { browserMenu?: boolean }).browserMenu = !e.defaultPrevented; });
  }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
const menu = (page: Page) => page.getByTestId('right-click-menu');
const line = (page: Page, id: string) => menu(page).getByTestId(`rc-${id}`);
const browsers = (page: Page) => page.evaluate(() => (window as { browserMenu?: boolean }).browserMenu);
async function rightClick(page: Page, el: Locator, kind: string) {
  await el.click({ button: 'right' });
  await expect(menu(page)).toHaveAttribute('data-kind', kind);
  expect(await browsers(page)).toBe(false);
}
test.beforeEach(({ context }) => context.grantPermissions(['clipboard-read', 'clipboard-write']));

test('a Slate card: its lines, at the pointer; copied as text, as a picture and as a link; a club\'s calendar', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  const card = page.getByTestId('slate-card').first();
  const spot = card.getByTestId('card-stadium');
  await rightClick(page, spot, 'match');
  await expect(line(page, 'open')).toHaveAttribute('href', /google\.com\/search/);
  await expect(line(page, 'comp')).toHaveText('Open the Premier League');
  await expect(menu(page).getByRole('menuitem')).toHaveCount(13); // FK-168: two FotMob lines
  await page.screenshot({ path: 'test-output/fk153/card.png' });
  await line(page, 'copy-text').click();
  await expect(menu(page)).toHaveCount(0);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Premier League');
  await rightClick(page, spot, 'match');
  await line(page, 'copy-picture').click();
  await expect(line(page, 'copy-picture')).toHaveText('Copied ✓', { timeout: 20_000 });
  expect(await page.evaluate(async () => (await navigator.clipboard.read())[0]!.types)).toContain('image/png');
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, spot, 'match');
  await line(page, 'copy-link').click();
  await expect(menu(page)).toHaveCount(0);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`games=${await card.getAttribute('data-game-id')}`);
  await rightClick(page, spot, 'match');
  await line(page, 'home').click();
  await expect(page.getByTestId('team-calendar')).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a table row is its club: list, and compare with another club', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const row = page.getByTestId('league-row').first();
  await rightClick(page, row.locator('.fk-rank'), 'team');
  await page.screenshot({ path: 'test-output/fk153/row.png' });
  await expect(page.locator('.fk-row-lit')).toHaveCount(0); // a right-click lights no row
  await line(page, 'list').click();
  await expect(page.getByTestId('team-list')).toBeVisible();
  await rightClick(page, page.getByTestId('team-header-name'), 'team');
  await expect(line(page, 'list')).toHaveCount(0); // already there
  await line(page, 'compare-with').click();
  await expect(page.getByTestId('team-calendar')).toBeVisible();
  await expect(page.locator('.fk-compare input')).toBeFocused();
  expect(errors).toEqual([]);
});

test('a calendar cell: its match, the club in it, its competition', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=359&span=month');
  const cell = page.locator('.fk-cal-cell.fk-cell-game').filter({ has: page.locator('[data-rc-comp="eng.1"]') }).first();
  await rightClick(page, cell.locator('.fk-daynum'), 'match');
  await line(page, 'comp').click();
  await expect(page.getByTestId('league-view')).toHaveAttribute('data-comp', 'eng.1');
  await page.goBack();
  await rightClick(page, cell.locator('[data-rc-comp="eng.1"]').first(), 'comp');
  await line(page, 'table').click();
  await expect(page.getByTestId('league-page')).toBeVisible();
  await page.goBack();
  await rightClick(page, cell.locator('.fk-cell-line [data-rc-team]:not([data-rc-team="359"])').first(), 'team');
  await line(page, 'compare').click();
  await expect(page).toHaveURL(/vs=/);
  expect(errors).toEqual([]);
});

test('links, text boxes, the empty page and Shift keep the browser\'s menu; Escape, a press outside and a scroll close ours', async ({ page }) => {
  await open(page, '?view=slate');
  const card = page.getByTestId('slate-card').first();
  await card.locator('a.fk-ext').click({ button: 'right' });
  expect(await browsers(page)).toBe(true);
  await page.mouse.click(3, 700, { button: 'right' });
  expect(await browsers(page)).toBe(true);
  await card.getByTestId('card-stadium').click({ button: 'right', modifiers: ['Shift'] });
  expect(await browsers(page)).toBe(true);
  await page.getByTestId('notes-hide').click();
  await card.locator('[contenteditable], textarea').first().click({ button: 'right' });
  expect(await browsers(page)).toBe(true);
  await expect(menu(page)).toHaveCount(0);
  const again = () => rightClick(page, card.getByTestId('card-stadium'), 'match');
  await again();
  await page.keyboard.press('ArrowDown');
  await expect(line(page, 'open')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await again();
  await page.mouse.click(3, 700);
  await expect(menu(page)).toHaveCount(0);
  await again();
  await page.mouse.wheel(0, 200);
  await expect(menu(page)).toHaveCount(0);
});
