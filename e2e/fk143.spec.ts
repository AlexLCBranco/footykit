// FK-143: the new season of a calendar-year competition. The page gets the snapshot of 2026-12-24 (Brazil's and
// CONMEBOL's part of it, tests/fixtures/snapshot-2027.json) in place of the November one: 2027 on every page, 2026 in History.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SNAP = readFileSync(join(import.meta.dirname, '../tests/fixtures/snapshot-2027.json'), 'utf8');

async function open(page: Page, query: string, now = '2026-12-24T15:00:00Z') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((t) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = t; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.route('**/data/snapshot.json*', (r) => r.fulfill({ contentType: 'application/json', body: SNAP }));
  await page.goto(`/football/?${query}`);
  return errors;
}

test('FK-143: the Brasileirão table is 2027, 20 clubs at zero, no place yet; its rules are 2027\'s', async ({ page }) => {
  const errors = await open(page, 'view=table&league=bra.1');
  await expect(page.getByTestId('lt-season')).toHaveText('2027');
  await expect(page.getByTestId('league-row')).toHaveCount(20);
  await expect(page.getByTestId('lt-round')).toHaveText('No games played yet. Round 1 is on Jan 27');
  expect([...new Set(await page.locator('[data-testid="league-row"] [data-testid="pts"]').allTextContents())]).toEqual(['0']);
  expect([...new Set(await page.locator('[data-testid="league-row"] .fk-rank').allTextContents())]).toEqual(['–']);
  for (const t of ['FOR', 'JUV', 'NOV', 'VIL']) await expect(page.locator(`[data-testid="league-row"][data-team="${t}"]`)).toHaveCount(1);
  await expect(page.locator('[data-testid="league-row"][data-team="BOT"]')).toHaveCount(0);
  await page.goto('/football/?view=relegation&league=bra.1');
  await expect(page.getByTestId('rel-empty')).toBeVisible();
  expect(errors).toEqual([]);
});

test('FK-143: round 1\'s games are on the Brasileirão\'s day; the club calendar marks the Women\'s World Cup stop', async ({ page }) => {
  const errors = await open(page, 'view=league&comp=bra.1', '2027-01-27T15:00:00Z');
  await expect(page.getByTestId('league-day').getByTestId('match-row')).toHaveCount(10);
  await expect(page.getByTestId('league-team')).toHaveCount(20);
  await page.goto('/football/?date=2027-07-01');
  await expect(page.getByText("Women's World Cup in Brazil: the Brasileirão stops until 28 July").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('FK-143: the cups are 2027 and say what is not known; nothing of 2026 passes for it', async ({ page }) => {
  const errors = await open(page, 'view=cups&cup=conmebol.libertadores');
  await expect(page.getByTestId('cup-final')).toHaveText('Final Nov 27 2027, place not known yet');
  await expect(page.getByTestId('cup-no-groups')).toHaveText('The groups are not drawn yet. The draw is on Mar 17 2027.');
  await expect(page.getByTestId('cup-open-tie')).toHaveCount(3);
  await expect(page.getByTestId('cup-rules-unknown')).toBeVisible();
  await expect(page.getByTestId('cups-page')).not.toContainText('Montevideo,');
  await page.goto('/football/?view=cups&cup=conmebol.libertadores&sim=1');
  await expect(page.getByTestId('qg-edition')).toContainText('This is the 2027 Libertadores. No game has been played yet.');
  await expect(page.getByTestId('qg-no-groups')).toBeVisible();
  await page.goto('/football/?view=cups&cup=conmebol.sudamericana');
  await expect(page.getByTestId('cup-final')).toContainText('Nov 20 2027, Estadio Ramón Tahuichi Aguilera');
  await expect(page.getByTestId('cup-tie')).toHaveCount(16);
  await page.goto('/football/?view=cups&cup=bra.copa_do_brazil');
  await expect(page.getByTestId('cup-final')).toHaveText('Final Dec 5 2027, place not known yet');
  expect(errors).toEqual([]);
});

test('FK-143: 2026 is in History, with the final table', async ({ page }) => {
  const errors = await open(page, 'view=history&comp=bra.1&season=2026');
  await expect(page.getByTestId('hist-row')).toHaveCount(20);
  await expect(page.getByTestId('hist-row').first()).toHaveAttribute('data-team', '819');
  await expect(page.getByTestId('hist-row').first()).toContainText('82');
  expect(errors).toEqual([]);
});
