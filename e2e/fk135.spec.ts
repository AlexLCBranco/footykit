// FK-135 (calendarkit CK-111): Shift + click picks matches one by one into the box's selection: same outline, same
// bar, Esc or a click on empty space clears it; a Shift + click opens nothing; a box and Shift + clicks mix.
// "Now" 2026-11-01 (five leagues and a Copa do Brasil semi-final on the day).
import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-01T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** What the bar says and offers: its count, and each control (test id or words, and the zoom's days). */
async function barOf(page: Page) {
  const bar = page.getByTestId('selection-bar');
  await expect(bar).toBeVisible();
  return {
    count: await bar.getByTestId('selection-count').textContent(),
    actions: await bar.locator('button, a').evaluateAll((els) => els.map((el) => `${el.getAttribute('data-testid') ?? el.textContent}:${el.getAttribute('data-days') ?? ''}`)),
  };
}

/** The games the selection's outline rule names (SelectionStyle: one rule for every selected game). */
const selectedIds = (page: Page) => page.evaluate(() => {
  const rule = [...document.querySelectorAll('style')].map((x) => x.textContent ?? '').find((t) => t.includes('[data-game-id=') && t.includes('outline:2px solid')) ?? '';
  return [...new Set([...rule.matchAll(/data-game-id="([^"]+)"/g)].map((x) => x[1]!))];
});

/** A box drawn from just left of the first item to just right of the last, through their middles. */
async function boxAround(page: Page, items: Locator[]) {
  const boxes = await Promise.all(items.map(async (i) => (await i.boundingBox())!));
  const left = Math.min(...boxes.map((b) => b.x)) + 4, right = Math.max(...boxes.map((b) => b.x + b.width)) - 4;
  const top = Math.min(...boxes.map((b) => b.y + b.height / 2)), bottom = Math.max(...boxes.map((b) => b.y + b.height / 2));
  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(right, bottom + 1, { steps: 10 });
  await page.mouse.up();
}

/** One box per item (the 2nd on with Shift held, which adds a box): for games no single box can take alone. */
async function boxEach(page: Page, items: Locator[]) {
  for (const [n, i] of items.entries()) {
    if (n) await page.keyboard.down('Shift');
    await boxAround(page, [i]);
    if (n) await page.keyboard.up('Shift');
  }
}

async function shiftClick(page: Page, target: Locator) {
  await page.keyboard.down('Shift');
  await target.click();
  await page.keyboard.up('Shift');
}

/** Shift + click three items: the bar shows 3 and the same actions as a box around them; one more Shift + click on one
 * leaves 2; nothing opened; Esc clears; a box then a Shift + click adds to it. `inner` is the part clicked (a link). */
async function check(page: Page, items: Locator[], inner: (item: Locator) => Locator, box = boxAround) {
  const url = page.url();
  const popups: unknown[] = [];
  page.context().on('page', (p) => popups.push(p));
  const ids = await Promise.all(items.map((i) => i.getAttribute('data-game-id')));
  // the box around the three, first
  await box(page, items);
  const byBox = await barOf(page);
  expect(byBox.count).toBe('3 matches selected');
  expect((await selectedIds(page)).sort()).toEqual([...ids].sort());
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);

  for (const i of items) await shiftClick(page, inner(i));
  const byShift = await barOf(page);
  expect(byShift).toEqual(byBox);
  expect((await selectedIds(page)).sort()).toEqual([...ids].sort());
  // a Shift + click on a selected one takes it out
  await shiftClick(page, inner(items[1]!));
  expect((await barOf(page)).count).toBe('2 matches selected');
  expect((await selectedIds(page)).sort()).toEqual([ids[0], ids[2]].sort());
  // nothing opened, no text selected
  expect(page.url()).toBe(url);
  expect(popups).toEqual([]);
  expect(await page.evaluate(() => String(window.getSelection() ?? ''))).toBe('');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);

  // a box, then a Shift + click adds to it
  await box(page, items.slice(0, 2));
  expect((await barOf(page)).count).toBe('2 matches selected');
  await shiftClick(page, inner(items[2]!));
  expect((await barOf(page)).count).toBe('3 matches selected');
  expect((await selectedIds(page)).sort()).toEqual([...ids].sort());
}

test('FK-135: Shift + click on the Today list', async ({ page }) => {
  const errors = await open(page, '');
  const rows = page.getByTestId('match-row');
  await expect(rows.nth(3)).toBeVisible();
  // the match's Google link (↗) under the click: it must not open
  await check(page, [rows.nth(0), rows.nth(1), rows.nth(2)], (r) => r.locator('a.fk-ext'));
  expect(errors).toEqual([]);
});

test('FK-135: Shift + click on a club\'s Calendar', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=364&span=month');
  const games = page.locator('.fk-cal-grid [data-game-id]');
  await expect(games.first()).toBeVisible();
  await expect(games.nth(3)).toBeVisible();
  // no week of the recorded season has three games of one club: the box's selection is one box per game
  await check(page, [games.nth(0), games.nth(1), games.nth(2)], (g) => g.locator('a.fk-cell-time'), boxEach);
  expect(errors).toEqual([]);
});

test('FK-135: Shift + click on the Slate', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  const cards = page.getByTestId('slate-card');
  await expect(cards.nth(3)).toBeVisible();
  // three cards side by side in the first row
  await check(page, [cards.nth(0), cards.nth(1), cards.nth(2)], (c) => c.locator('a.fk-ext'));
  expect(errors).toEqual([]);
});
