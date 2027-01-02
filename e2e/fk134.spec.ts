// FK-134: the round next to the competition's name ("Premier League · R17", "Copa do Brasil · Semi-final, game 2"), in
// its own column: every row's round starts at the same x, and so does every name; no row is taller than without it,
// nothing ends in "…", no sideways scroll at 1366 px (the short forms then). The Slate's cards: the short round as a
// chip after the logo, the card's size unchanged. Fixture snapshot, "now" fixed at 2026-11-07 12:00 Brazil time: the
// followed clubs play in five leagues and the Copa do Brasil (Cruzeiro v Corinthians, semi-final, game 2).
import { expect, test, type Page } from '@playwright/test';
import { CARD_H, CARD_W } from './cardSize';

const NOW = '2026-11-07T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  return errors;
}

/** Every row's name x, round x, round text, height; whether any name or round is cut; the page's sideways scroll. */
const measure = (page: Page) => page.evaluate(() => {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-testid="match-row"]')];
  const cut = (e: Element | null) => !!e && (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 0.5;
  return {
    mode: document.querySelector<HTMLElement>('[data-testid="day-list"]')!.dataset.rounds,
    names: rows.map((r) => r.querySelector('[data-testid="comp-name"]')!.getBoundingClientRect().left),
    rounds: rows.map((r) => r.querySelector('[data-testid="comp-round"]')!.getBoundingClientRect().left),
    texts: rows.map((r) => (r.querySelector('[data-testid="comp-round"]') as HTMLElement).innerText.trim()),
    comps: rows.map((r) => r.dataset.comp),
    heights: rows.map((r) => r.getBoundingClientRect().height),
    // the round's text past its box: the box is the list-wide column, so a longer text would be cut or spill over
    cut: rows.some((r) => cut(r.querySelector('[data-testid="comp-name"]')) || [...r.querySelectorAll('.fk-comp-round > span')].some((s) => (s as HTMLElement).offsetWidth > 0 && s.getBoundingClientRect().right > r.querySelector('[data-testid="comp-round"]')!.getBoundingClientRect().right + 0.5)),
    inLink: rows.every((r) => !!r.querySelector('[data-testid="comp-link"] [data-testid="comp-round"]')),
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
});

for (const [w, h, mode] of [[1920, 1080, 'full'], [1366, 768, 'short']] as const) {
  test(`FK-134: the Today list at ${w}x${h}: rounds in one straight column (${mode} texts)`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const errors = await open(page, '');
    await expect(page.getByTestId('match-row').first()).toBeVisible();
    await expect(page.getByTestId('day-list')).toHaveAttribute('data-rounds', mode);
    const m = await measure(page);
    expect(new Set(m.comps.filter((c) => ['PL', 'LL', 'SA', 'BL', 'L1'].includes(c!))).size).toBe(5);
    for (const x of m.names) expect(Math.abs(x - m.names[0]!)).toBeLessThanOrEqual(1);
    for (const x of m.rounds) expect(Math.abs(x - m.rounds[0]!)).toBeLessThanOrEqual(1);
    // every row has its round: leagues "R11" ("~R11" where the rounds are a best guess), the cup its stage and game
    for (const [i, t] of m.texts.entries()) expect(t, m.comps[i]).toMatch(/^~?R\d+$|^Semi-final, game 2$|^SF 2$/);
    expect(m.texts).toContain(mode === 'full' ? 'Semi-final, game 2' : 'SF 2');
    expect(m.cut).toBe(false);
    expect(m.inLink).toBe(true);
    expect(m.sideways).toBe(false);
    // no row taller than without the rounds
    const before = m.heights;
    await page.addStyleTag({ content: '.fk-comp-round { display: none !important } [data-testid="day-list"] { --fk-round-col: 0px !important }' });
    const after = await measure(page);
    expect(before).toEqual(after.heights);
    // the hover says the round in words
    await page.locator('[data-testid="match-row"][data-comp="CDB"] [data-testid="comp-link"] .fk-comp').hover();
    await expect(page.getByTestId('comp-popup-label')).toHaveText('Copa do Brasil · Semi-final, 2nd leg');
    expect(errors).toEqual([]);
  });
}

test('FK-134: a club List: every round in one column, the same x on every row', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await open(page, '?view=list&team=2029'); // Palmeiras: league, Copa do Brasil, Libertadores
  await expect(page.getByTestId('team-row').first()).toBeVisible();
  const xs = await page.locator('[data-testid="team-row"] [data-testid="comp-round"]').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().left)));
  expect(xs.length).toBeGreaterThan(2);
  expect(new Set(xs).size).toBe(1);
  expect(errors).toEqual([]);
});

test('FK-134: the Slate cards: the short round after the logo, inside the link; the card keeps its size', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await open(page, '?view=slate');
  const cards = page.getByTestId('slate-card');
  await expect(cards.first()).toBeVisible();
  const n = await cards.count();
  for (let i = 0; i < n; i++) {
    const c = cards.nth(i);
    const box = (await c.boundingBox())!;
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([CARD_W, CARD_H]);
    await expect(c.locator('[data-testid="comp-link"] [data-testid="comp-round"]')).toHaveText(/^~?R\d+$|^SF 2$/);
  }
  await expect(page.locator('[data-comp="bra.copa_do_brazil"] [data-testid="comp-round"]')).toHaveText('SF 2');
  expect(errors).toEqual([]);
});
