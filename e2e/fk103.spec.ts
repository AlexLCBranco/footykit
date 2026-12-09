// FK-103: the "vs" / "@" beside each game square are gone; a mark in the square's top-left corner says home or away,
// in one of two looks picked on the Slate's top line ("D · Letter": H / A, the default; "A · Icon": a house / a
// plane). The same mark on the Champions League table's boxes and every other game square; the hover says it in words.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, path: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${path}`);
  return errors;
}

/** Each mark on the page: home or away, and what its corner draws (the letter, or the picture's mask). */
const marks = (page: Page, sel: string) => page.locator(`${sel} [data-testid="ha-mark"]`).evaluateAll((els) => els.map((e) => {
  const st = getComputedStyle(e, '::before');
  const box = e.getBoundingClientRect(), sq = e.parentElement!.getBoundingClientRect();
  return { ha: e.getAttribute('data-ha'), drawn: `${st.content}|${st.maskImage || st.webkitMaskImage}`, inCorner: Math.abs(box.left - sq.left) < 0.6 && Math.abs(box.top - sq.top) < 0.6, w: box.width };
}));

/** No square (nor the room before it) says "vs" or "@" any more. */
const noWords = async (page: Page, sel: string) => {
  const texts = await page.locator(sel).evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText));
  expect(texts.length).toBeGreaterThan(0);
  for (const t of texts) expect(t).not.toMatch(/\bvs\b|@/);
};

test('Slate: a home and an away square differ in both looks; the switch changes every card; no "vs" / "@" left', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await page.getByLabel('Pick a date').fill('2026-11-08');
  await expect(page.getByTestId('form-game').first()).toBeVisible();
  await noWords(page, '[data-testid="strip-slot"]');

  // the default look is the letter
  await expect(page.getByTestId('ha-look-letter')).toHaveAttribute('aria-pressed', 'true');
  const letters = await marks(page, '[data-testid="slate-card"]');
  expect(new Set(letters.map((m) => m.ha))).toEqual(new Set(['home', 'away']));
  for (const m of letters) {
    expect(m.drawn.split('|')[0]).toBe(m.ha === 'home' ? '"H"' : '"A"');
    expect(m.inCorner).toBe(true);
  }

  await page.getByTestId('ha-look-icon').click();
  await expect(page.getByTestId('ha-look-icon')).toHaveAttribute('aria-pressed', 'true');
  const icons = await marks(page, '[data-testid="slate-card"]');
  const home = icons.find((m) => m.ha === 'home')!, away = icons.find((m) => m.ha === 'away')!;
  expect(home.drawn).toContain('svg');
  expect(away.drawn).toContain('svg');
  expect(home.drawn).not.toBe(away.drawn);
  // every mark changed look together, and the pick is kept for the next visit
  for (const m of icons) expect(m.drawn).toBe(m.ha === 'home' ? home.drawn : away.drawn);
  expect(await page.evaluate(() => localStorage.getItem('fk:homeaway:v1'))).toBe('icon');

  // the hover says it in words
  const tip = await page.getByTestId('form').first().getAttribute('title');
  expect(tip).toMatch(/at home to|away at/);
  expect(tip).not.toMatch(/ @ /);
  await page.locator('[data-testid="slate"]').screenshot({ path: 'test-output/fk103/slate-icon.png' });
  await page.getByTestId('ha-look-letter').click();
  await page.locator('[data-testid="slate"]').screenshot({ path: 'test-output/fk103/slate-letter.png' });
  expect(errors).toEqual([]);
});

test('Champions League boxes carry the same mark, and its hover says home or away in words', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  const errors = await open(page, '?view=ucl');
  await expect(page.getByTestId('ucl-square').first()).toBeVisible();
  await noWords(page, '[data-testid="ucl-square"]');
  const m = await marks(page, '[data-testid="ucl-square"]');
  expect(m).toHaveLength(288);
  expect(m.filter((x) => x.ha === 'home')).toHaveLength(144);
  for (const x of m) expect(x.inCorner).toBe(true);
  const titles = await page.getByTestId('ucl-square').evaluateAll((els) => els.map((e) => e.getAttribute('title')!.split('\n')[0]!));
  for (const t of titles) expect(t).toMatch(/ (at home to|away at) /);
  expect(errors).toEqual([]);
});

test('league table squares: the mark, no "vs" / "@"', async ({ page }) => {
  const errors = await open(page, '?view=table&league=eng.1');
  await expect(page.getByTestId('league-square').first()).toBeVisible();
  await noWords(page, '[data-testid="league-square"]');
  const m = await marks(page, '[data-testid="league-square"]');
  expect(new Set(m.map((x) => x.ha))).toEqual(new Set(['home', 'away']));
  expect(errors).toEqual([]);
});
