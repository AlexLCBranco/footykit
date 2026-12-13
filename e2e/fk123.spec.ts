// FK-123: every place chip ("3rd", "18th") is a link to the table that place is from, scrolled so the team's row shows,
// the row marked; the address carries the team, so reload and back / forward keep it. "Now" is 2026-11-21 (the fixture).
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const inView = (page: Page, sel: string) => page.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });

test('FK-123: a list row\'s "18th" opens that league\'s table with the team marked; reload and back keep it', async ({ page }) => {
  const errors = await open(page, '');
  const chip = page.getByTestId('day-list').getByTestId('league-pos').filter({ hasText: /^18th$/ }).first();
  await expect(chip).toBeVisible();
  const league = await chip.getAttribute('data-comp');
  const team = await chip.getAttribute('data-pos-team');
  await chip.click();
  await expect(page).toHaveURL(new RegExp(`view=table&league=${league!.replace('.', '\\.')}&team=\\d+`));
  const row = page.locator('[data-testid="league-row"][data-mark]');
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute('data-team', team!);
  await expect(row.locator('.fk-rank')).toHaveText('18');
  expect(await inView(page, '[data-testid="league-row"][data-mark]')).toBe(true);
  await page.reload();
  await expect(page.locator('[data-testid="league-row"][data-mark]')).toHaveAttribute('data-team', team!);
  await page.goBack();
  await expect(page.getByTestId('day-list')).toBeVisible();
  await page.goForward();
  await expect(page.locator('[data-testid="league-row"][data-mark]')).toHaveAttribute('data-team', team!);
  expect(errors).toEqual([]);
});

test('FK-123: a Slate place opens the League view with the row marked, kept by the address on reload', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await page.getByLabel('Pick a date').fill('2026-11-24');
  const card = page.locator('[data-testid="slate-card"][data-match-id="401915295"]'); // Arsenal v Borussia Dortmund
  await card.locator('[data-side="home"]').getByTestId('league-pos').click();
  await expect(page).toHaveURL(/view=league&comp=uefa\.champions.*team=359/);
  const lit = page.getByTestId('league-standings').locator('[data-outline]');
  await expect(lit).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId('league-standings').locator('[data-outline]')).toHaveCount(1);
  await expect(page.getByTestId('league-standings').locator('[data-outline]')).toHaveAttribute('data-team', 'ARS');
  expect(await inView(page, '[data-testid="league-standings"] [data-outline]')).toBe(true);
  expect(errors).toEqual([]);
});

test('FK-123: a Team Calendar opponent\'s place opens its league table with that team marked', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=359');
  const chip = page.getByTestId('cal-opp').getByTestId('league-pos').first();
  await chip.click();
  await expect(page).toHaveURL(/view=table&league=eng\.1&team=\d+/);
  await expect(page.locator('[data-testid="league-row"][data-mark]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
