// FK-150: a click on "Home" / "Away" / a half ranks the league table by that record; again = the real table.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('league-row').first()).toBeVisible();
  return errors;
}
const teams = (page: Page) => page.getByTestId('league-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-team')!));
const by = (page: Page, k: string) => page.locator(`[data-testid="lt-rank-by"][data-by="${k}"]`).first();
const zones = (page: Page) => page.locator('[data-testid="league-row"][class*="fk-lz-"]');
/** each row's points in the away columns (the second group's last cell) */
const awayPts = (page: Page) => page.getByTestId('league-row').evaluateAll((els) => els.map((e) => Number([...e.querySelectorAll('.fk-pts')].at(-1)!.textContent)));
const sorted = (x: number[]) => x.every((v, i) => i === 0 || x[i - 1]! >= v);

test('click Away: ranked, renumbered, ▲▼ from the real place, no zone bars; the stepper re-ranks; click again: the real table', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  const errors = await open(page, '?view=table&league=eng.1');
  await page.locator('[data-testid="lt-set"][data-value="homeAway"]').click();
  const real = await teams(page);
  expect(sorted(await awayPts(page))).toBe(false);
  await expect(zones(page)).not.toHaveCount(0);
  const top = await page.getByTestId('league-split').boundingBox();
  const cols = await page.getByTestId('league-split').getAttribute('data-cols');
  await page.screenshot({ path: 'test-output/fk150/real.png' });

  await by(page, 'away').click();
  await expect(page.getByTestId('lt-ranked')).toHaveText('Ranked by away games. Click Away again for the real table.');
  await expect(by(page, 'away')).toHaveAttribute('aria-pressed', 'true');
  await expect(by(page, 'home')).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/by=away/);
  const away = await teams(page);
  expect(away).not.toEqual(real);
  expect([...away].sort()).toEqual([...real].sort());
  expect(sorted(await awayPts(page))).toBe(true);
  await expect(zones(page)).toHaveCount(0);
  // the "#" is the place in this order, the ▲▼ the way back to the real one
  const cells = await page.getByTestId('league-row').evaluateAll((els) => els.map((e) => ({ t: e.getAttribute('data-team')!, n: parseInt(e.querySelector('.fk-rank')!.textContent!, 10), d: Number(e.querySelector('[data-testid="lt-rank-move"]')!.getAttribute('data-delta')) })));
  expect(cells[0]!.n).toBe(1);
  for (const c of cells) expect(Math.abs(c.n + c.d - (real.indexOf(c.t) + 1)), c.t).toBeLessThanOrEqual(1); // 1: a shared place
  // the table did not move or split
  expect((await page.getByTestId('league-split').boundingBox())!.y).toBeCloseTo(top!.y, 0);
  await expect(page.getByTestId('league-row')).toHaveCount(20);
  await expect(page.getByTestId('league-split')).toHaveAttribute('data-cols', cols!);
  await page.screenshot({ path: 'test-output/fk150/away.png' });

  // a lit row stays lit on its team
  await page.getByTestId('league-row').nth(1).locator('.fk-rank').click();
  await expect(page.locator('.fk-row-lit')).toHaveAttribute('data-team', away[1]!);

  // rounds back: ranked again over those rounds
  for (let i = 0; i < 4; i++) await page.getByTestId('lt-prev').click();
  await expect(page.getByTestId('lt-ranked')).toBeVisible();
  expect(sorted(await awayPts(page))).toBe(true);
  expect(await teams(page)).not.toEqual(away);
  for (let i = 0; i < 4; i++) await page.getByTestId('lt-next').click();
  expect(await teams(page)).toEqual(away);

  // a reload, and away and back, keep it
  await page.reload();
  await expect(page.getByTestId('lt-ranked')).toBeVisible();
  expect(await teams(page)).toEqual(away);
  await page.getByTestId('lt-race').click();
  await expect(page.getByTestId('rel-page')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('lt-ranked')).toBeVisible();
  expect(await teams(page)).toEqual(away);

  await by(page, 'away').click();
  await expect(page.getByTestId('lt-ranked')).toHaveCount(0);
  await expect(page.getByTestId('league-page')).toHaveAttribute('data-set', 'homeAway');
  expect(await teams(page)).toEqual(real);
  await expect(page).not.toHaveURL(/by=/);
  expect(errors).toEqual([]);
});

test('the halves rank too, from the address as well; the Main columns are the real table', async ({ page }) => {
  const errors = await open(page, '?view=table&league=bra.1&by=bottom');
  await expect(page.getByTestId('league-page')).toHaveAttribute('data-set', 'halves');
  await expect(page.getByTestId('lt-ranked')).toHaveText('Ranked by games against the bottom half. Click vs bottom half again for the real table.');
  await by(page, 'top').click();
  await expect(page.getByTestId('lt-ranked')).toContainText('against the top half');
  const ranked = await teams(page);
  await page.locator('[data-testid="lt-set"][data-value="main"]').click();
  await expect(page.getByTestId('lt-ranked')).toHaveCount(0);
  await expect(page.getByTestId('league-page')).toHaveAttribute('data-set', 'main');
  expect(await teams(page)).not.toEqual(ranked);
  await expect(page).not.toHaveURL(/by=/);
  expect(errors).toEqual([]);
});
