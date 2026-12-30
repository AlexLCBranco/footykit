// FK-157 @size: on footykit's own Slate pages each match is a separate, bigger card with the time on a rail at its left:
// three across on the owner's screen, two with notes; nothing a card showed is gone; the last row's free place holds the
// "This day" card. The gauntlet's Slate (the kit) and every picture keep the tight grid (561 × 96 cards).
import { expect, test, type Page } from '@playwright/test';
import { slateCardsColumns, SLATE_CARDS_GAP, SLATE_CARDS_MIN } from '../src/slate/layout';

const NOW = '2026-11-21T15:00:00Z';
const OWNER = { width: 1900, height: 870 };

async function open(page: Page, search = '?view=slate') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}
const measure = (page: Page) => page.getByTestId('slate-card').evaluateAll((cs) => cs.map((c) => {
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, right: r.right, bottom: r.bottom }; };
  const font = (s: string) => parseFloat(getComputedStyle(c.querySelector(s)!).fontSize);
  const rail = c.querySelector('.fk-card-strip')!, note = c.querySelector('.fk-gnote');
  return {
    card: box(c), rail: box(rail), rows: box(c.querySelector('.fk-card-rows')!), venue: box(c.querySelector('.fk-card-venue')!), note: note && box(note),
    radius: getComputedStyle(c).borderTopLeftRadius,
    time: !!rail.querySelector('.fk-time')?.textContent,
    fonts: [font('.fk-card-team .fk-team-name'), font('.fk-time'), font('.fk-card-odds'), font('.fk-card-venue')],
    spill: [...c.querySelectorAll('.fk-card-row')].filter((r) => r.scrollWidth > r.clientWidth).length + (rail.scrollHeight > rail.clientHeight + 1 || rail.scrollWidth > rail.clientWidth + 1 ? 1 : 0),
  };
}));
const columns = async (page: Page) => new Set((await measure(page)).map((c) => Math.round(c.card.x))).size;
/** Every part of every card: what it says, and which marks, links and buttons it has. */
const parts = (page: Page) => page.getByTestId('slate-card').evaluateAll((cs) => cs.map((c) => ({
  id: c.getAttribute('data-match-id'),
  // a badge that has not loaded yet is its club's short name for a moment: left out of the words
  text: [...c.querySelectorAll('*')].filter((e) => !e.closest('.fk-crest-text')).flatMap((e) => [...e.childNodes]).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('|'),
  tests: [...c.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')!.replace(/^crest-.*/, 'crest')),
  hidden: [...c.querySelectorAll<HTMLElement>('.fk-card-time, .fk-chip, .fk-team-name, .fk-pos, .fk-fg-sq, .fk-streak, .fk-pick-star, .fk-game-menu, .fk-comp, .fk-card-venue-name')].filter((e) => e.textContent && !e.getClientRects().length).length,
})));

for (const notes of [false, true])
  test(`@size: ${notes ? 'two columns with notes' : 'three columns'} of separate cards, the time on a full-height rail, nothing cut`, async ({ page }) => {
    await page.setViewportSize(OWNER);
    const errors = await open(page);
    if (notes) await page.getByTestId('notes-hide').click();
    expect(await columns(page)).toBe(notes ? 2 : 3);
    const cards = await measure(page);
    expect(cards).toHaveLength(20);
    for (const c of cards) {
      expect(c.radius).toBe('10px');
      expect(c.time).toBe(true);
      expect(c.spill).toBe(0);
      expect([c.rail.x - c.card.x, c.rail.y - c.card.y, c.card.bottom - c.rail.bottom].map(Math.round)).toEqual([1, 1, 1]);
      expect(c.rows.x).toBeGreaterThanOrEqual(c.rail.right - 0.5);
      expect(c.venue.y).toBeGreaterThanOrEqual(c.rows.bottom - 0.5);
      if (notes) {
        expect(c.note!.y).toBeGreaterThanOrEqual(c.venue.bottom - 0.5);
        expect(c.note!.x).toBeGreaterThan(c.rail.right);
      }
    }
    // no card touches another, and all are one height
    for (const [i, a] of cards.entries()) for (const b of cards.slice(i + 1)) {
      const dx = Math.max(a.card.x, b.card.x) - Math.min(a.card.right, b.card.right), dy = Math.max(a.card.y, b.card.y) - Math.min(a.card.bottom, b.card.bottom);
      expect(Math.max(dx, dy)).toBeGreaterThanOrEqual(7.5);
    }
    expect(new Set(cards.map((c) => Math.round(c.card.bottom - c.card.y))).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `test-output/fk157/${notes ? 'notes' : 'cards'}.png` });
    const cut = () => page.locator('.fk-card-team .fk-team-name').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
    const cutNow = await cut();
    // every text is bigger than on the tight card (the same elements without the one class)
    await page.getByTestId('slate').evaluate((s) => s.classList.remove('fk-slate-cards'));
    const tight = (await measure(page))[0]!;
    expect(tight.radius).toBe('0px');
    // no name is cut that was whole there
    const cutThen = await cut();
    expect(cutNow.filter((n) => !cutThen.includes(n))).toEqual([]);
    cards[0]!.fonts.forEach((f, i) => expect(f).toBeGreaterThan(tight.fonts[i]!));
    expect(errors).toEqual([]);
  });

test('a card has everything the old one had, and all of it is on show', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page);
  const now = await parts(page);
  expect(now.every((c) => c.hidden === 0)).toBe(true);
  for (const t of ['pick-star', 'comp-mark', 'card-venue', 'card-stadium', 'card-odds', 'strip', 'team-tags', 'game-menu']) expect(now.some((c) => c.tests.includes(t)), t).toBe(true);
  await page.getByTestId('slate').evaluate((s) => s.classList.remove('fk-slate-cards'));
  expect(await parts(page)).toEqual(now);
});

test('the free place of the last row: "This day", as tall as the cards, its numbers the cards\' own; a club opens its calendar', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page);
  const card = page.getByTestId('day-card');
  await expect(page.getByTestId('day-card-matches')).toHaveText('20 matches'); // 20 in 3 columns: one free place
  const [box, last, third] = [(await card.boundingBox())!, (await page.getByTestId('slate-card').nth(19).boundingBox())!, (await page.getByTestId('slate-card').nth(2).boundingBox())!];
  expect([box.x, box.y, box.width, box.height].map(Math.round)).toEqual([third.x, last.y, third.width, last.height].map(Math.round));
  const byComp = await page.getByTestId('slate-card').evaluateAll((cs) => cs.map((c) => (c as HTMLElement).dataset.comp));
  const counts = (await card.getByTestId('day-card-comps').locator('b').allTextContents()).map(Number);
  expect(counts).toHaveLength(new Set(byComp).size);
  expect(counts.reduce((a, b) => a + b, 0)).toBe(20);
  expect(await card.locator('.fk-day-card-lines').evaluate((e) => [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth])).toEqual([0, 0]);
  // 7 matches of one league: two free places, one card over both, without the league's own line
  await page.goto('/football/?view=slate&comp=eng.1');
  await expect(page.getByTestId('slate-card')).toHaveCount(7);
  await expect(page.getByTestId('day-card-comps')).toHaveCount(0);
  expect((await card.boundingBox())!.width).toBeCloseTo(2 * third.width + SLATE_CARDS_GAP, 0);
  // notes: 7 in two columns, one free place; a day of 20 has none
  await page.getByTestId('notes-hide').click();
  await expect(card).toHaveCount(1);
  await page.goto('/football/?view=slate');
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('note-text').first()).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.getByTestId('notes-hide').click();
  await card.getByTestId('day-card-busy').locator('.fk-team-link').first().click();
  await expect(page).toHaveURL(/view=cal/);
});

test('"This day" has room for all it says, on every day of three weeks that shows it', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page);
  let seen = 0;
  for (let i = 0; i < 21; i++) {
    const lines = page.locator('.fk-day-card-lines');
    if (await lines.count()) { seen++; expect(await lines.evaluate((e) => e.scrollHeight - e.clientHeight), (await page.getByTestId('slate-header').textContent())!).toBeLessThanOrEqual(0); }
    await page.keyboard.press('Escape');
    await page.getByTestId('day-picker').getByRole('button', { name: /next|later|after/i }).first().click();
  }
  expect(seen).toBeGreaterThan(5);
});

test("a selection box can start on a card's left edge: no button or link in its first 6 px, also with wider letters", async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page);
  for (const font of ['', '.fk-root * { font-family: Verdana, "DejaVu Sans", sans-serif !important; }']) {
    if (font) await page.addStyleTag({ content: font });
    const hit = await page.getByTestId('slate-card').evaluateAll((cs) => cs.flatMap((c) => {
      const r = c.getBoundingClientRect(), hits: string[] = [];
      for (let y = 2; y < r.height && r.y + y < innerHeight - 20; y += 3) for (const x of [2, 4, 6]) { const e = document.elementFromPoint(r.x + x, r.y + y)?.closest('button, a'); if (e) hits.push(`${x},${y} ${e.textContent}`); }
      return hits;
    }));
    expect(hit, font || 'the page\'s own letters').toEqual([]);
  }
});

test('a picture keeps the tight grid: cards of 561 × 96 sharing their borders, no "This day", the page as it was', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page);
  // the picture is drawn from cards put beside the Slate for a moment, off the screen: look at them as they arrive
  await page.evaluate(() => {
    const seen: unknown[] = ((window as unknown as { __seen: unknown[] }).__seen = []);
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n instanceof HTMLElement && n.style.left === '-20000px') {
      const slate = n.firstElementChild!, cs = [...slate.querySelectorAll('.fk-card')].map((c) => c.getBoundingClientRect());
      seen.push({ n: cs.length, sizes: [...new Set(cs.map((r) => `${r.width}x${r.height}`))], shared: cs.length > 1 ? cs[1]!.left - cs[0]!.right : -1, day: slate.querySelectorAll('.fk-day-card').length, cards: slate.classList.contains('fk-slate-cards') });
    } }).observe(document.querySelector('.fk-capture')!, { childList: true, subtree: true });
  });
  const seen = () => page.evaluate(() => (window as unknown as { __seen: unknown[] }).__seen);
  const before = await measure(page);
  await page.getByTestId('share-button').click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('save-view').click()]);
  await file.saveAs('test-output/fk157/picture.png');
  expect(await seen()).toEqual([{ n: 20, sizes: ['561x96'], shared: -1, day: 0, cards: false }]);
  expect(await measure(page)).toEqual(before);
  await expect(page.locator('.fk-slate')).toHaveCount(1); // nothing left behind
});

test('the columns always leave a card the room its parts need', () => {
  expect([slateCardsColumns(1868, false), slateCardsColumns(1868, true), slateCardsColumns(900, true), slateCardsColumns(300, false)]).toEqual([3, 2, 1, 1]);
  for (let w = SLATE_CARDS_MIN; w < 3000; w += 7) for (const notes of [false, true]) {
    const n = slateCardsColumns(w, notes);
    expect((w - (n - 1) * SLATE_CARDS_GAP) / n).toBeGreaterThanOrEqual(SLATE_CARDS_MIN);
  }
});
