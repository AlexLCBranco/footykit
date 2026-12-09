// FK-95: "All matches" (the Slate with every competition) is in the menu on every page, and every league and cup has
// its own Slate with only its matches, whose arrows skip the days without one. Same setup as nav.spec.ts.
import { expect, test, type Page } from '@playwright/test';
import { litPart, part, section } from './menu';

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
const how = (page: Page, name: string) => page.getByTestId('how').getByRole('tab', { name, exact: true }).click();
const comps = (page: Page) => page.getByTestId('slate-card').evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLElement).dataset.comp))]);

const PAGES = ['', '?view=clubs', '?view=cal&team=359&span=month', '?view=table&league=eng.1', '?view=relegation&league=bra.1', '?view=league&comp=eng.1', '?view=whatif&league=eng.1',
  '?view=history&comp=eng.1', '?view=ucl', '?view=whatif', '?view=cups&cup=conmebol.libertadores', '?view=wc&year=2026', '?view=trailing', '?view=slate&comp=eng.1'];

test('FK-95: "All matches" is in the menu on every page and opens the day\'s full Slate', async ({ page }) => {
  const errors = await open(page);
  for (const search of PAGES) {
    await page.goto(`/football/${search}`);
    // FK-106: "All matches" is the Slate section's first part: one click on "Slate" from anywhere
    const tab = page.getByTestId('section-slate');
    await expect(tab, search).toBeVisible();
    await expect(tab, search).toHaveText('Slate');
    await tab.click();
    await expect(page, search).toHaveTitle('All matches · Nov 21 — footykit');
    await expect(page.getByTestId('slate-card'), search).toHaveCount(20);
    await expect(tab, search).toHaveAttribute('aria-current', 'page');
    await expect(litPart(page), search).toHaveText('All matches');
    expect((await comps(page)).length, search).toBeGreaterThan(1); // every competition of the day
  }
  // the old name is nowhere, and Today is the list only (no switch hiding the Slate)
  await expect(page.getByText(/global slate/i)).toHaveCount(0);
  await section(page, 'matches');
  await expect(page.getByTestId('day-list')).toBeVisible();
  await expect(page.getByTestId('how')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("FK-95: a league's Slate and a cup's Slate show only their own matches", async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  await how(page, 'Slate');
  await expect(page).toHaveTitle('Premier League Slate · Nov 21 — footykit');
  await expect(page.getByTestId('slate-card')).toHaveCount(7);
  expect(await comps(page)).toEqual(['eng.1']);
  await expect(page.getByTestId('slate-header')).toHaveText('SLATE · 21-11 · Premier League');
  await expect(page.getByTestId('section-slate')).toHaveAttribute('aria-current', 'page');
  await expect(litPart(page)).toHaveAttribute('data-value', 'eng.1');
  // the cards are the Slate's own: the strip of last / next games, the stadium line, the series chip
  const card = page.getByTestId('slate-card').first();
  await expect(card.getByTestId('card-venue')).toBeVisible();
  await expect(card.getByTestId('form').first()).toBeVisible();
  // another league on the Slate row: still a Slate, its matches only (La Liga: also the clubs that are not followed)
  await part(page, 'esp.1');
  await expect(page.getByTestId('slate-card')).toHaveCount(4);
  expect(await comps(page)).toEqual(['esp.1']);

  // a cup: the Champions League has no match on Nov 21: it says so and offers the nearest days that have one
  await page.goto('/football/?view=ucl');
  await how(page, 'Slate');
  await expect(page.getByTestId('section-slate')).toHaveAttribute('aria-current', 'page');
  await expect(litPart(page)).toHaveAttribute('data-value', 'uefa.champions');
  await expect(page.getByTestId('no-matches')).toContainText('No Champions League matches on Sat, Nov 21.');
  await page.getByTestId('slate-go-next').click();
  await expect(page).toHaveTitle('Champions League Slate · Nov 24 — footykit');
  await expect(page.getByTestId('slate-card')).toHaveCount(9);
  expect(await comps(page)).toEqual(['uefa.champions']);
  // the address round-trips
  await page.reload();
  await expect(page.getByTestId('slate')).toHaveAttribute('data-comp', 'uefa.champions');
  expect(errors).toEqual([]);
});

test("FK-95: the arrows of a competition's Slate jump to the next day with matches, never an empty day", async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  const date = page.getByTestId('date-text');
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    await page.getByLabel('Next').click();
    seen.push((await date.textContent())!);
    await expect(page.getByTestId('no-matches')).toHaveCount(0);
    expect(await page.getByTestId('slate-card').count()).toBeGreaterThan(0);
  }
  // Nov 24, 25, 26 and 30 have no Premier League match: skipped
  expect(seen).toEqual(['Sun, Nov 22', 'Mon, Nov 23', 'Fri, Nov 27', 'Sat, Nov 28', 'Sun, Nov 29', 'Tue, Dec 1']);
  await page.getByLabel('Previous').click(); await page.getByLabel('Previous').click(); await page.getByLabel('Previous').click();
  await expect(date).toHaveText('Fri, Nov 27');
  await page.getByLabel('Previous').click();
  await expect(date).toHaveText('Mon, Nov 23');
  await expect(page.getByLabel('Next')).toHaveAttribute('title', 'The next day with matches: Fri, Nov 27');

  // the Champions League: Nov 25 → Dec 8
  await page.goto('/football/?view=slate&comp=uefa.champions');
  await page.getByLabel('Next').click(); await expect(date).toHaveText('Tue, Nov 24');
  await page.getByLabel('Next').click(); await expect(date).toHaveText('Wed, Nov 25');
  await page.getByLabel('Next').click(); await expect(date).toHaveText('Tue, Dec 8');
  await expect(page.getByTestId('slate-card')).toHaveCount(9);
  // "All matches" keeps stepping day by day
  await section(page, 'slate');
  await expect(page).toHaveTitle('All matches · Dec 8 — footykit');
  await page.getByLabel('Next').click();
  await expect(date).toHaveText('Wed, Dec 9');
  expect(errors).toEqual([]);
});

test('FK-95: a note belongs to the match: typed on one Slate, it is on the other', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  await page.getByTestId('notes-hide').click();
  const card = page.getByTestId('slate-card').first();
  const id = (await card.getAttribute('data-match-id'))!;
  await card.getByTestId('note-text').fill('typed on the league Slate');
  await card.getByTestId('note-text').blur();
  await section(page, 'slate');
  const same = page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`);
  await expect(same.getByTestId('note-text')).toHaveValue('typed on the league Slate');
  // and back the other way
  await same.getByTestId('note-text').fill('changed on All matches');
  await same.getByTestId('note-text').blur();
  await page.goto('/football/?view=slate&comp=eng.1');
  await page.getByTestId('notes-hide').click();
  await expect(page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`).getByTestId('note-text')).toHaveValue('changed on All matches');
  await page.evaluate(() => localStorage.removeItem('fk:notes:v1'));
  expect(errors).toEqual([]);
});
