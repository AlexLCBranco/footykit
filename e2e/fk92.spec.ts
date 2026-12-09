// FK-92 on the Champions League page: the "Left" column is gone (the match boxes already show the games still to
// play), and a box's own hover names the opponent's pot and place now, which only the Left column's hover gave.
// Same setup as batch-f.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot (after matchday 4).
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('ucl-page')).toBeVisible();
  await expect(page.getByTestId('ucl-row')).toHaveCount(36);
  return errors;
}

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

test.describe('FK-92: no "Left" column', () => {
  test.use({ viewport: { width: 1920, height: 900 } });

  test('the column is gone and the table still ends where the rail starts', async ({ page }) => {
    const errors = await open(page, '?view=ucl');
    const heads = await page.getByTestId('ucl-split').locator('table').first().locator('thead th').allInnerTexts();
    expect(heads).not.toContain('Left');
    expect(heads).toContain('Matches');
    await expect(page.locator('.fk-ucl-left')).toHaveCount(0);
    // the freed width went to the columns that stay: the rail is still beside the tables, no wide empty strip between
    const rail = page.getByTestId('ucl-rail');
    await expect(rail).toBeVisible();
    const right = await page.getByTestId('ucl-split').locator('table').evaluateAll((ts) => Math.max(...ts.map((t) => t.getBoundingClientRect().right)));
    const railBox = (await rail.boundingBox())!;
    // with the column gone and the boxes at their old 56px the strip was 408px wide
    // FK-107: no strip at all now, the rail starts right after the tables
    expect(railBox.x - right).toBeLessThan(28);
    expect(errors).toEqual([]);
  });

  test('a match box\'s hover names the opponent\'s pot and its place now', async ({ page }) => {
    await open(page, '?view=ucl');
    const rows = page.getByTestId('ucl-row');
    // every team's place now, by its short code
    const place = new Map<string, number>();
    for (let i = 0; i < 36; i++) {
      const row = rows.nth(i);
      place.set((await row.getAttribute('data-team'))!, parseInt(await row.getByTestId('ucl-rank').innerText(), 10));
    }
    // the leader's 8 boxes: 4 played, 4 still to play
    const squares = rows.first().getByTestId('ucl-square');
    for (let i = 0; i < 8; i++) {
      const sq = squares.nth(i);
      const opp = (await sq.getAttribute('data-opp'))!; // FK-96: the box shows the logo, its code is on the box
      const title = (await sq.getAttribute('title'))!;
      expect(title).toMatch(/pot [1-4]\b/);
      expect(title).toContain(`${ord(place.get(opp)!)} in the table now`);
    }
  });
});
