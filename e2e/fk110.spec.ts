// FK-110: on the Slate, a competition's name (the top line of its own Slate) and the competition mark on each card open
// that competition's own page: a league's table, the Champions League's page, a cup's page. A competition footykit has
// no page for (the Intercontinental Cup in the owner's screenshot) stays plain. FK-136: the Europa League has one now.
// Same setup as batch-a.spec.ts (recorded snapshot, frozen clock, no weather).
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string, now = NOW) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('FK-110: a league Slate\'s name in the top line opens its table', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  await expect(page.getByTestId('slate-header')).toHaveText('SLATE · 21-11 · Premier League');
  const link = page.getByTestId('slate-comp-link');
  await expect(link).toHaveText('Premier League');
  expect(await link.evaluate((e) => getComputedStyle(e).cursor)).toBe('pointer');
  await link.hover();
  expect(await link.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await page.locator('.fk-slate-header').screenshot({ path: 'test-output/fk110/league-header.png' });
  await link.click();
  await expect(page).toHaveURL(/view=table/);
  expect(new URL(page.url()).searchParams.get('league')).toBe('eng.1');
  await expect(page.getByTestId('league-row').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('FK-110: a cup Slate\'s name in the top line opens the cup\'s page', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=conmebol.sudamericana');
  const link = page.getByTestId('slate-comp-link');
  await expect(link).toHaveText('Sudamericana');
  await link.click();
  await expect(page).toHaveURL(/view=cups/);
  expect(new URL(page.url()).searchParams.get('cup')).toBe('conmebol.sudamericana');
  expect(errors).toEqual([]);
});

test('FK-110: on the all-matches Slate a card\'s competition mark opens its page; the hover opens no table', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await expect(page.getByTestId('slate-header')).toHaveText('SLATE · 21-11 · Football'); // no competition: plain
  await expect(page.getByTestId('slate-comp-link')).toHaveCount(0);
  const mark = page.locator('[data-testid="slate-card"] [data-testid="comp-link"]').first();
  expect(await mark.evaluate((e) => getComputedStyle(e).cursor)).toBe('pointer');
  await mark.hover();
  await expect(page.getByTestId('comp-popup')).toBeVisible();
  await expect(page.getByTestId('comp-popup')).toContainText(/Click: the .+ page/);
  await expect(page.getByTestId('comp-popup').locator('table')).toHaveCount(0); // FK-104: no table pops up
  const comp = await mark.evaluate((e) => e.closest('[data-testid="slate-card"]')!.querySelector('img[src*="/logos/c-"]')!.getAttribute('src')!.match(/c-(.+)\.png/)![1]!);
  await mark.click();
  await expect(page).toHaveURL(comp === 'uefa.champions' ? /view=(ucl|cups)/ : /view=table/);
  expect(errors).toEqual([]);
});

test('FK-110: My Slate\'s card marks are links too', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await page.locator('[data-testid="slate-card"]').first().getByTestId('pick-star').click();
  await page.goto('/football/?view=slate&mine=1');
  const mark = page.locator('[data-testid="slate-card"] [data-testid="comp-link"]').first();
  await expect(mark).toBeVisible();
  await mark.click();
  await expect(page).toHaveURL(/view=(table|cups|ucl)/);
  expect(errors).toEqual([]);
});

// FK-136: the Europa League has a page of its own now: its mark on a card opens it (the Champions League's page, its table)
test('FK-136: the Europa League mark on a card opens its page', async ({ page }) => {
  const errors = await open(page, '?view=slate', '2026-11-26T15:00:00Z');
  const uel = page.locator('[data-testid="slate-card"] [data-testid="comp-link"][data-comp="UEL"]').first();
  await expect(uel).toBeVisible();
  await uel.click();
  // the app opens its League view (FK-46), a host outside footykit its page (FK-110): both draw the page's table
  await expect(page).toHaveURL(/(view=(cups|ucl)&cup|view=league&comp)=uefa\.europa(&|$)/);
  await expect(page.getByTestId('ucl-title')).toContainText('Europa League');
  expect(errors).toEqual([]);
});
