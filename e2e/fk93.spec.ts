// FK-93 on the Slate: a played square on the last / next games strip shows its result without pointing at anything:
// a solid green / grey / red tab along its bottom with the score in dark numbers (the look the owner picked on
// 2026-12-08; the three looks tried first and their switch are gone). Squares still to play stay as they were; the
// border still says the competition; the card is no bigger. "Now" fixed at 2026-11-21 12:00 Brazil time.
import { expect, test, type Page } from '@playwright/test';
import { CARD_SIZE } from './cardSize';

const NOW = '2026-11-21T15:00:00Z';
const PLAYED = '[data-testid="form-game"][data-result]:not([data-now])';
const TO_COME = '[data-testid="form-game"]:not([data-result]):not([data-now])';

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

/** Every square of a kind on the page: what it shows and how it is painted. */
const squares = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => {
  const tab = e.querySelector<HTMLElement>('[data-testid="form-score"]');
  const box = e.getBoundingClientRect();
  const t = tab?.getBoundingClientRect();
  return {
    result: e.getAttribute('data-result'),
    score: tab?.textContent ?? null, words: tab?.getAttribute('aria-label') ?? null,
    tabFill: tab ? getComputedStyle(tab).backgroundColor : null, tabInk: tab ? getComputedStyle(tab).color : null,
    // the tab runs the square's full width along its bottom edge, under the badge
    tabAtBottom: !!t && Math.abs(t.bottom - box.bottom) < 0.6 && Math.abs(t.left - box.left) < 0.6 && Math.abs(t.right - box.right) < 0.6,
    badgeAboveTab: !!t && (e.querySelector('img, .fk-fg-name, .fk-crest-text')?.getBoundingClientRect().bottom ?? 0) <= t.top + 0.6,
    fill: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).boxShadow, borderOnTop: getComputedStyle(e, '::after').boxShadow, h: box.height, w: box.width,
  };
}));
const WIN = 'rgb(55, 196, 122)', DRAW = 'rgb(154, 163, 178)', LOSS = 'rgb(229, 83, 75)', INK = 'rgb(6, 18, 31)';

test.describe('FK-93: a played square always shows its result', () => {
  test('a played square: the score on a green / grey / red tab along its bottom; nothing on a match to come', async ({ page }) => {
    const errors = await open(page);
    const played = await squares(page, PLAYED);
    expect(played.length).toBeGreaterThan(20);
    const tabOf = new Map<string, Set<string>>();
    for (const s of played) {
      expect(s.score).toMatch(/^\d+-\d+$/);
      expect(s.tabAtBottom).toBe(true);
      expect(s.badgeAboveTab).toBe(true);
      expect(s.tabInk).toBe(INK);
      // colour is not the only sign: the words are on the tab for a screen reader, and in the hover
      expect(s.words).toMatch(new RegExp(`^${{ W: 'won', D: 'drew', L: 'lost' }[s.result as 'W']} ${s.score}`));
      tabOf.set(s.result!, (tabOf.get(s.result!) ?? new Set()).add(s.tabFill!));
    }
    expect([...tabOf.get('W')!]).toEqual([WIN]);
    expect([...tabOf.get('D')!]).toEqual([DRAW]);
    expect([...tabOf.get('L')!]).toEqual([LOSS]);
    // the square itself is the same plain grey whatever the result: the badge is not on a colour
    expect(new Set(played.map((s) => s.fill)).size).toBe(1);
    const next = await squares(page, TO_COME);
    expect(next.length).toBeGreaterThan(0);
    for (const s of next) { expect(s.score).toBeNull(); expect(s.fill).toBe('rgba(0, 0, 0, 0)'); }
    // the hover says it in words
    await expect(page.locator('[data-testid="strip-slot"][data-side="before"][data-count]').first()).toHaveAttribute('title', /: (won|drew|lost) \d+-\d+(, then (won|lost) \d+-\d+ on penalties)? (at home to|away at) /);
    expect(errors).toEqual([]);
  });

  test('the border still says the competition and wraps the tab; the card and the strip keep their size; no switch', async ({ page }) => {
    const errors = await open(page);
    const played = await squares(page, PLAYED);
    // league grey and at least one cup colour, and the same border is drawn over the tab (which would cover it)
    expect(new Set(played.map((s) => s.border)).size).toBeGreaterThan(1);
    for (const s of played) { expect(s.border).not.toBe('none'); expect(s.borderOnTop).toBe(s.border); }
    const sizes = await page.getByTestId('slate-card').evaluateAll((els) => [...new Set(els.map((e) => { const r = e.getBoundingClientRect(); return `${r.width}x${r.height}`; }))]);
    expect(sizes).toEqual([CARD_SIZE]);
    expect(await page.getByTestId('form').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().width)))).toBeLessThanOrEqual(160);
    // no square is taller than the team's row
    for (const s of await squares(page, '[data-testid="form-game"]')) expect(s.h).toBeLessThanOrEqual(28);
    // one look: the "Results" switch of the first version is gone
    await expect(page.getByTestId('strip-look')).toHaveCount(0);
    await expect(page.getByTestId('form-bar')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
