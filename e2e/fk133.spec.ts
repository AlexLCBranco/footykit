// FK-133: in a club's calendar, the opponent's line shows a result box and five last-game squares, the same piece as
// the club's own line (owner, 2026-12-17: as the club's line is today, plain green / grey / red squares, one hover for
// the line, a click opens the standings). Fixture snapshot, "now" fixed at 2026-11-21 12:00 Brazil time.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const BARCA = '83';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('team-calendar')).toBeVisible();
  return errors;
}

const box = (l: import('@playwright/test').Locator) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width * 10), Math.round(r.height * 10)]; });

// The month at 1366x768 scrolls by 23 px before FK-133 too (six rows at the 92 px minimum); reported to the owner,
// not part of this item, so no scroll check here.
test('FK-133: a month at 1366x768 has no room for opponent lines (FK-80, as before): they stay in the hover', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const errors = await open(page, `?view=cal&team=${BARCA}&span=month&on=2026-11-21`);
  await expect(page.locator('.fk-cal-grid')).not.toHaveAttribute('data-opp', 'true');
  await expect(page.getByTestId('cal-opp')).toHaveCount(0);
  await expect(page.getByTestId('cal-match').first()).toHaveAttribute('title', /^Opponent: /);
  expect(errors).toEqual([]);
});

for (const size of [{ width: 1920, height: 1080 }]) {
  test(`FK-133: Barcelona's month at ${size.width}x${size.height}: every opponent line has the club line's box and squares`, async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await open(page, `?view=cal&team=${BARCA}&span=month&on=2026-11-21`);
    await expect(page.locator('.fk-cal-grid')).toHaveAttribute('data-opp', 'true');
    const matches = page.getByTestId('cal-match');
    const n = await matches.count();
    expect(n).toBeGreaterThan(2);
    let played = 0;
    for (let i = 0; i < n; i++) {
      const m = matches.nth(i);
      const own = m.locator('.fk-cell-tags');
      const opp = m.getByTestId('cal-opp-form');
      await expect(opp).toBeVisible();
      // no more "L1" chip on the opponent's line
      await expect(m.getByTestId('cal-opp').getByTestId('streak')).toHaveCount(0);
      // up to five squares, the same pixel size as the club's own
      await expect(opp.locator('.fk-form-sq')).toHaveCount(5);
      expect(await box(opp.locator('.fk-form-sq').first())).toEqual(await box(own.locator('.fk-form-sq').first()));
      // a played match: the opponent's result box, the opposite of the club's, the same size
      const ownRes = own.locator('.fk-res');
      if (await ownRes.count()) {
        played++;
        const r = (await ownRes.textContent())!;
        await expect(opp.getByTestId('cal-opp-res')).toHaveText(r === 'W' ? 'L' : r === 'L' ? 'W' : 'D');
        expect(await box(opp.getByTestId('cal-opp-res'))).toEqual(await box(ownRes));
      } else {
        await expect(opp.getByTestId('cal-opp-res')).toHaveCount(0);
      }
      // the squares' hover names the opponent's last games, like the club's line does
      await expect(opp.getByTestId('form')).toHaveAttribute('title', /: last \d|no results from the source/);
    }
    expect(played).toBeGreaterThan(0);
    // no vertical scroll on the month
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('FK-133: the opponent squares open the standings on a click and its run of games on hover', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await open(page, `?view=cal&team=${BARCA}&span=month&on=2026-11-21`);
  const opp = page.locator('.fk-cell-past [data-testid="cal-opp-form"][data-streak]').first();
  await opp.hover();
  await expect(page.getByTestId('streak-popup')).toBeVisible();
  await expect(page.getByTestId('streak-row').first()).toBeVisible();
  await page.keyboard.press('Escape');
  const clickable = page.locator('[data-testid="cal-opp-form"] button[data-testid="form"]').first();
  await clickable.click();
  await expect(page.getByTestId('standings-popup')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const span of ['2', '1']) {
  test(`FK-133: the ${span}-week view shows the opponent squares too`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const errors = await open(page, `?view=cal&team=${BARCA}&span=${span}&on=2026-11-03`);
    const opps = page.getByTestId('cal-opp-form');
    expect(await opps.count()).toBeGreaterThan(0);
    await expect(opps.first().locator('.fk-form-sq')).toHaveCount(5);
    expect(errors).toEqual([]);
  });
}
