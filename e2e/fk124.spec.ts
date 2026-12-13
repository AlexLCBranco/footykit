// FK-124: every small last-games / next-games square is a link to its game, by the app's one rule for a game click
// (FK-91: the Google search "Home vs Away Mon D YYYY -ai", a new tab): on the Slate (a followed club's strip and a
// club that is not followed), on the League table page, and on the kit's cards (the gauntlet's whiteboard).
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const google = (home: string, away: string, day: string) => `https://www.google.com/search?q=${encodeURIComponent(`${home} vs ${away} ${day} -ai`)}`;

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.context().route(/google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>search</title>' }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('FK-124: on the Slate a played square and a square still to play each link to their game, in a new tab', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  const strip = page.locator('[data-testid="slate-card"][data-match-id="401879233"] .fk-card-row').first().getByTestId('strip'); // Man City
  // the fixture's Man City has no game played in the 2 windows before: a played square from the whole Slate
  const played = page.getByTestId('slate').locator('a.fk-fg-sq[data-result]').first();
  const next = strip.locator('a.fk-fg-sq.fk-fg-next').first();
  const now = strip.locator('a.fk-fg-sq[data-now]');
  for (const sq of [played, next, now]) {
    await expect(sq).toHaveAttribute('target', '_blank');
    await expect(sq).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=.+vs.+-ai$/);
  }
  // this match's own square: its own search
  await expect(now).toHaveAttribute('href', google('Manchester City', 'Fulham', 'Nov 21 2026'));
  // each square's link is its own match's (the one the app links everywhere else, e.g. the League table)
  await expect(next).toHaveAttribute('href', google('Manchester City', 'Napoli', 'Nov 24 2026'));
  const hrefs = await strip.locator('a.fk-fg-sq').evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href));
  expect(new Set(hrefs).size).toBe(hrefs.length);
  // a click opens the game, not the club's calendar or the standings; the hover still says what the square is
  const [popup] = await Promise.all([page.waitForEvent('popup'), played.click()]);
  expect(decodeURIComponent(popup.url())).toContain(' vs ');
  await popup.close();
  await expect(page).toHaveURL(/view=slate/);
  await expect(page.getByTestId('standings-popup')).toHaveCount(0);
  expect(await played.evaluate((e) => e.closest('[title]')?.getAttribute('title'))).toMatch(/(won|lost|drew|win|draw|defeat) \d+-\d+/);
  // a club that is not followed: its last 5 played are links too
  const last5 = page.locator('[data-last5="true"] a.fk-fg-sq').first();
  if (await last5.count()) await expect(last5).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=.+-ai$/);
  expect(errors).toEqual([]);
});

test('FK-124: the League table squares, played and to come, link to their game the same way', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  const row = page.locator('[data-testid="league-row"]').first();
  const played = row.locator('[data-testid="league-square"].fk-usq-W, [data-testid="league-square"].fk-usq-D, [data-testid="league-square"].fk-usq-L').first();
  const next = row.locator('[data-testid="league-square"].fk-usq-next').first();
  for (const sq of [played, next]) {
    await expect(sq).toHaveAttribute('target', '_blank');
    await expect(sq).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=.+vs.+-ai$/);
  }
  expect(errors).toEqual([]);
});
