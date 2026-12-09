// FK-107 on the Champions League page: the rail starts right after the table and takes the width left; at rest it draws
// the "if it ended now" bracket; a clicked row pins its team (points bar, games left, path); "Compare" puts a second
// team beside it. Same setup as batch-f.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot
// (after matchday 4), nothing from ESPN.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=ucl');
  await expect(page.getByTestId('ucl-page')).toBeVisible();
  await expect(page.getByTestId('ucl-row')).toHaveCount(36);
  return errors;
}

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const tablesRight = (page: Page) => page.getByTestId('ucl-split').locator('table').evaluateAll((ts) => Math.max(...ts.map((t) => t.getBoundingClientRect().right)));

test.describe('FK-107: a better right side', () => {
  test.use({ viewport: { width: 1920, height: 911 } });

  test('at rest: no empty band, the rail takes the width left, and draws every play-off tie joined to its top-8 pair', async ({ page }) => {
    const errors = await open(page);
    const rail = page.getByTestId('ucl-rail');
    await expect(rail.getByTestId('ucl-rail-bracket')).toBeVisible();
    const box = (await rail.boundingBox())!;
    const body = (await page.locator('.fk-ucl-body').boundingBox())!;
    expect(box.x - (await tablesRight(page))).toBeLessThanOrEqual(24);
    expect(Math.abs(box.x + box.width - (body.x + body.width))).toBeLessThanOrEqual(1);
    expect(box.width).toBeGreaterThan(460); // wider than the old rail
    await expect(rail.getByTestId('ucl-rail-pair')).toHaveCount(8);
    const secs = rail.getByTestId('ucl-rail-section');
    await expect(secs).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      // the line joining the two ties sits between them and the top-8 pair
      const join = (await secs.nth(i).locator('.fk-brk-join').boundingBox())!;
      const ties = (await secs.nth(i).locator('.fk-brk-ties').boundingBox())!;
      const r16 = (await secs.nth(i).getByTestId('ucl-rail-r16').boundingBox())!;
      expect(join.x).toBeGreaterThanOrEqual(ties.x + ties.width - 1);
      expect(r16.x).toBeGreaterThanOrEqual(join.x + join.width - 1);
    }
    expect(await rail.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('a click pins the team: it stays when the pointer leaves; a hover previews another and goes back; the bar and its marks', async ({ page }) => {
    const errors = await open(page);
    const rail = page.getByTestId('ucl-rail');
    const rows = page.getByTestId('ucl-row');
    const abbr = (n: number) => rows.nth(n - 1).getAttribute('data-team');

    await rows.nth(9).locator('td').nth(3).click();
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);
    await expect(rail).toHaveAttribute('data-pinned', 'true');
    await expect(rows.nth(9)).toHaveClass(/fk-ucl-pinned/);
    // the pointer goes far away: the pin stays
    await page.mouse.move(5, 500);
    await page.waitForTimeout(300);
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);

    // the bar: points now, the most it can reach = points now + 3 for each game left
    const pts = Number(await rows.nth(9).getByTestId('pts').innerText());
    const left = await rows.nth(9).locator('.fk-usq-next').count();
    const bar = rail.getByTestId('ucl-rail-bar');
    await expect(bar).toHaveAttribute('data-now', String(pts));
    await expect(bar).toHaveAttribute('data-max', String(pts + 3 * left));
    // the marks: last season's 8th and 24th, from its History file
    const s = JSON.parse(readFileSync(join(import.meta.dirname, '../public/history/uefa.champions/2025.json'), 'utf8')) as { tables: { rows: { rank: number; pts: number }[] }[] };
    const sorted = [...s.tables[0]!.rows].sort((a, b) => a.rank - b.rank);
    await expect(bar.getByTestId('ucl-bar-mark')).toHaveCount(2);
    await expect(bar.getByTestId('ucl-bar-mark').nth(0)).toHaveAttribute('data-pts', String(sorted[7]!.pts));
    await expect(bar.getByTestId('ucl-bar-mark').nth(1)).toHaveAttribute('data-pts', String(sorted[23]!.pts));
    await expect(rail.getByTestId('ucl-rail-game')).toHaveCount(left);
    await expect(rail.getByTestId('ucl-rail-opp')).toBeVisible(); // its path

    // hover previews another team; leaving the table goes back to the pinned one
    await rows.nth(29).locator('td').nth(3).hover();
    await expect(rail).toHaveAttribute('data-team', (await abbr(30))!);
    await expect(rail).not.toHaveAttribute('data-pinned', /./);
    await page.mouse.move(5, 500);
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);
    await expect(rail).toHaveAttribute('data-pinned', 'true');

    // another row clicked: that one is pinned instead
    await rows.nth(4).locator('td').nth(3).click();
    await expect(rail).toHaveAttribute('data-team', (await abbr(5))!);
    await expect(rows.nth(9)).not.toHaveClass(/fk-ucl-pinned/);
    // × unpins: the bracket again
    await rail.getByTestId('ucl-rail-close').click();
    await expect(rail.getByTestId('ucl-rail-bracket')).toBeVisible();
    await expect(page.locator('tr.fk-ucl-pinned')).toHaveCount(0);
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('Compare: a second clicked team goes beside the pinned one; Stop comparing goes back', async ({ page }) => {
    const errors = await open(page);
    const rail = page.getByTestId('ucl-rail');
    const rows = page.getByTestId('ucl-row');
    const abbr = (n: number) => rows.nth(n - 1).getAttribute('data-team');
    await rows.nth(2).locator('td').nth(3).click();
    await rail.getByTestId('ucl-rail-compare-btn').click();
    await expect(rail.getByTestId('ucl-rail-hint')).toContainText('Now click another team');
    // while choosing, a hover does not swap the rail
    await rows.nth(19).locator('td').nth(3).hover();
    await page.waitForTimeout(300);
    await expect(rail).toHaveAttribute('data-team', (await abbr(3))!);
    await rows.nth(19).locator('td').nth(3).click();
    const cols = rail.getByTestId('ucl-rail-compare-team');
    await expect(cols).toHaveCount(2);
    await expect(cols.nth(0)).toHaveAttribute('data-team', (await abbr(3))!);
    await expect(cols.nth(1)).toHaveAttribute('data-team', (await abbr(20))!);
    await expect(rail.getByTestId('ucl-rail-bar')).toHaveCount(2);
    await expect(page.locator('tr.fk-ucl-pinned')).toHaveCount(2);
    // side by side, inside the rail
    const [a, b] = [(await cols.nth(0).boundingBox())!, (await cols.nth(1).boundingBox())!];
    expect(b.x).toBeGreaterThan(a.x + a.width - 1);
    expect(Math.abs(a.y - b.y)).toBeLessThan(2);
    expect(await rail.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    // the pointer leaves: still both
    await page.mouse.move(5, 500);
    await expect(cols).toHaveCount(2);
    await rail.getByTestId('ucl-rail-endcompare').click();
    await expect(cols).toHaveCount(0);
    await expect(rail).toHaveAttribute('data-team', (await abbr(3))!);
    await expect(rail).toHaveAttribute('data-pinned', 'true');
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('a link in a row does its own thing and pins nothing', async ({ page }) => {
    await open(page);
    await page.context().route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>search</title>' }));
    const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByTestId('ucl-row').nth(9).getByTestId('ucl-square').first().click()]);
    await popup.close();
    await expect(page.locator('tr.fk-ucl-pinned')).toHaveCount(0);
  });
});
