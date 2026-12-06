// FK-83: each team's rest and travel before a World Cup knockout match: on the bracket's cards, in the simulator (the
// picked teams) and in the thirds race's "as it stands" round; nothing for an edition without stadium data.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  return errors;
}
const ready = (page: Page, y: number) => expect(page.locator(`[data-testid="wc-page"][data-year="${y}"][data-ready]`)).toBeVisible();

test('2026 bracket: a round-of-16 card shows both teams’ rest and travel, the better-rested team marked; no sideways scroll', async ({ page }) => {
  const errors = await open(page, '?view=wc&year=2026&how=bracket');
  await ready(page, 2026);
  const card = page.locator('[data-testid="wc-bracket"] [data-testid="wc-tie"][data-n="92"]');
  const mex = card.locator('[data-testid="wc-rest"][data-team="MEX"]');
  const eng = card.locator('[data-testid="wc-rest"][data-team="ENG"]');
  await expect(mex).toHaveText("5 days' rest · same stadium+1 day");
  await expect(eng).toHaveText("4 days' rest · 2,171 km");
  await expect(mex.getByTestId('wc-rest-more')).toBeVisible();
  await expect(eng.getByTestId('wc-rest-more')).toHaveCount(0);
  expect(await eng.getAttribute('title')).toContain('England last played on 1 Jul 2026, against DR Congo, at Mercedes-Benz Stadium (Atlanta).');
  expect(await mex.getAttribute('title')).toContain('Mexico had 1 more day of rest than England.');
  // every knockout card: two teams, two lines
  const bracket = page.getByTestId('wc-bracket');
  await expect(bracket.getByTestId('wc-rest')).toHaveCount(64);
  const geo = await bracket.evaluate((b) => ({ sw: b.parentElement!.scrollWidth, cw: b.parentElement!.clientWidth, page: document.documentElement.scrollWidth, vw: innerWidth, font: Math.min(...[...b.querySelectorAll('[data-testid="wc-rest"]')].map((e) => parseFloat(getComputedStyle(e).fontSize))) }));
  expect(geo.sw).toBeLessThanOrEqual(geo.cw);
  expect(geo.page).toBeLessThanOrEqual(geo.vw);
  expect(geo.font).toBeGreaterThanOrEqual(12);
  expect(errors).toEqual([]);
});

test('an edition without stadium data shows no rest or travel', async ({ page }) => {
  await open(page, '?view=wc&year=2022&how=bracket');
  await ready(page, 2022);
  await expect(page.getByTestId('wc-tie').first()).toBeVisible();
  await expect(page.getByTestId('wc-rest')).toHaveCount(0);
});

test('the simulator follows the picked teams: sending the other team through moves the rest line to it', async ({ page }) => {
  await open(page, '?view=wc&year=2026&sim=1');
  await ready(page, 2026);
  const r32 = page.locator('[data-testid="wc-sim-tie"][data-n="74"]');
  const r16 = page.locator('[data-testid="wc-sim-tie"][data-n="89"]');
  await expect(r16.locator('[data-testid="wc-rest"][data-team="PRY"]')).toHaveText("5 days' rest · 408 km+1 day");
  // the team that lost match 74 for real
  const loser = await r32.locator('[data-testid="wc-sim-side"]').evaluateAll((s) => s.map((x) => (x as HTMLElement).dataset.team!).find((t) => t !== 'PRY')!);
  await r32.locator(`[data-testid="wc-sim-side"][data-team="${loser}"]`).click();
  await expect(r16.locator(`[data-testid="wc-rest"][data-team="${loser}"]`)).toHaveText(/^5 days' rest · 408 km/);
  await expect(r16.locator('[data-testid="wc-rest"][data-team="PRY"]')).toHaveCount(0);
  await page.getByTestId('wc-sim-reset').click();
});

test('the thirds race: the round of 32 as it stands shows each team’s rest from its last group match', async ({ page }) => {
  await open(page, '?view=wc&year=2026&how=groups&at=2');
  await ready(page, 2026);
  const st = page.getByTestId('wc-standing');
  await expect(st.getByTestId('wc-standing-tie')).toHaveCount(16);
  await expect(st.getByTestId('wc-rest')).toHaveCount(32);
  await expect(st.getByTestId('wc-rest').first()).toHaveText(/^\d+ days' rest · [\d,]+ km|same stadium/);
});
