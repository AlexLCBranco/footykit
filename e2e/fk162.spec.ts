// FK-162: injury news on the Slate cards and on a club's page (the recorded season, with the news of tests/fixtures/fpl.json
// as if read on Nov 21, 2026 at noon).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { injuriesOf, type FplJson } from '../scripts/snapshot/injuries';

const snap = JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as object;
const { news } = injuriesOf({ at: '2026-11-21T09:00:00Z', json: JSON.parse(readFileSync('tests/fixtures/fpl.json', 'utf8')) as FplJson })!;

async function open(page: Page, search: string, now = '2026-11-21T12:00:00Z') {
  await page.addInitScript((t) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = t; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.route('**/football/data/snapshot.json', (r) => r.fulfill({ json: { ...snap, injuries: { 'eng.1': news } } }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
}

test('a Slate card says how many are out; its hover lists them with the reason, the return and the time checked', async ({ page }) => {
  await open(page, '?view=slate');
  const chip = page.locator('[data-testid="injury-chip"][data-team="359"]');
  await expect(chip).toHaveText('ARS 1 out');
  await expect(page.locator('[data-testid="injury-chip"][data-team="388"]')).toHaveText('COV 4 out');
  // nobody injured at Newcastle: no chip; no source for other leagues: none on their cards
  await expect(page.locator('[data-testid="injury-chip"][data-team="361"]')).toHaveCount(0);
  await expect(page.locator('[data-testid="slate-card"]:not([data-comp="eng.1"]) [data-testid="injury-chip"]')).toHaveCount(0);
  // the chip stays inside its card
  const card = page.getByTestId('slate-card').filter({ has: chip });
  const [c, k] = [await chip.boundingBox(), await card.boundingBox()];
  expect(c!.x + c!.width).toBeLessThanOrEqual(k!.x + k!.width);
  expect(c!.y + c!.height).toBeLessThanOrEqual(k!.y + k!.height);
  await chip.hover();
  const pop = page.getByTestId('injuries-popup');
  await expect(pop.getByTestId('injured-player')).toHaveText('Bukayo Saka: thigh injury, should be back Jan 2');
  await expect(pop.getByTestId('injuries-checked')).toContainText('Checked 3 hours ago. From Fantasy Premier League.');
  await page.mouse.move(5, 5);
  await expect(pop).toHaveCount(0);
});

test('a club’s Calendar and List have the list, and the calendar still ends in the window; another league’s club has nothing', async ({ page }) => {
  await open(page, '?view=cal&team=364');
  const box = page.getByTestId('club-injuries');
  await expect(box.getByTestId('injuries-out').getByTestId('injured-player')).toHaveCount(5);
  await expect(box.getByTestId('injuries-maybe')).toContainText('Virgil van Dijk: knee injury, may or may not play (50% chance)');
  await expect(box).toHaveAttribute('data-capture-exclude', 'true');
  const over = () => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(await over()).toBeLessThanOrEqual(0);
  await open(page, '?view=list&team=363');
  await expect(box).toContainText('No injured players.');
  await open(page, '?view=cal&team=83');
  await expect(page.getByTestId('team-header')).toBeVisible();
  await expect(box).toHaveCount(0);
});

test('old news says that it is old', async ({ page }) => {
  await open(page, '?view=list&team=359', '2026-11-24T12:00:00Z');
  await expect(page.getByTestId('injuries-checked')).toContainText('Checked 3 days ago: this news is old.');
});
