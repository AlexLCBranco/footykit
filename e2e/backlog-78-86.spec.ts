// FK-78 … FK-86 (calendarkit ports, stakes, cup border colours). Same setup as features.spec.ts: "now" fixed at
// 2026-11-21 12:00 Brazil time, the recorded snapshot, nothing from ESPN.
import { expect, test, type Page } from '@playwright/test';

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
