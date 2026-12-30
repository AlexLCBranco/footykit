// FK-151 @size: the opponent's place in every last-5 / next-3 square, with the whole table still on the owner's screen.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  return errors;
}
const ORD = /^[A-Z0-9]{2,4} \d+(st|nd|rd|th)$/;

/** Every square: its words, and whether they fit (inside the box, not under the H / A mark). */
const squares = (page: Page, id: string) => page.getByTestId(id).evaluateAll((els) => els.map((e) => {
  const box = e.getBoundingClientRect(), mark = e.querySelector('.fk-ha')!.getBoundingClientRect();
  const opp = e.querySelector('.fk-usq-opp')!;
  const range = document.createRange(); range.selectNodeContents(opp);
  const t = range.getBoundingClientRect();
  return { text: opp.textContent!, w: box.width, h: box.height, fits: t.left >= mark.right && t.right <= box.right && e.scrollWidth <= e.clientWidth };
}));

for (const [league, teams] of [['eng.1', 20], ['esp.1', 20], ['ita.1', 20], ['ger.1', 18], ['fra.1', 18], ['bra.1', 20]] as const) {
  test(`${league} @size: every square has the place, nothing cut, one column of rows of the old height beside the side panel, no sideways scroll`, async ({ page }) => {
    const errors = await open(page, `?view=table&league=${league}`);
    const rows = page.getByTestId('league-row');
    await expect(rows).toHaveCount(teams);
    // the panel with a lit team is the widest it gets
    await rows.first().locator('.fk-rank').click();
    await expect(page.getByTestId('picked-box')).toBeVisible();
    await page.screenshot({ path: `test-output/fk151/${league}.png` });
    const all = await squares(page, 'league-square');
    expect(all.length).toBeGreaterThan(teams * 6);
    for (const s of all) { expect(s.text).toMatch(ORD); expect(s, s.text).toMatchObject({ w: 68, h: 30, fits: true }); }
    await expect(page.getByTestId('league-split')).toHaveAttribute('data-cols', '1');
    // the rows are as tall as before FK-151. 20 of them end about 900 px down (they did before too), so the whole table
    // is on screen in a window 911 px high, not in one of 870
    expect((await rows.nth(1).boundingBox())!.height).toBeLessThan(36);
    const last = (await rows.last().boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual(911);
    await expect(page.getByTestId('beside-table')).toHaveAttribute('data-place', 'beside');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('the place is the one in the table on screen: it follows the rounds; the Relegation page and a past season have it too', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const check = async () => {
    const places = await page.getByTestId('league-row').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.getAttribute('data-team')!, parseInt(e.querySelector('.fk-rank')!.textContent!, 10)])));
    const got = (await squares(page, 'league-square')).map((s) => s.text);
    for (const t of got) { const [code, place] = t.split(' '); expect(parseInt(place!, 10), t).toBe(places[code!]); }
    return got;
  };
  await expect(page.getByTestId('league-row')).toHaveCount(20);
  const now = await check();
  for (let i = 0; i < 4; i++) await page.getByTestId('lt-prev').click();
  expect(await check()).not.toEqual(now);

  await page.goto('/football/?view=relegation&league=eng.1');
  await expect(page.getByTestId('rel-row').first()).toBeVisible();
  for (const s of await squares(page, 'league-square')) { expect(s.text).toMatch(ORD); expect(s.fits, s.text).toBe(true); }
  await page.goto('/football/?view=history&comp=eng.1');
  await expect(page.getByTestId('hist-row').first()).toBeVisible();
  const past = await squares(page, 'hist-square');
  expect(past.length).toBe(100);
  for (const s of past) { expect(s.text).toMatch(ORD); expect(s.fits, s.text).toBe(true); }
  expect(errors).toEqual([]);
});
