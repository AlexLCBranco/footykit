// FK-130 (calendarkit CK-62 / CK-63): two clubs' schedules side by side. From Liverpool's List, the "×" of a match
// against another followed club opens the two clubs' Lists: one row per day of the month, the same date on the same
// line for both, that match marked on both sides. Calendar: the two calendars next to each other, the same day in the
// same row. Changing month moves both; nothing scrolls sideways. "Compare with…" in a club's header opens the same
// view; Swap and "Only" work. "Now" 2026-12-01, the recorded snapshot, the owner's 1920 × 911 window.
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

const noSideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('FK-130: a match\'s "×" opens both Lists side by side, then both Calendars; months move both', async ({ page }) => {
  const errors = await open(page, '?view=list&team=364');
  const row = page.getByTestId('team-row').filter({ has: page.locator('[data-testid="match-x"][data-compare]') }).first();
  await expect(row).toBeVisible();
  const id = (await row.getAttribute('data-game-id'))!;
  const x = row.getByTestId('match-x');
  await x.click();

  const view = page.getByTestId('compare-view');
  await expect(view).toHaveAttribute('data-mode', 'list');
  await expect(view).toHaveAttribute('data-month', '2026-12');
  const [left, right] = [await view.getAttribute('data-left'), await view.getAttribute('data-right')];
  expect([left, right]).toContain('364');
  await expect(page).toHaveURL(new RegExp(`vs=\\d+.*match=${id}`));
  await expect(page.getByTestId('compare-side')).toHaveCount(2);
  // one row per day of December, each with both clubs' cells on the same line as the date
  const rows = page.getByTestId('vs-row');
  await expect(rows).toHaveCount(31);
  const lines = await rows.evaluateAll((rs) => rs.map((r) => {
    const top = (sel: string) => [...r.querySelectorAll(sel)].map((e) => Math.round(e.getBoundingClientRect().top));
    return { day: r.getAttribute('data-day'), date: top('[data-testid="vs-date"]'), cells: top('[data-testid="vs-cell"]') };
  }));
  expect(lines[0]!.day).toBe('2026-12-01');
  for (const l of lines) {
    expect(l.cells, l.day!).toHaveLength(2);
    expect(new Set([...l.date, ...l.cells]).size, l.day!).toBe(1);
  }
  // the match the view was opened from: marked on both sides
  await expect(page.locator(`[data-vs="focus"][data-game-id="${id}"]`)).toHaveCount(2);
  // a rest day says "Rest" on the side of the club that rests
  await expect(page.getByTestId('vs-cell').filter({ hasText: /^Rest$/ }).first()).toBeVisible();
  expect(await noSideways(page)).toBe(true);

  // Calendar: two calendars, the same day on the same row, the match marked on both
  await page.getByTestId('team-views').getByRole('tab', { name: 'Calendar' }).click();
  await expect(view).toHaveAttribute('data-mode', 'cal');
  const sides = page.getByTestId('compare-side');
  await expect(sides).toHaveCount(2);
  await expect(page.locator('.fk-cal-grid[data-scale]')).toHaveCount(2);
  const tops = await sides.evaluateAll((ss) => ss.map((s) => Object.fromEntries([...s.querySelectorAll<HTMLElement>('.fk-cal-cell[data-day]')].map((c) => [c.dataset.day, Math.round(c.getBoundingClientRect().top)]))));
  expect(Object.keys(tops[0]!)).toEqual(Object.keys(tops[1]!));
  for (const d of Object.keys(tops[0]!)) expect(tops[0]![d], d).toBe(tops[1]![d]);
  const lefts = await sides.evaluateAll((ss) => ss.map((s) => Math.round(s.getBoundingClientRect().left)));
  expect(lefts[1]!).toBeGreaterThan(lefts[0]! + 400);
  await expect(page.locator(`[data-vs="focus"][data-game-id="${id}"]`)).toHaveCount(2);
  expect(await noSideways(page)).toBe(true);

  // a month on: both calendars move together
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(view).toHaveAttribute('data-month', '2027-01');
  await expect(page.getByTestId('team-period')).toHaveText(['January 2027', 'January 2027']);
  await expect(sides.first().locator('.fk-cal-cell[data-day="2027-01-15"]')).toBeVisible();
  await expect(sides.last().locator('.fk-cal-cell[data-day="2027-01-15"]')).toBeVisible();
  await page.getByTestId('side-prev').click();
  await expect(page.getByTestId('team-period')).toHaveText(['December 2026', 'December 2026']);
  expect(errors).toEqual([]);
});

test('FK-130: "Compare with…" in the club header; Swap sides; Only one club again', async ({ page }) => {
  await open(page, '?view=cal&team=364&span=month');
  await page.getByTestId('compare-with').click();
  const box = page.getByTestId('compare-picker');
  await expect(box).toBeFocused();
  await box.fill('Arsenal');
  await box.press('Enter');
  const view = page.getByTestId('compare-view');
  await expect(view).toHaveAttribute('data-left', '364');
  await expect(view).toHaveAttribute('data-right', '359');
  await expect(view).toHaveAttribute('data-month', '2026-12');
  await expect(page.getByTestId('team-header-name')).toHaveText(['Liverpool', 'Arsenal']);
  // a reload keeps it
  await page.reload();
  await expect(view).toHaveAttribute('data-right', '359');
  await page.getByTestId('compare-swap').click();
  await expect(view).toHaveAttribute('data-left', '359');
  await expect(view).toHaveAttribute('data-right', '364');
  await page.getByTestId('compare-stop').click();
  await expect(view).toHaveCount(0);
  await expect(page.getByTestId('team-header-name')).toHaveText('Arsenal');
});
