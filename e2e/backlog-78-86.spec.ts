// FK-78 … FK-86 (calendarkit ports, stakes, cup border colours). Same setup as features.spec.ts: "now" fixed at
// 2026-11-21 12:00 Brazil time, the recorded snapshot, nothing from ESPN.
import { expect, test, type Page } from '@playwright/test';
import { CARD_H, CARD_W } from './cardSize';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** Hover the k/n chip of the club list's row against the club `opp` (its abbreviation) and pin the popup with a click. */
async function seriesOf(page: Page, opp: string) {
  const chip = page.locator(`[data-testid="team-row"]:has([data-team="${opp}"]) [data-testid="series-chip"]`).first();
  await chip.hover();
  await chip.click();
  const pop = page.getByTestId('series-popup');
  await expect(pop).toBeVisible();
  return pop;
}

test('FK-78: the season series popup steps back a season: last season\'s meetings, Google links, a knockout tie with "View tie"', async ({ page }) => {
  // Corinthians' list, October 2026: the league game at Vasco
  const errors = await open(page, '?view=list&team=874&on=2026-10-24');
  const pop = await seriesOf(page, 'VAS');
  await expect(pop.getByTestId('series-season')).toHaveText('2026');
  await expect(pop.getByTestId('series-square')).toHaveCount(2);
  await expect(pop.getByTestId('series-next-season')).toBeDisabled();
  await pop.getByTestId('series-prev-season').click();
  await expect(pop.getByTestId('series-season')).toHaveText('2025');
  // two league games and the Copa do Brasil final's two legs, each with a score and a Google link in a new tab
  const cards = pop.getByTestId('series-square');
  await expect(cards).toHaveCount(4);
  await expect(pop.getByTestId('series-score')).toHaveCount(4);
  for (const a of await cards.all()) {
    await expect(a).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=/);
    await expect(a).toHaveAttribute('target', '_blank');
  }
  // the final's legs in their own colour, its line in plain words
  await expect(pop.locator('[data-testid="series-square"][data-ko="true"]')).toHaveCount(2);
  await expect(pop.getByTestId('series-tie-line')).toHaveText('Copa do Brasil · Finals · COR went through: 2-1 over the two games');
  // ▶ comes back to this season
  await pop.getByTestId('series-next-season').click();
  await expect(pop.getByTestId('series-season')).toHaveText('2026');
  await expect(cards).toHaveCount(2);
  await expect(pop.getByTestId('series-tie')).toHaveCount(0);
  // "View tie" opens History on that season, the tie outlined
  await pop.getByTestId('series-prev-season').click();
  await pop.getByTestId('series-view-tie').click();
  await expect(page).toHaveURL(/view=history&comp=bra\.copa_do_brazil&season=2025&tie=3454-874/);
  await expect(page.locator('[data-testid="hist-tie"][data-focus="true"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="hist-tie"][data-focus="true"]')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('FK-78: a pair that did not meet in an earlier season says so', async ({ page }) => {
  // Vasco's list, February 2026: Vasco v Chapecoense (Chapecoense was not in the 2025 Série A)
  const errors = await open(page, '?view=list&team=3454&on=2026-02-05');
  const pop = await seriesOf(page, 'CHA');
  await pop.getByTestId('series-prev-season').click();
  await expect(pop.getByTestId('series-status')).toHaveText('They did not meet');
  await expect(pop.getByTestId('series-none')).toContainText('CHA and VAS did not play each other in 2025');
  await expect(pop.getByTestId('series-square')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('FK-79: certain tags on Slate cards and the league table; the League view\'s strip lists only matches with a chip', async ({ page }) => {
  // Sat Nov 21 2026 (the fixture's day), Brasileirão round 35: Chapecoense are already down, Palmeiras and Flamengo top 4
  const errors = await open(page, '?view=slate');
  const card = (abbr: string) => page.locator(`[data-testid="slate-card"]:has([data-team="${abbr}"])`).first();
  const row = (abbr: string) => card(abbr).locator(`.fk-card-row:has([data-team="${abbr}"])`);
  await expect(row('CHA').getByTestId('stake-tag')).toHaveText('Down');
  await expect(row('CHA').getByTestId('stake-tag')).toHaveAttribute('title', /Chapecoense are relegated: even winning every match left/);
  await expect(row('PAL').getByTestId('stake-tag')).toHaveText('Top 4');
  // a card whose result settles something carries the chip, the hover says with which result
  const chip = card('BAH').getByTestId('settle-chip');
  await expect(chip).toBeVisible();
  await expect(chip).toHaveAttribute('title', /If Bahia win: Bahia will finish in the top 11 for sure/);
  // Slate card size unchanged
  const box = (await card('BAH').boundingBox())!;
  expect([Math.round(box.width), Math.round(box.height)]).toEqual([CARD_W, CARD_H]);
  // the league table says the same in full words
  await page.goto('/football/?view=table&league=bra.1');
  await expect(page.locator('[data-testid="league-row"][data-team="CHA"] [data-testid="stake-tag"]')).toHaveText('Relegated');
  // League view, Sun Nov 22: the strip lists exactly the day's matches that carry a chip
  await page.goto('/football/?view=league&comp=bra.1&date=2026-11-22');
  const strip = page.getByTestId('today-strip');
  await expect(strip).toContainText('Today in the Brasileirão');
  const withChip = await page.locator('[data-testid="league-day"] [data-testid="match-row"]:has([data-testid="settle-chip"])').evaluateAll((els) => els.map((e) => e.getAttribute('data-game-id')));
  expect(withChip.length).toBeGreaterThan(0);
  expect(await strip.getByTestId('today-game').evaluateAll((els) => els.map((e) => e.getAttribute('data-game-id')))).toEqual(withChip);
  // nothing at stake (the Premier League in November): no strip
  await page.goto('/football/?view=league&comp=eng.1&date=2026-11-21');
  await expect(page.getByTestId('league-day')).toBeVisible();
  await expect(page.getByTestId('today-strip')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('FK-80: a club\'s month shows the opponent line (place, streak, windows) on played and unplayed matches; no scroll bar', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  // Arsenal, November 2026 (the fixture's "now" is Nov 21: matches before and after it)
  const errors = await open(page, '?view=cal&team=359&span=month&on=2026-11-21');
  await expect(page.locator('.fk-cal-grid')).toHaveAttribute('data-opp', 'true');
  // opponents in a league table (Fleetwood, in the EFL Cup, has no place: its line keeps the crest and windows)
  const withPlace = '[data-testid="cal-opp"]:has([data-testid="league-pos"])';
  const played = page.locator(`.fk-cell-past ${withPlace}`).first();
  const toCome = page.locator(`.fk-cal-cell:not(.fk-cell-past) ${withPlace}`).first();
  const seen: { abbr: string; place: string }[] = [];
  for (const opp of [played, toCome]) {
    await expect(opp).toBeVisible();
    await expect(opp.locator('img').first()).toBeVisible();
    // FK-133: the streak chip became the result box and last-5 squares
    await expect(opp.getByTestId('cal-opp-form').locator('.fk-form-sq')).toHaveCount(5);
    await expect(opp.locator('[data-tag="prev"], [data-tag="next"]').first()).toBeVisible();
    seen.push({ abbr: (await opp.getAttribute('data-team'))!, place: (await opp.getByTestId('league-pos').textContent())! });
  }
  // hovering the opponent's streak opens its popup
  await played.getByTestId('cal-opp-form').hover();
  await expect(page.getByTestId('streak-popup')).toBeVisible();
  // no vertical scroll bar on the month view
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  // the places are the league table's
  await page.goto('/football/?view=table&league=eng.1');
  const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
  for (const { abbr, place } of seen) {
    const rank = Number((await page.locator(`[data-testid="league-row"][data-team="${abbr}"] .fk-rank`).first().textContent())!.replace('=', ''));
    expect(place).toBe(ord(rank));
  }
  expect(errors).toEqual([]);
});

test('FK-85: the club header shows the league place and record; the place opens the table with the row outlined, the record opens the List', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  const errors = await open(page, '?view=cal&team=359&span=month&on=2026-11-21');
  const header = page.getByTestId('team-header');
  const headerHeight = (await header.boundingBox())!.height;
  const place = page.getByTestId('team-header-place');
  const record = page.getByTestId('team-header-record');
  await expect(place).toHaveText(/^\d+(st|nd|rd|th) in the Premier League$/);
  await expect(record).toHaveText(/^\d+-\d+-\d+ won-drew-lost$/);
  // nothing under the header line (FK-75): the header is no taller than the logo disc, and the month still fits
  expect(headerHeight).toBeLessThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  const placeText = (await place.textContent())!;
  const [w, d, l] = (await record.textContent())!.split(' ')[0]!.split('-');
  // the place opens the Premier League table: Arsenal's row outlined, with the same place and record
  await place.click();
  await expect(page).toHaveURL(/view=table&league=eng\.1&team=359/);
  const row = page.locator('[data-testid="league-row"][data-mark]');
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute('data-team', 'ARS');
  await expect(row).toHaveClass(/fk-row-lit/) // FK-147: the same as a clicked row;
  const cells = await row.locator('td').allTextContents();
  expect(placeText.startsWith(cells[0]!.replace('=', ''))).toBe(true);
  // # · move · Team · Pts · P · W · D · L
  expect(cells.slice(5, 8)).toEqual([w, d, l]);
  // the record opens Arsenal's List
  await page.goBack();
  await page.getByTestId('team-header-record').click();
  await expect(page).toHaveURL(/view=list&team=359/);
  await expect(page.getByTestId('team-header-name')).toHaveText('Arsenal');
  expect(errors).toEqual([]);
});
