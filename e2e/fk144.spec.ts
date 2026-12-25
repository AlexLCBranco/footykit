// FK-144: the "Leagues" tab: a league's schedule round by round (List) and on its Calendar (moved here from Tables).
import { expect, test, type Page } from '@playwright/test';
import { litPart, part, section } from './menu';

async function open(page: Page, search = '', now = '2026-11-21T15:00:00Z') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((t) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = t; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
const list = (page: Page) => page.getByTestId('league-rounds');

test('Leagues › Premier League › List: the round being played, its days, its rows; ▶ the next round, ← back; the box jumps', async ({ page }) => {
  const errors = await open(page);
  await section(page, 'leagues');
  await expect(page).toHaveURL(/view=rounds&league=eng\.1$/);
  await expect(page).toHaveTitle('Premier League schedule — FootyKit');
  await expect(litPart(page)).toHaveAttribute('data-value', 'eng.1');
  await expect(list(page)).toHaveAttribute('data-round', '11');
  await expect(list(page).getByTestId('match-row')).toHaveCount(10);
  // under their days, in order
  const days = await list(page).getByTestId('round-day').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.day!));
  expect(days.length).toBeGreaterThan(1);
  expect(days).toEqual([...days].sort());
  // everything the Day List's row has: both clubs' place, five squares each, the round, the link
  const row = list(page).getByTestId('match-row').first();
  await expect(row.getByTestId('league-pos')).toHaveCount(2);
  await expect(row.locator('.fk-form-sq')).toHaveCount(10);
  await expect(row.getByTestId('comp-round')).toHaveText(/R11/);
  await expect(row.locator('.fk-ext')).toHaveAttribute('href', /google/);
  // a round already played: scores
  const box = page.getByTestId('what-round');
  await box.getByTestId('edition-prev').click();
  await expect(list(page)).toHaveAttribute('data-round', '10');
  await expect(list(page).locator('.fk-score')).toHaveCount(20);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(list(page)).toHaveAttribute('data-round', '11');
  await box.getByTestId('edition-next').click();
  await expect(list(page)).toHaveAttribute('data-round', '12');
  await expect(page).toHaveTitle('Premier League round 12 — FootyKit');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(list(page)).toHaveAttribute('data-round', '11');
  // the box: every round, first to last; a reload keeps the one picked; "Now" goes back
  await box.getByTestId('edition-btn').click();
  await expect(box.getByRole('option')).toHaveCount(38);
  await expect(box.getByRole('option').first()).toHaveText('Round 1');
  await box.locator('[data-value="30"]').click();
  await expect(list(page)).toHaveAttribute('data-round', '30');
  await page.reload();
  await expect(list(page)).toHaveAttribute('data-round', '30');
  await page.getByTestId('round-now').click();
  await expect(list(page)).toHaveAttribute('data-round', '11');
  await expect(page.getByTestId('round-now')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('Calendar is the page that was under Tables; its old address lands on it; Tables has no Calendar any more', async ({ page }) => {
  const errors = await open(page, '?view=league&comp=eng.1&mode=cal');
  await expect(page.getByTestId('section-leagues')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('how').locator('[aria-selected="true"]')).toHaveText('Calendar');
  await expect(page.getByTestId('league-week')).toHaveAttribute('data-week', '2026-11-16');
  await section(page, 'tables');
  await expect(page.getByTestId('how').getByRole('tab')).toHaveText(['Table', 'Relegation', 'Slate', 'Simulator', 'History']);
  // a cup's Calendar stays in Tables
  await part(page, 'uefa.champions');
  await page.getByTestId('how').getByRole('tab', { name: 'Calendar', exact: true }).click();
  await expect(page.getByTestId('section-tables')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('league-view')).toBeVisible();
  expect(errors).toEqual([]);
});

test('one league for Leagues and Tables; a moved game is in its own round and says so', async ({ page }) => {
  const errors = await open(page, '?view=table&league=esp.1');
  await section(page, 'leagues');
  await expect(list(page)).toHaveAttribute('data-league', 'esp.1');
  await part(page, 'ita.1');
  await expect(list(page)).toHaveAttribute('data-league', 'ita.1');
  await section(page, 'tables');
  await expect(page).toHaveTitle(/^Serie A table/);
  // LaLiga's stopped game, now set for December 9: in its own round, under its real day
  await page.goto('/football/?view=rounds&league=esp.1&round=8');
  const moved = list(page).locator('[data-testid="round-day"][data-day="2026-12-09"]');
  await expect(moved.locator('[data-game-id="401882849"]').getByTestId('moved-game')).toContainText('Moved to another day');
  await expect(list(page).getByTestId('match-row')).toHaveCount(10);
  await expect(list(page).getByTestId('round-about')).toHaveCount(0); // its real rounds
  // the 2026 Brasileirão's rounds are worked out from the dates: "~", said in plain words
  await page.goto('/football/?view=rounds&league=bra.1');
  await expect(list(page).getByTestId('round-about')).toContainText('means “about”');
  expect(errors).toEqual([]);
});

test('the header stays on one line at 1900 wide, and a round fits without a sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  const errors = await open(page, '?view=rounds&league=bra.1');
  await expect(list(page)).toBeVisible();
  const m = await page.evaluate(() => ({ head: document.querySelector('[data-testid="top-bar"]')!.getBoundingClientRect().height, inHeader: !!document.querySelector('.fk-head-controls [data-testid="what-round"]'), wide: document.documentElement.scrollWidth > window.innerWidth }));
  expect(m).toEqual({ head: 92, inHeader: true, wide: false });
  await page.screenshot({ path: 'test-output/fk144-list.png' });
  expect(errors).toEqual([]);
});
