// FK-93 on the Slate: a played square on the last / next games strip shows its result without pointing at anything.
// The owner is comparing two looks live, picked on the Slate's header line ("Results: C · Pill | E · Score"):
//   pill:  the square as it always was, a solid green / grey / red pill under it with the score in dark numbers
//   score: a taller square, the score under the badge in green / grey / red numbers
// Squares still to play show nothing; the border still says the competition; the card is no bigger.
// "Now" fixed at 2026-11-21 12:00 Brazil time.
import { expect, test, type Page } from '@playwright/test';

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
  const sc = e.querySelector<HTMLElement>('[data-testid="form-score"]');
  const box = e.getBoundingClientRect();
  const s = sc?.getBoundingClientRect();
  const badge = e.querySelector('img, .fk-fg-name')?.getBoundingClientRect();
  const row = e.closest('.fk-card-row')!.getBoundingClientRect();
  return {
    result: e.getAttribute('data-result'), half: e.classList.contains('fk-fg-half'),
    score: sc?.textContent ?? null, words: sc?.getAttribute('aria-label') ?? null,
    scoreFill: sc ? getComputedStyle(sc).backgroundColor : null, scoreInk: sc ? getComputedStyle(sc).color : null,
    // where the score is: under the square (the pill) or inside it, under the badge
    scoreUnderSquare: !!s && s.top >= box.bottom - 0.6, scoreInSquare: !!s && s.top >= box.top - 0.6 && s.bottom <= box.bottom + 0.6,
    scoreUnderBadge: !!s && !!badge && badge.bottom <= s.top + 0.6,
    scoreAsWide: !!s && Math.abs(s.width - box.width) < 0.6,
    // nothing leaves the team's row (28 px)
    inRow: box.top >= row.top - 0.6 && (s?.bottom ?? box.bottom) <= row.bottom + 0.6,
    fill: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).boxShadow, h: box.height, w: box.width,
  };
}));
const cardSizes = (page: Page) => page.getByTestId('slate-card').evaluateAll((els) => [...new Set(els.map((e) => { const r = e.getBoundingClientRect(); return `${r.width}x${r.height}`; }))]);
const by = <T,>(list: T[], key: (s: T) => string, val: (s: T) => string) => {
  const m = new Map<string, Set<string>>();
  for (const s of list) m.set(key(s), (m.get(key(s)) ?? new Set()).add(val(s)));
  return m;
};
const WIN = 'rgb(55, 196, 122)', DRAW = 'rgb(154, 163, 178)', LOSS = 'rgb(229, 83, 75)', INK = 'rgb(6, 18, 31)';
const WORD = { W: 'won', D: 'drew', L: 'lost' } as const;

test.describe('FK-93: a played square always shows its result', () => {
  test('look C, Pill (what a first visit sees): a green / grey / red pill under the square, the score on it in dark numbers', async ({ page }) => {
    const errors = await open(page);
    await expect(page.getByTestId('strip-look-pill')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', 'pill');
    const played = await squares(page, PLAYED);
    expect(played.length).toBeGreaterThan(20);
    for (const s of played) {
      expect(s.score).toMatch(/^\d+-\d+$/);
      expect(s.scoreUnderSquare).toBe(true);
      expect(s.scoreAsWide).toBe(true);
      expect(s.scoreInk).toBe(INK);
      expect(s.inRow).toBe(true);
      expect(s.h).toBe(17);
      // colour is not the only sign: the words are on the pill for a screen reader, and in the hover
      expect(s.words).toMatch(new RegExp(`^${WORD[s.result as 'W']} ${s.score}`));
    }
    const pill = by(played, (s) => s.result!, (s) => s.scoreFill!);
    expect([...pill.get('W')!]).toEqual([WIN]);
    expect([...pill.get('D')!]).toEqual([DRAW]);
    expect([...pill.get('L')!]).toEqual([LOSS]);
    // the square itself is the same plain grey whatever the result
    expect(new Set(played.map((s) => s.fill)).size).toBe(1);
    const next = await squares(page, TO_COME);
    expect(next.length).toBeGreaterThan(0);
    for (const s of next) { expect(s.score).toBeNull(); expect(s.fill).toBe('rgba(0, 0, 0, 0)'); expect(s.h).toBe(17); }
    await expect(page.locator('[data-testid="strip-slot"][data-side="before"][data-count]').first()).toHaveAttribute('title', /: (won|drew|lost) \d+-\d+(, then (won|lost) \d+-\d+ on penalties)? (vs|@) /);
    expect(errors).toEqual([]);
  });

  test('look E, Score: the score inside the square, under the badge, in green / grey / red numbers', async ({ page }) => {
    const errors = await open(page);
    await page.getByTestId('strip-look-score').click();
    await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', 'score');
    const played = await squares(page, PLAYED);
    for (const s of played) {
      expect(s.score).toMatch(/^\d+-\d+$/);
      expect(s.scoreInSquare).toBe(true);
      expect(s.scoreUnderBadge).toBe(true);
      expect(s.scoreFill).toBe('rgba(0, 0, 0, 0)');
      expect(s.inRow).toBe(true);
      expect(s.h).toBe(27);
      expect(s.words).toMatch(new RegExp(`^${WORD[s.result as 'W']} ${s.score}`));
    }
    const ink = by(played, (s) => s.result!, (s) => s.scoreInk!);
    expect([...ink.get('W')!]).toEqual([WIN]);
    expect([...ink.get('D')!]).toEqual([DRAW]);
    expect([...ink.get('L')!]).toEqual([LOSS]);
    expect(new Set(played.map((s) => s.fill)).size).toBe(1);
    for (const s of await squares(page, TO_COME)) { expect(s.score).toBeNull(); expect(s.fill).toBe('rgba(0, 0, 0, 0)'); }
    expect(errors).toEqual([]);
  });

  test('both looks: the card and the strip keep their size, the border still says the competition, the pick survives a reload', async ({ page }) => {
    const errors = await open(page);
    const strip = () => page.getByTestId('form').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().width)));
    const borders = async () => (await squares(page, PLAYED)).map((s) => s.border);
    const first = await borders();
    expect(new Set(first).size).toBeGreaterThan(1); // league grey and at least one cup colour
    expect(first).not.toContain('none');
    // nothing is saved until a look is picked
    expect(await page.evaluate(() => localStorage.getItem('fk:strip-result:v2'))).toBeNull();
    for (const look of ['score', 'pill', 'score'] as const) {
      await page.getByTestId(`strip-look-${look}`).click();
      await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', look);
      expect(await cardSizes(page)).toEqual(['561x96']);
      expect(await strip()).toBeLessThanOrEqual(160);
      expect(await borders()).toEqual(first);
    }
    expect(await page.evaluate(() => localStorage.getItem('fk:strip-result:v2'))).toBe('score');
    await page.reload();
    await expect(page.getByTestId('strip').first()).toHaveAttribute('data-look', 'score');
    await expect(page.getByTestId('strip-look-score')).toHaveAttribute('aria-pressed', 'true');
    // two looks only; each says what it does in plain words; the switch is left out of a copy
    await expect(page.getByTestId('strip-look').locator('button')).toHaveText(['C · Pill', 'E · Score']);
    await expect(page.getByTestId('strip-look-pill')).toHaveAttribute('title', /Green is a win, grey is a draw, red is a defeat/);
    await expect(page.getByTestId('strip-look')).toHaveAttribute('data-capture-exclude', 'true');
    await page.evaluate(() => localStorage.removeItem('fk:strip-result:v2'));
    expect(errors).toEqual([]);
  });
});
