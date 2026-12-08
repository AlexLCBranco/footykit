// FK-93 on the Slate: a played square on the last / next games strip shows its result without pointing at anything,
// in one of three looks picked on the Slate's header line (Score · Bar · Colour); squares still to play stay as they
// were; the card is no bigger. Same setup as batch-c.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  // a day with results behind it and fixtures ahead of it in the recorded snapshot
  await page.goto('/football/?view=slate');
  await page.getByLabel('Pick a date').fill('2026-11-08');
  await expect(page.locator(PLAYED).first()).toBeVisible();
  return errors;
}

const PLAYED = '[data-testid="form-game"][data-result]:not([data-now])';
const TO_COME = '[data-testid="form-game"]:not([data-result]):not([data-now])';

/** Every square of a kind on the page: what it shows and how it is painted. */
const squares = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => {
  const score = e.querySelector<HTMLElement>('[data-testid="form-score"]');
  const bar = e.querySelector<HTMLElement>('[data-testid="form-bar"]');
  const box = e.getBoundingClientRect();
  const inside = (x: Element | null) => { if (!x) return true; const b = x.getBoundingClientRect(); return b.top >= box.top - 0.5 && b.bottom <= box.bottom + 0.5 && b.height > 0; };
  return {
    result: e.getAttribute('data-result'), half: e.classList.contains('fk-fg-half'),
    score: score?.textContent ?? null, scoreColor: score ? getComputedStyle(score).color : null, scoreInside: inside(score),
    bar: bar ? getComputedStyle(bar).backgroundColor : null, barInside: inside(bar), words: (score ?? bar)?.getAttribute('aria-label') ?? null,
    fill: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).boxShadow, h: box.height, w: box.width,
  };
}));
const cardSizes = (page: Page) => page.getByTestId('slate-card').evaluateAll((els) => [...new Set(els.map((e) => { const r = e.getBoundingClientRect(); return `${r.width}x${r.height}`; }))]);
const colours = (list: { result: string | null }[], pick: (s: never) => string | null) => {
  const by = new Map<string, Set<string>>();
  for (const s of list) by.set(s.result!, (by.get(s.result!) ?? new Set()).add(pick(s as never)!));
  return by;
};
const WIN = 'rgb(55, 196, 122)', DRAW = 'rgb(154, 163, 178)', LOSS = 'rgb(229, 83, 75)';

test.describe('FK-93: a played square always shows its result', () => {
  test('look 1, Score (the one a first visit sees): the score under the badge, green / grey / red; nothing on a match to come', async ({ page }) => {
    const errors = await open(page);
    await expect(page.getByTestId('strip-look-score')).toHaveAttribute('aria-pressed', 'true');
    const played = await squares(page, PLAYED);
    expect(played.length).toBeGreaterThan(20);
    for (const s of played) {
      expect(s.score).toMatch(/^\d+-\d+$/);
      expect(s.scoreInside).toBe(true);
      expect(s.bar).toBeNull();
      // colour is not the only sign: the words are on the square for a screen reader, and in the hover
      expect(s.words).toMatch(new RegExp(`^${{ W: 'won', D: 'drew', L: 'lost' }[s.result as 'W']} ${s.score}`));
    }
    const by = colours(played, (s: { scoreColor: string }) => s.scoreColor);
    expect([...by.get('W')!]).toEqual([WIN]);
    expect([...by.get('D')!]).toEqual([DRAW]);
    expect([...by.get('L')!]).toEqual([LOSS]);
    // the fill is the same plain one whatever the result
    expect(new Set(played.map((s) => s.fill)).size).toBe(1);
    const next = await squares(page, TO_COME);
    expect(next.length).toBeGreaterThan(0);
    for (const s of next) { expect(s.score).toBeNull(); expect(s.bar).toBeNull(); expect(s.fill).toBe('rgba(0, 0, 0, 0)'); }
    // the hover says it in words
    await expect(page.locator('[data-testid="strip-slot"][data-side="before"][data-count]').first()).toHaveAttribute('title', /: (won|drew|lost) \d+-\d+(, then (won|lost) \d+-\d+ on penalties)? (vs|@) /);
    expect(errors).toEqual([]);
  });

  test('look 2, Bar: a green / grey / red bar inside the square, no score on show (it is in the hover)', async ({ page }) => {
    const errors = await open(page);
    await page.getByTestId('strip-look-bar').click();
    await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', 'bar');
    const played = await squares(page, PLAYED);
    for (const s of played) { expect(s.score).toBeNull(); expect(s.barInside).toBe(true); expect(s.words).toMatch(/^(won|drew|lost) \d+-\d+/); expect(s.h).toBe(21); }
    const by = colours(played, (s: { bar: string }) => s.bar);
    expect([...by.get('W')!]).toEqual([WIN]);
    expect([...by.get('D')!]).toEqual([DRAW]);
    expect([...by.get('L')!]).toEqual([LOSS]);
    for (const s of await squares(page, TO_COME)) { expect(s.bar).toBeNull(); expect(s.score).toBeNull(); }
    expect(errors).toEqual([]);
  });

  test('look 3, Colour: the fill tinted green / grey / red and the score under the badge', async ({ page }) => {
    const errors = await open(page);
    await page.getByTestId('strip-look-tint').click();
    await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', 'tint');
    const played = await squares(page, PLAYED);
    for (const s of played) { expect(s.score).toMatch(/^\d+-\d+$/); expect(s.scoreInside).toBe(true); }
    const by = colours(played, (s: { fill: string }) => s.fill);
    for (const r of ['W', 'D', 'L']) expect(by.get(r)!.size).toBe(1);
    expect(new Set(['W', 'D', 'L'].map((r) => [...by.get(r)!][0])).size).toBe(3);
    for (const s of await squares(page, TO_COME)) { expect(s.score).toBeNull(); expect(s.fill).toBe('rgba(0, 0, 0, 0)'); }
    expect(errors).toEqual([]);
  });

  test('every look: the card and the strip keep their size, the border still says the competition, the pick survives a reload', async ({ page }) => {
    const errors = await open(page);
    const strip = () => page.getByTestId('form').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().width)));
    const borders = async () => (await squares(page, PLAYED)).map((s) => s.border);
    const first = await borders();
    expect(new Set(first).size).toBeGreaterThan(1); // league grey and at least one cup colour
    for (const look of ['score', 'bar', 'tint'] as const) {
      await page.getByTestId(`strip-look-${look}`).click();
      await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', look);
      expect(await cardSizes(page)).toEqual(['561x96']);
      expect(await strip()).toBeLessThanOrEqual(160);
      expect(await borders()).toEqual(first);
      // no square is taller than the team's row
      for (const s of await squares(page, '[data-testid="form-game"]')) expect(s.h).toBeLessThanOrEqual(28);
    }
    // nothing is saved until a look is picked; then it is remembered
    expect(await page.evaluate(() => localStorage.getItem('fk:strip-result:v1'))).toBe('tint');
    await page.reload();
    await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', 'tint');
    await expect(page.getByTestId('strip-look-tint')).toHaveAttribute('aria-pressed', 'true');
    // the switch says what each look does in plain words, and is left out of a copy
    await expect(page.getByTestId('strip-look-bar')).toHaveAttribute('title', /Green is a win, grey is a draw, red is a defeat/);
    await expect(page.getByTestId('strip-look')).toHaveAttribute('data-capture-exclude', 'true');
    await page.evaluate(() => localStorage.removeItem('fk:strip-result:v1'));
    expect(errors).toEqual([]);
  });
});
