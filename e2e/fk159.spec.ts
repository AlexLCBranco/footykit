// FK-159: a club's calendar: the "↗" on every match, and a day's number opens that day's Slate.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1900, height: 870 } });
async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('a month: every match has its ↗ on its first line, to the match\'s search; the day\'s number opens that day\'s Slate, ← comes back', async ({ page, context }) => {
  const errors = await open(page, '?view=cal&team=359&span=month&month=2026-11');
  const cells = page.getByTestId('cal-match');
  await expect(cells.first()).toBeVisible();
  const n = await cells.count();
  expect(n).toBeGreaterThan(4);
  await expect(cells.locator('.fk-cell-first > .fk-ext')).toHaveCount(n);
  // on the kick-off's line, inside the cell, and the line no taller than the time
  const off = await cells.evaluateAll((els) => els.filter((e) => {
    const [t, x, c] = [e.querySelector('.fk-cell-time')!, e.querySelector('.fk-ext')!, e].map((k) => k.getBoundingClientRect());
    return x!.left < t!.right || x!.right > c!.right || e.querySelector('.fk-cell-first')!.getBoundingClientRect().height > t!.height + 0.5;
  }).length);
  expect(off).toBe(0);
  await context.route(/google\./, (r) => r.fulfill({ contentType: 'text/html', body: 'match' }));
  const link = cells.first().locator('.fk-ext');
  const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
  expect(tab.url()).toContain('google');
  await tab.close();
  await expect(page).toHaveURL(/view=cal&team=359/);
  await page.screenshot({ path: 'test-output/fk159/month.png' });
  // a day with a match of the club, then one without
  for (const day of ['2026-11-21', '2026-11-25']) {
    await page.locator(`.fk-cal-cell[data-day="${day}"]`).getByTestId('day-number').click();
    await expect(page.getByTestId('slate')).toBeVisible();
    await expect(page.getByTestId('slate-header')).toContainText(`${day.slice(8)}-11`);
    await page.goBack();
    await expect(cells.first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('also in one week, two weeks and a stretch', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=359&span=1&week=2026-11-16');
  for (const [name, tab] of [['week', '1 week'], ['two', '2 weeks']] as const) {
    await page.getByTestId('span').getByRole('tab', { name: tab, exact: true }).click();
    await expect(page.getByTestId('cal-match').first().locator('.fk-ext')).toBeVisible();
    await page.screenshot({ path: `test-output/fk159/${name}.png` });
    await page.locator('.fk-cal-cell[data-day="2026-11-21"]').getByTestId('day-number').click();
    await expect(page.getByTestId('slate-header')).toContainText('21-11');
    await page.goBack();
  }
  await page.goto('/football/?view=cal&team=359&zoom=2026-11-20..2026-11-25');
  await expect(page.getByTestId('zoom-view')).toBeVisible();
  await expect(page.getByTestId('cal-match').first().locator('.fk-ext')).toBeVisible();
  await page.screenshot({ path: 'test-output/fk159/zoom.png' });
  await page.locator('[data-testid="zoom-cell"][data-day="2026-11-22"]').getByTestId('zoom-day').click();
  await expect(page.getByTestId('slate-header')).toContainText('22-11');
  expect(errors).toEqual([]);
});
