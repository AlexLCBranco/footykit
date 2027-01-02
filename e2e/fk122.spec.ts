// FK-122: the football Slate's "⋯" game button has calendarkit's Slate "⋯" entries that make sense for football, in
// calendarkit's order (player props first, then each team as the card's rows go): one test per entry. calendarkit's
// "Official NBA injury report" has no football twin. The kit's side (on by default for the whiteboard): slatekit.spec.ts.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const MATCH = '401879233'; // Man City v Fulham

async function openMenu(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate');
  const card = page.locator(`[data-testid="slate-card"][data-match-id="${MATCH}"]`);
  const btn = card.getByTestId('game-menu');
  // same place as calendarkit's: the first row's empty "@" cell, "⋯"
  await expect(card.locator('.fk-card-row').first().getByTestId('game-menu')).toHaveText('⋯');
  await btn.hover();
  const pop = page.getByTestId('game-links-popup');
  await expect(pop).toBeVisible();
  await expect(pop.locator('a')).toHaveCount(5);
  return { pop, errors };
}

test('FK-122: "⋯" opens and lists the entries in calendarkit\'s order', async ({ page }) => {
  const { pop, errors } = await openMenu(page);
  await expect(pop.locator('a')).toHaveText(['Match odds & player props (FanDuel soccer) ↗', 'Man City: injuries & suspensions ↗', 'Man City: FotMob ↗', 'Fulham: injuries & suspensions ↗', 'Fulham: FotMob ↗']);
  expect(errors).toEqual([]);
});

test('FK-122 entry 1: player props (FanDuel), in a new tab', async ({ page }) => {
  const { pop } = await openMenu(page);
  const a = pop.locator('a').nth(0);
  await expect(a).toHaveAttribute('data-testid', 'props-link');
  await expect(a).toHaveAttribute('href', 'https://sportsbook.fanduel.com/soccer');
  await expect(a).toHaveAttribute('target', '_blank');
});

test("FK-122 entry 2: the home club's injuries, in a new tab", async ({ page }) => {
  const { pop } = await openMenu(page);
  const a = pop.locator('a').nth(1);
  await expect(a).toHaveAttribute('href', 'https://www.transfermarkt.com/-/sperrenundverletzungen/verein/281');
  await expect(a).toHaveAttribute('target', '_blank');
});

test("FK-122 entry 4: the away club's injuries, in a new tab", async ({ page }) => {
  const { pop } = await openMenu(page);
  const a = pop.locator('a').nth(3);
  await expect(a).toHaveAttribute('href', 'https://www.transfermarkt.com/-/sperrenundverletzungen/verein/931');
  await expect(a).toHaveAttribute('target', '_blank');
});
