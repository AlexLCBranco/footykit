// FK-132 (calendarkit CK-82): the selection box can start outside the list: a drag from the empty space left of a
// club's List, ending inside it, selects the matches it touched; a drag from a button draws no box; a plain click on
// empty space clears the selection. "Now" 2026-12-01.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-12-01T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** A point left of the list, on empty page (nothing selectable or clickable under it). */
async function emptyLeftOf(page: Page, sel: string) {
  const b = (await page.locator(sel).first().boundingBox())!;
  const p = { x: Math.max(2, b.x - 12), y: b.y + 4 };
  const under = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y)!;
    return { game: !!el.closest('[data-game-id]'), control: !!el.closest('button, a, input, [data-capture-exclude="true"]'), inCapture: !!el.closest('.fk-capture [data-testid="team-row"]') };
  }, p);
  expect(under).toEqual({ game: false, control: false, inCapture: false });
  return p;
}

test('FK-132: a box started left of a club\'s List selects the matches it touches; a click on empty space clears', async ({ page }) => {
  const errors = await open(page, '?view=list&team=364');
  const rows = page.getByTestId('team-row');
  await expect(rows.nth(2)).toBeVisible();
  const start = await emptyLeftOf(page, '[data-testid="team-row"]');
  const end = (await rows.nth(2).boundingBox())!;
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x + 40, end.y + end.height / 2, { steps: 12 });
  await expect(page.getByTestId('marquee')).toBeVisible();
  await page.mouse.up();
  await expect(page.getByTestId('selection-count')).toHaveText('3 matches selected');
  // a plain click on the same empty space clears it
  await page.mouse.click(start.x, start.y);
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('FK-132: a box started in the empty page under a club\'s month calendar works too', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=364&span=month');
  // the space below the calendar's grid, inside the page
  const grid = (await page.locator('.fk-cal-grid').first().boundingBox())!;
  const vh = page.viewportSize()!.height;
  const y = Math.min(vh - 4, grid.y + grid.height + 6);
  test.skip(y <= grid.y + grid.height, 'the grid fills the window');
  const cell = (await page.locator('.fk-cal-grid > .fk-cal-cell[data-day="2026-12-30"] [data-game-id], .fk-cal-grid > .fk-cal-cell.fk-cell-game').last().boundingBox())!;
  await page.mouse.move(cell.x + cell.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(cell.x + cell.width / 2 + 5, cell.y + cell.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByTestId('selection-count')).toHaveText(/match(es)? selected/);
  expect(errors).toEqual([]);
});

test('FK-132: a drag started on a button draws no box and selects nothing', async ({ page }) => {
  const errors = await open(page, '?view=list&team=364');
  const btn = (await page.getByTestId('section-tables').boundingBox())!;
  const end = (await page.getByTestId('team-row').nth(2).boundingBox())!;
  await page.mouse.move(btn.x + btn.width / 2, btn.y + btn.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + 40, end.y + end.height / 2, { steps: 12 });
  await expect(page.getByTestId('marquee')).toBeHidden();
  await page.mouse.up();
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);
  // a button inside the page (not the header) too: the side arrow
  const side = page.locator('.fk-capture button').first();
  const s = (await side.boundingBox())!;
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + 40, end.y + end.height / 2, { steps: 12 });
  await expect(page.getByTestId('marquee')).toBeHidden();
  await page.mouse.up();
  expect(errors).toEqual([]);
});
