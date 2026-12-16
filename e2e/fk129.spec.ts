// FK-129 (calendarkit CK-79 / CK-83): zoom on any stretch of a club's calendar. On Liverpool's December, a box from Mon
// 7 Dec to Sat 12 Dec touches six day cells: "Zoom on these days" shows those six days as big cells in one row, each
// match cell with its competition and the days since the club's last match. ← / → move the stretch a day, the address
// keeps it over a reload, "Back to month" returns to December. From the List, two selected matches 8 to 14 days apart
// zoom on those days and "Back to list" lands on the List. More than 14 days: the button is greyed. "Now" 2026-12-01.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-12-01T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;

/** A real mouse drag from the bottom-left corner of one element to the bottom-right of another. */
async function drag(page: Page, from: string, to: string) {
  const [a, b] = [await box(page, from), await box(page, to)];
  await page.mouse.move(a.x + 4, a.y + a.height - 4);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 5, b.y + b.height - 5, { steps: 12 });
  await page.mouse.up();
}
const cell = (d: string) => `.fk-cal-grid > .fk-cal-cell[data-day="${d}"]`;

test('FK-129: six days of Liverpool\'s December as big cells; arrows move a day; Back returns to the month', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=364&span=month');
  await expect(page.locator('.fk-cal-grid[data-scale]')).toBeVisible();
  const monthCell = await box(page, cell('2026-12-09'));
  await drag(page, cell('2026-12-07'), cell('2026-12-12'));
  const button = page.getByTestId('zoom-days');
  await expect(button).toBeEnabled();
  await expect(button).toHaveAttribute('data-days', '6');
  await button.click();

  const view = page.getByTestId('zoom-view');
  await expect(view).toHaveAttribute('data-from', '2026-12-07');
  await expect(view).toHaveAttribute('data-to', '2026-12-12');
  await expect(page.locator('.fk-zoom-grid[data-scale]')).toHaveAttribute('data-rows', '6');
  const cells = page.getByTestId('zoom-cell');
  await expect(cells).toHaveCount(6);
  await expect(cells.first().getByTestId('zoom-day')).toHaveText('Mon 7 Dec');
  // one row, bigger than a month cell, nothing scrolls
  const tops = await cells.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  const big = (await cells.first().boundingBox())!;
  expect(big.width * big.height).toBeGreaterThan(2 * monthCell.width * monthCell.height);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  // a match cell: its competition (in its colour) and the days since the last match
  const games = cells.filter({ has: page.locator('[data-game-id]') });
  expect(await games.count()).toBeGreaterThan(0);
  const g = games.first();
  await expect(g.getByTestId('zoom-comp')).toHaveText(/\S/);
  await expect(g.getByTestId('zoom-rest-days')).toHaveText(/^\d+ days? since the last match/);
  await expect(g.getByTestId('zoom-opp')).toBeVisible();
  await expect(g.getByTestId('zoom-where')).toHaveText(/^(At home|Away|Neutral ground)/);
  const title = await page.getByTestId('zoom-title').textContent();
  expect(title).toBe(`LIV · 7 to 12 Dec · 6 days · ${await games.count()} match${(await games.count()) === 1 ? '' : 'es'}`);
  // a day without a match says so
  const rest = cells.filter({ has: page.getByTestId('zoom-rest') });
  if (await rest.count()) await expect(rest.first().getByTestId('zoom-rest')).toHaveText(/^(Rest · day \d+ of \d+ without a match|No match)$/);
  // the text grew from the month's
  expect(Number(await page.locator('.fk-zoom-grid').getAttribute('data-scale'))).toBeGreaterThan(1);

  // the address keeps the stretch over a reload
  await expect(page).toHaveURL(/zoom=2026-12-07\.\.2026-12-12/);
  await page.reload();
  await expect(view).toHaveAttribute('data-from', '2026-12-07');
  // ← / → move it a day
  await page.keyboard.press('ArrowRight');
  await expect(view).toHaveAttribute('data-from', '2026-12-08');
  await expect(view).toHaveAttribute('data-to', '2026-12-13');
  await expect(cells).toHaveCount(6);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(view).toHaveAttribute('data-from', '2026-12-06');
  await expect(page).toHaveURL(/zoom=2026-12-06\.\.2026-12-11/);
  // "Back to month": December again
  await page.getByTestId('zoom-back').click();
  await expect(view).toHaveCount(0);
  await expect(page.getByTestId('team-period')).toHaveText('December 2026');
  await expect(page).not.toHaveURL(/zoom=/);
  expect(errors).toEqual([]);
});

test('FK-129: more than 14 days greys the button', async ({ page }) => {
  await open(page, '?view=cal&team=364&span=month');
  await expect(page.locator('.fk-cal-grid[data-scale]')).toBeVisible();
  await drag(page, cell('2026-12-07'), cell('2026-12-22')); // 16 days
  const button = page.getByTestId('zoom-days');
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('14 days at most');
  await expect(button).toHaveAttribute('data-days', '16');
});

test('FK-129: from the List, two matches up to 14 days apart zoom on those days; Back lands on the List', async ({ page }) => {
  await open(page, '?view=list&team=364');
  await expect(page.getByTestId('team-row').first()).toBeVisible();
  // two December matches 9 days apart (first to last), picked with Shift-boxes on their rows
  const rows = await page.getByTestId('team-row').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-game-id')! })));
  expect(rows.length).toBeGreaterThan(1);
  const days = await page.evaluate(async () => {
    const snap = await (await fetch('/football/data/snapshot.json')).json();
    const z = 'America/Sao_Paulo';
    const day = (t: string) => new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.parse(t));
    return (snap.matches as { id: string; t: string; h: string; a: string }[]).filter((m) => m.h === '364' || m.a === '364').map((m) => ({ id: m.id, day: day(m.t) }));
  });
  const shown = days.filter((d) => rows.some((r) => r.id === d.id)).sort((a, b) => (a.day < b.day ? -1 : 1));
  // the two matches furthest apart within 14 days (first to last, both counted)
  let pair: [{ id: string; day: string }, { id: string; day: string }] | undefined;
  let len = 0;
  for (const a of shown) for (const b of shown) {
    const n = (Date.parse(b.day) - Date.parse(a.day)) / 86400000 + 1;
    if (n >= 8 && n <= 14 && n > len) { pair = [a, b]; len = n; }
  }
  expect(pair, 'two matches 8 to 14 days apart').toBeTruthy();
  const row = (id: string) => `[data-testid="team-row"][data-game-id="${id}"]`;
  const ra = await box(page, row(pair![0].id));
  // a box over the first row only (no rows between touched), then Shift + a box over the second
  await page.mouse.move(ra.x + ra.width - 30, ra.y + 3);
  await page.mouse.down();
  await page.mouse.move(ra.x + ra.width - 60, ra.y + ra.height - 3, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('selection-count')).toHaveText('1 match selected');
  await page.locator(row(pair![1].id)).scrollIntoViewIfNeeded();
  const rb = await box(page, row(pair![1].id));
  await page.keyboard.down('Shift');
  await page.mouse.move(rb.x + rb.width - 30, rb.y + 3);
  await page.mouse.down();
  await page.mouse.move(rb.x + rb.width - 60, rb.y + rb.height - 3, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('selection-count')).toHaveText('2 matches selected');
  await expect(page.getByTestId('zoom-days')).toHaveAttribute('data-days', String(len));
  await page.getByTestId('zoom-days').click();
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', pair![0].day);
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-to', pair![1].day);
  await expect(page.getByTestId('zoom-cell')).toHaveCount(len);
  await expect(page.locator('.fk-zoom-grid')).toHaveAttribute('data-rows', `${Math.ceil(len / 2)}+${len - Math.ceil(len / 2)}`);
  await page.getByTestId('zoom-back').click();
  await expect(page.getByTestId('team-list')).toBeVisible();
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
});
