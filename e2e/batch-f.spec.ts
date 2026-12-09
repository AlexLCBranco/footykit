// Batch F on the Champions League page: FK-88 the rail follows the hovered team, FK-90 the points 8th and 24th place
// ended on in past seasons. Same setup as batch-e.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded
// snapshot (after matchday 4), nothing from ESPN.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  // match links open Google in a new tab: never the real one in a test
  await page.context().route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>search</title>' }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('ucl-page')).toBeVisible();
  await expect(page.getByTestId('ucl-row')).toHaveCount(36);
  return errors;
}

test.describe('FK-88: the rail follows the hovered team', () => {
  test.use({ viewport: { width: 1920, height: 900 } });

  test('10th place: its play-off pair, the places after, its games left; it stays while the pointer is in the rail; × goes back', async ({ page }) => {
    const errors = await open(page, '?view=ucl');
    const rail = page.getByTestId('ucl-rail');
    const rows = page.getByTestId('ucl-row');
    const abbr = (n: number) => rows.nth(n - 1).getAttribute('data-team');
    const name = (n: number) => rows.nth(n - 1).locator('.fk-team-name').innerText();
    await expect(rail.getByTestId('ucl-rail-pair')).toHaveCount(8);

    // any part of the row, not only the place
    await rows.nth(9).locator('td').nth(3).hover();
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);
    await expect(rail.getByTestId('ucl-rail-section')).toHaveCount(0);
    await expect(rail.getByTestId('ucl-rail-place')).toContainText(/^10th now, with \d+ points?\. .*play-off: two games, the second one at home\.$/);
    const opp = rail.getByTestId('ucl-rail-opp');
    await expect(opp).toContainText(new RegExp(`^23\\D.*or24\\D`));
    await expect(opp).toContainText(await name(23)); await expect(opp).toContainText(await name(24));
    const r16 = rail.getByTestId('ucl-rail-r16');
    await expect(r16).toContainText(new RegExp(`^7\\D.*or8\\D`));
    await expect(r16).toContainText(await name(7)); await expect(r16).toContainText(await name(8));

    // its games left: one line per unplayed square of its row, each opponent with the place its own row has
    const games = rail.getByTestId('ucl-rail-game');
    const left = await rows.nth(9).locator('.fk-usq-next').count();
    expect(left).toBeGreaterThan(0);
    await expect(games).toHaveCount(left);
    const order = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-team')));
    for (let i = 0; i < left; i++) {
      const g = games.nth(i);
      const o = await g.getAttribute('data-opp');
      const place = order.indexOf(o) + 1;
      expect(place).toBeGreaterThan(0);
      await expect(g).toHaveAttribute('data-place', String(place));
      const home = (await rows.nth(9).locator('.fk-usq-next').nth(i).getByTestId('ha-mark').getAttribute('data-ha')) === 'home';
      await expect(g.locator('.fk-rail-ha')).toHaveText(home ? 'home' : 'away');
      await expect(g).toContainText(new RegExp(`${place}(st|nd|rd|th)`));
      await expect(g.locator('.fk-form-sq')).toHaveCount(5);
      // the same opponent, home or away, as the square in the row
      await expect(rows.nth(9).locator('.fk-usq-next').nth(i)).toHaveAttribute('data-opp', o!); // FK-96: the box shows the logo, its code is on the box
    }

    // hovering a row away from its place lights nothing; on the place (#) the related places light up, as before
    await expect(page.locator('tr.fk-ucl-related')).toHaveCount(0);
    await rows.nth(9).getByTestId('ucl-rank').hover();
    await expect(page.locator('tr.fk-ucl-related')).toHaveCount(5);
    await expect(rows.nth(22)).toHaveClass(/fk-ucl-related/);
    await expect(rows.nth(6)).toHaveClass(/fk-ucl-related/);
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);

    // FK-107: a click pins it; the pointer leaves the table for the rail: the team stays, the lights go, and a link in it works
    await rows.nth(9).locator('td').nth(3).click();
    await expect(rail).toHaveAttribute('data-pinned', 'true');
    await games.first().locator('.fk-rail-date').hover();
    await expect(page.locator('tr.fk-ucl-related')).toHaveCount(0);
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);
    await expect(games).toHaveCount(left);
    const [popup] = await Promise.all([page.waitForEvent('popup'), games.first().locator('.fk-rail-date').click()]);
    expect(popup.url()).toMatch(/google\.com\/search/);
    await popup.close();
    await expect(rail).toHaveAttribute('data-team', (await abbr(10))!);

    // × : the 8 pairings again
    await rail.getByTestId('ucl-rail-close').click();
    await expect(rail.getByTestId('ucl-rail-pair')).toHaveCount(8);
    await expect(rail).not.toHaveAttribute('data-team', /./);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('30th place: out as it stands, with the gap to 24th; a top-8 team: the two play-offs it waits for', async ({ page }) => {
    const errors = await open(page, '?view=ucl');
    const rail = page.getByTestId('ucl-rail');
    const rows = page.getByTestId('ucl-row');
    const pts = async (n: number) => Number(await rows.nth(n - 1).getByTestId('pts').innerText());
    await rows.nth(29).hover();
    await expect(rail).toHaveAttribute('data-team', (await rows.nth(29).getAttribute('data-team'))!);
    await expect(rail.getByTestId('ucl-rail-place')).toContainText('Out as it stands: only the first 24 teams go on.');
    const gap = (await pts(24)) - (await pts(30));
    const name24 = await rows.nth(23).locator('.fk-team-name').innerText();
    await expect(rail.getByTestId('ucl-rail-gap')).toHaveAttribute('data-gap', String(gap));
    await expect(rail.getByTestId('ucl-rail-gap')).toContainText(gap > 0 ? `It is ${gap} ${gap === 1 ? 'point' : 'points'} behind 24th place (${name24}` : `It has the same points as 24th place, but is lower in the table (${name24}`);
    await expect(rail.getByTestId('ucl-rail-opp')).toHaveCount(0);

    await rows.nth(4).hover();
    await expect(rail).toHaveAttribute('data-team', (await rows.nth(4).getAttribute('data-team'))!);
    await expect(rail.getByTestId('ucl-rail-place')).toContainText('straight to the round of 16');
    const pairs = rail.getByTestId('ucl-rail-pair');
    await expect(pairs).toHaveCount(2);
    await expect(pairs.nth(0)).toContainText(/^11\D.*v21\D.*or22\D/);
    await expect(pairs.nth(1)).toContainText(/^12\D.*v21\D.*or22\D/);
    expect(errors).toEqual([]);
  });
});

test.describe('FK-88: 1280 wide', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test('no rail: hovering a row shows nothing new, the place still lights its related places', async ({ page }) => {
    const errors = await open(page, '?view=ucl');
    const rows = page.getByTestId('ucl-row');
    await rows.nth(9).locator('td').nth(3).hover();
    await page.waitForTimeout(300);
    await expect(page.getByTestId('ucl-rail')).toHaveCount(0);
    await expect(page.locator('tr.fk-ucl-related')).toHaveCount(0);
    await rows.nth(9).getByTestId('ucl-rank').hover();
    await expect(page.locator('tr.fk-ucl-related')).toHaveCount(5);
    expect(errors).toEqual([]);
  });
});

test.describe('FK-90: past seasons at the bottom of the rail', () => {
  test.use({ viewport: { width: 1920, height: 900 } });
  type Season = { label: string; tables: { rows: { rank: number; pts: number }[] }[] };
  const season = (year: number) => JSON.parse(readFileSync(join(import.meta.dirname, `../public/history/uefa.champions/${year}.json`), 'utf8')) as Season;

  test('one line per edition with a league phase, the points of its table\'s 8th and 24th rows; a click opens that season in History', async ({ page }) => {
    const errors = await open(page, '?view=ucl');
    const rail = page.getByTestId('ucl-rail');
    const lines = rail.getByTestId('ucl-past-line');
    await expect(lines).toHaveCount(2);
    for (const [i, year] of [2025, 2024].entries()) {
      const s = season(year);
      const rows = [...s.tables[0]!.rows].sort((a, b) => a.rank - b.rank);
      await expect(lines.nth(i)).toHaveText(`${s.label} 8th ended on ${rows[7]!.pts} pts · 24th ended on ${rows[23]!.pts} pts`);
    }
    // the block is the last thing in the rail, inside it, and stays when the rail shows one team
    expect(await rail.evaluate((e) => e.lastElementChild?.getAttribute('data-testid'))).toBe('ucl-rail-past');
    await page.getByTestId('ucl-row').nth(9).hover();
    await expect(rail).toHaveAttribute('data-team', /./);
    await expect(lines).toHaveCount(2);
    await expect(rail).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    await lines.nth(1).click();
    await expect(page).toHaveURL(/view=history&comp=uefa\.champions&season=2024/);
    await expect(page.getByTestId('page-history')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('History data missing: no block, the rail is as before', async ({ page }) => {
    await page.route(/\/history\//, (r) => r.fulfill({ status: 404, body: 'not found' }));
    await open(page, '?view=ucl');
    const rail = page.getByTestId('ucl-rail');
    await expect(rail.getByTestId('ucl-rail-pair')).toHaveCount(8);
    await page.waitForTimeout(500);
    await expect(rail.getByTestId('ucl-rail-past')).toHaveCount(0);
  });

  test('one season\'s file missing: only the other season\'s line', async ({ page }) => {
    await page.route(/\/history\/uefa\.champions\/2024\.json/, (r) => r.fulfill({ status: 404, body: 'not found' }));
    await open(page, '?view=ucl');
    const lines = page.getByTestId('ucl-rail').getByTestId('ucl-past-line');
    await expect(lines).toHaveCount(1);
    await expect(lines).toHaveAttribute('data-year', '2025');
  });
});
