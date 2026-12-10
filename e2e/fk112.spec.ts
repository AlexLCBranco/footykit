// FK-112: the Libertadores / Sudamericana simulator, qualifying rounds through the groups, on the 2026 edition (the
// fixture snapshot has every qualifying tie and group match played).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const snap = JSON.parse(readFileSync(join(import.meta.dirname, '../tests/fixtures/snapshot.json'), 'utf8')) as { teams: Record<string, { name: string }> };
const id = (name: string) => Object.entries(snap.teams).find(([, t]) => t.name === name)![0];
const BOTA = id('Botafogo'), BARCA = id('Barcelona SC');

async function open(page: Page, cup: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/?view=cups&cup=${cup}&sim=1`);
  await expect(page.getByTestId('qg-sim')).toBeVisible();
  return errors;
}

const group = (page: Page, name: string) => page.locator(`[data-testid="qg-group"][data-group="${name}"]`);
const scoreOf = async (page: Page, legId: string) => (await page.locator(`[data-testid="qg-leg"][data-id="${legId}"] [data-testid="qg-score"]`).textContent())!;

test('FK-112: the 2026 Libertadores opens with every real result; a group result moves the table at once', async ({ page }) => {
  const errors = await open(page, 'conmebol.libertadores');
  await expect(page.getByTestId('qg-edition')).toContainText('2026 Libertadores');
  await expect(page.getByTestId('qg-count')).toHaveText('126 of 126 games have a result');
  await expect(page.getByTestId('qg-round')).toHaveCount(3);
  await expect(page.getByTestId('qg-group')).toHaveCount(8);
  await expect(page.locator('[data-testid="qg-place"][data-label="Round of 16"] li')).toHaveCount(16);
  await expect(page.locator('[data-testid="qg-place"][data-label="Sudamericana play-offs"] li')).toHaveCount(8);
  await expect(page.getByTestId('qg-tie-example')).toContainText('penalties');
  await expect(page.getByTestId('qg-h2h-example')).toContainText('both finished on');

  // one group match: click until it reads 1-0, and the home team's points change by what that does
  const leg = group(page, 'Group A').getByTestId('qg-leg').first();
  const legId = (await leg.getAttribute('data-id'))!, home = (await leg.getAttribute('data-h'))!;
  const [h, a] = (await scoreOf(page, legId)).split('-').map(Number) as [number, number];
  const pts = group(page, 'Group A').locator(`[data-testid="qg-row"][data-team="${home}"] [data-testid="qg-pts"]`);
  const before = Number(await pts.textContent());
  for (let i = 0; i < 4 && (await scoreOf(page, legId)) !== '1-0'; i++) await leg.click();
  await expect(leg).toContainText('1-0');
  await expect(pts).toHaveText(String(before - (h > a ? 3 : h === a ? 1 : 0) + 3));
  await expect(page.getByTestId('qg-leg-reset')).toHaveCount(1);
  await page.getByTestId('qg-leg-reset').click();
  await expect(pts).toHaveText(String(before));
  expect(errors).toEqual([]);
});

test('FK-112: a changed round 3 tie sends Botafogo into the groups with no results, Barcelona drops to the Sudamericana; clear all, back to real, a saved scenario', async ({ page }) => {
  const errors = await open(page, 'conmebol.libertadores');
  // Botafogo 0-1 Barcelona SC (second leg): click → empty → 1-0 Botafogo, who go through 2-1
  const leg = page.locator(`[data-testid="qg-leg"][data-h="${BOTA}"][data-a="${BARCA}"]`);
  await leg.click();
  await expect(leg).toContainText('–');
  await leg.click();
  await expect(leg).toContainText('1-0');
  const d = group(page, 'Group D');
  await expect(d.locator(`[data-testid="qg-row"][data-team="${BOTA}"] [data-testid="qg-pts"]`)).toHaveText('0');
  await expect(d.locator(`[data-testid="qg-row"][data-team="${BARCA}"]`)).toHaveCount(0);
  await expect(d).toContainText('not finished');
  await expect(page.getByTestId('qg-count')).toHaveText('120 of 126 games have a result');

  // saved under a name, kept across a reload
  await page.getByTestId('wi-scenario-saveas').click();
  await page.getByTestId('wi-scenario-name').fill('Bota through');
  await page.getByTestId('wi-scenario-name').press('Enter');
  await page.reload();
  await expect(group(page, 'Group D').locator(`[data-testid="qg-row"][data-team="${BOTA}"]`)).toHaveCount(1);

  // clear every result: nothing filled, the groups wait on the qualifying ties, no place is settled
  await page.getByTestId('qg-clear').click();
  await expect(page.getByTestId('qg-count')).toHaveText('0 of 126 games have a result');
  await expect(page.locator('.fk-qg-slot').first()).toBeVisible();
  await expect(page.locator('[data-testid="qg-place"] li.fk-muted')).toHaveCount(24);
  // back to the real results
  await page.getByTestId('qg-real').click();
  await expect(page.getByTestId('qg-count')).toHaveText('126 of 126 games have a result');
  await expect(group(page, 'Group D').locator(`[data-testid="qg-row"][data-team="${BARCA}"]`)).toHaveCount(1);
  // reopen the scenario
  await page.getByTestId('wi-scenario').filter({ hasText: 'Bota through' }).click();
  await expect(group(page, 'Group D').locator(`[data-testid="qg-row"][data-team="${BOTA}"]`)).toHaveCount(1);

  // the Sudamericana follows the Libertadores simulator: Barcelona in Botafogo's place in Group E, no results
  await page.goto('/football/?view=cups&cup=conmebol.sudamericana&sim=1');
  await expect(page.getByTestId('qg-count')).toHaveText('106 of 112 games have a result');
  const e = group(page, 'Group E');
  await expect(e.locator(`[data-testid="qg-row"][data-team="${BARCA}"] [data-testid="qg-pts"]`)).toHaveText('0');
  await expect(e.locator(`[data-testid="qg-row"][data-team="${BOTA}"]`)).toHaveCount(0);
  await expect(page.getByTestId('qg-lib-thirds').locator('li')).toHaveCount(8);
  expect(errors).toEqual([]);
});
