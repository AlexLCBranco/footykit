// FK-113 (calendarkit CK-55's design): a match's marks on the Slate — the spot right above PRE ⇄ (faint eyes when unset,
// the set marks' icons), its menu (set / clear each mark; football's part choice is "Whole match · 2nd half only"),
// saved with the match's note (a reload keeps them), the hover words, "stay away" dimming the card, the counts in the
// notes bar and their filter, copies drawing the set marks only — and the cards, the notes and the Slate keeping their
// exact sizes with no mark, one and four, on the full Slate and on My Slate. Same setup as fk98.spec.ts.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const KEY = 'fk:notes:v1';

async function open(page: Page, search = '?view=slate') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  await showNotes(page);
  return errors;
}
async function showNotes(page: Page) {
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('notes-hide')).toHaveText('Hide all notes');
}
const card = (page: Page, i: number) => page.getByTestId('slate-card').nth(i);
const spot = (page: Page, i: number) => card(page, i).getByTestId('marks-spot');
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Record<string, { marks?: string[] }>, KEY);
/** Every card's box, the note boxes', the Slate's, the page's scroll size and the notes bar's. */
const sizes = (page: Page) =>
  page.evaluate(() => {
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y + scrollY, r.width, r.height].map((v) => Math.round(v * 10) / 10);
    };
    const s = document.querySelector('[data-testid="slate"]')!;
    return { cards: [...s.querySelectorAll('[data-testid="slate-card"]')].map(box), notes: [...s.querySelectorAll('.fk-gnote')].map(box), slate: box(s), scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight], tools: box(document.querySelector('[data-testid="notes-tools"]')!) };
  });
async function mark(page: Page, i: number, ...ids: string[]) {
  await spot(page, i).click();
  const menu = page.getByTestId('marks-menu');
  await expect(menu).toBeVisible();
  for (const id of ids) await menu.getByTestId(`mark-${id}`).click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}
/** The spot's place in its card: above PRE ⇄, right of the team rows (and their odds), inside the card. */
const place = (page: Page, i: number) =>
  card(page, i).evaluate((c) => {
    const b = (s: string) => c.querySelector(s)!.getBoundingClientRect();
    return { c: c.getBoundingClientRect().toJSON(), m: b('[data-testid="marks-spot"]').toJSON(), head: b('[data-testid="note-head"]').toJSON(), note: b('.fk-gnote').toJSON(), main: b('.fk-card-main').toJSON(), odds: Math.max(...[...c.querySelectorAll('.fk-card-odds')].map((o) => o.getBoundingClientRect().right)) };
  });

test('FK-113 sizes: the cards, the notes and the Slate keep their exact sizes with no mark, one mark and four marks', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByTestId('slate-card')).toHaveCount(20);
  const before = await sizes(page);
  // unset: one faint pair of eyes on every card
  await expect(page.getByTestId('marks-spot')).toHaveCount(20);
  await expect(spot(page, 0).locator('.fk-mark-faint')).toHaveCount(1);
  await mark(page, 0, 'will-live');
  expect(await sizes(page)).toEqual(before);
  await mark(page, 1, 'will-rec', 'part-2h', 'stay-away', 'one-bet');
  await expect(spot(page, 1)).toHaveAttribute('data-marks', 'will-rec part-2h stay-away one-bet');
  await expect(spot(page, 1).locator('svg')).toHaveCount(3);
  // the counts show in the bar's free room and add no row
  await expect(page.getByTestId('mark-counts')).toBeVisible();
  await expect(page.getByTestId('mark-counts')).toHaveText('eyes 2stay away 1one bet 1');
  expect(await sizes(page)).toEqual(before);
  for (const i of [0, 1, 2]) {
    const r = await place(page, i);
    expect(r.m.bottom).toBeLessThanOrEqual(r.head.top);
    expect(r.m.top).toBeGreaterThanOrEqual(r.main.top);
    expect(r.m.left).toBeGreaterThan(r.odds);
    expect(r.m.right).toBeLessThanOrEqual(r.c.right);
    expect(r.m.bottom).toBeLessThanOrEqual(r.note.top);
  }
  expect(errors).toEqual([]);
});

test('FK-113 menu: each mark sets and clears; the 2nd half only beside a planned watch; a reload keeps them; the hover says them in words', async ({ page }) => {
  const errors = await open(page);
  const id = (await card(page, 0).getAttribute('data-match-id'))!;
  await expect(spot(page, 0)).toHaveAttribute('title', 'Mark this match: watch it, stay away, the one bet');
  await spot(page, 0).click();
  const menu = page.getByTestId('marks-menu');
  // football: "Whole match · 2nd half only", no quarters
  await expect(menu.locator('.fk-mark-part')).toHaveText(['Whole match', '2nd half only']);
  await expect(menu).not.toContainText('4Q');
  // no watch yet: the part can't be chosen
  await expect(menu.getByTestId('mark-part-2h')).toBeDisabled();
  for (const w of ['will-live', 'will-rec', 'watched-live', 'watched-rec']) {
    await menu.getByTestId(`mark-${w}`).click();
    await expect(spot(page, 0)).toHaveAttribute('data-marks', w);
    await expect(menu.getByTestId(`mark-${w}`)).toHaveAttribute('aria-pressed', 'true');
  }
  // a watched one: no part
  await expect(menu.getByTestId('mark-part-2h')).toBeDisabled();
  await menu.getByTestId('mark-watched-rec').click();
  await expect(spot(page, 0)).not.toHaveAttribute('data-marks');
  await menu.getByTestId('mark-will-live').click();
  await menu.getByTestId('mark-part-2h').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-2h');
  await menu.getByTestId('mark-whole').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live');
  await menu.getByTestId('mark-part-2h').click();
  for (const m of ['stay-away', 'one-bet']) {
    await menu.getByTestId(`mark-${m}`).click();
    await expect(menu.getByTestId(`mark-${m}`)).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  // a click outside closes the menu
  await page.getByTestId('slate-header').click();
  await expect(menu).toHaveCount(0);
  await expect(spot(page, 0)).toHaveAttribute('title', 'Will watch live · 2nd half only · Stay away · The one bet');
  // saved with the match's note, at once
  expect((await stored(page))[id]).toMatchObject({ marks: ['will-live', 'part-2h', 'stay-away', 'one-bet'] });
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await showNotes(page);
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  await expect(spot(page, 0).locator('[data-mark="eyes"]')).toHaveAttribute('data-letters', '2H');
  // the same match on its league's Slate shows the same marks
  const comp = (await card(page, 0).getAttribute('data-comp'))!;
  await page.goto(`/football/?view=slate&comp=${comp}`);
  await showNotes(page);
  await expect(page.locator(`[data-testid="slate-card"][data-match-id="${id}"] [data-testid="marks-spot"]`)).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  // clearing every mark removes the match's entry (no note text either)
  await page.goto('/football/?view=slate');
  await showNotes(page);
  await mark(page, 0, 'will-live', 'stay-away', 'one-bet');
  await expect(spot(page, 0)).not.toHaveAttribute('data-marks');
  await expect(spot(page, 0).locator('.fk-mark-faint')).toHaveCount(1);
  expect((await stored(page))[id]).toBeUndefined();
  expect(errors).toEqual([]);
});

test('FK-113 stay away dims the card\'s names and odds; the counts filter the day', async ({ page }) => {
  const errors = await open(page);
  const opacity = (i: number, sel: string) => card(page, i).locator(sel).first().evaluate((e) => getComputedStyle(e).opacity);
  expect(await opacity(2, '.fk-card-team')).toBe('1');
  await mark(page, 2, 'stay-away');
  expect(await opacity(2, '.fk-card-team')).toBe('0.5');
  expect(await opacity(2, '.fk-card-odds')).toBe('0.5');
  expect(await opacity(3, '.fk-card-team')).toBe('1');
  await mark(page, 4, 'watched-live');
  await mark(page, 5, 'one-bet', 'will-rec');
  const ids = await page.getByTestId('slate-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-match-id')));
  const counts = page.getByTestId('mark-counts');
  await expect(counts).toHaveText('eyes 2stay away 1one bet 1');
  await counts.getByTestId('mark-count-eyes').click();
  await expect(page.getByTestId('slate-card')).toHaveCount(2);
  expect(await page.getByTestId('slate-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-match-id')))).toEqual([ids[4], ids[5]]);
  await expect(counts.getByTestId('mark-count-eyes')).toHaveAttribute('aria-pressed', 'true');
  await counts.getByTestId('mark-count-away').click();
  await expect(page.getByTestId('slate-card')).toHaveCount(1);
  // a second click shows all
  await counts.getByTestId('mark-count-away').click();
  await expect(page.getByTestId('slate-card')).toHaveCount(20);
  // another day starts unfiltered
  await counts.getByTestId('mark-count-bet').click();
  await expect(page.getByTestId('slate-card')).toHaveCount(1);
  await page.getByLabel('Next').click();
  await expect(page.getByTestId('mark-counts')).toHaveCount(0);
  await page.getByLabel('Previous').click();
  await expect(page.getByTestId('slate-card')).toHaveCount(20);
  expect(errors).toEqual([]);
});

test('FK-113 My Slate: the same spot, menu and sizes', async ({ page }) => {
  const errors = await open(page);
  await card(page, 0).getByTestId('pick-star').click();
  await card(page, 3).getByTestId('pick-star').click();
  await page.goto('/football/?view=slate&mine=1');
  await showNotes(page);
  await expect(page.getByTestId('slate-card')).toHaveCount(2);
  const before = await sizes(page);
  await mark(page, 1, 'will-rec', 'part-2h', 'stay-away', 'one-bet');
  await expect(spot(page, 1)).toHaveAttribute('data-marks', 'will-rec part-2h stay-away one-bet');
  expect(await sizes(page)).toEqual(before);
  const r = await place(page, 1);
  expect(r.m.bottom).toBeLessThanOrEqual(r.head.top);
  expect(r.m.left).toBeGreaterThan(r.odds);
  await expect(page.getByTestId('mark-counts')).toHaveText('eyes 1stay away 1one bet 1');
  expect(errors).toEqual([]);
});

test('FK-113 copy as image: the set marks are drawn, the faint unset eyes and the menu never', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page, '?view=slate&comp=eng.1');
  await expect(page.getByTestId('slate-card')).toHaveCount(7);
  /** The copied image's pixels, and how many are the one bet's gold (#f4b740) or stay away's red (#ff5a5a). */
  const copy = async () => {
    // the button shows ✓ once the image is on the clipboard (and for 1.5 s after): wait for it to be ready, then for ✓
    const btn = page.getByTestId('copy').first();
    await expect(btn).not.toHaveText('✓');
    await btn.click();
    await expect(btn).toHaveText('✓');
    return page.evaluate(async () => {
      const items = await navigator.clipboard.read();
      const bmp = await createImageBitmap(await items[0]!.getType('image/png'));
      const cv = new OffscreenCanvas(bmp.width, bmp.height);
      const cx = cv.getContext('2d')!;
      cx.drawImage(bmp, 0, 0);
      const d = cx.getImageData(0, 0, bmp.width, bmp.height).data;
      let gold = 0, red = 0, hash = 0;
      const near = (i: number, r: number, g: number, b: number) => Math.abs(d[i]! - r) < 10 && Math.abs(d[i + 1]! - g) < 10 && Math.abs(d[i + 2]! - b) < 10;
      for (let i = 0; i < d.length; i += 4) {
        if (near(i, 0xf4, 0xb7, 0x40)) gold++;
        if (near(i, 0xff, 0x5a, 0x5a)) red++;
        hash = (hash * 31 + d[i]! + d[i + 1]! * 7 + d[i + 2]! * 13) | 0;
      }
      return { size: `${bmp.width}x${bmp.height}`, gold, red, hash };
    });
  };
  // the unset eyes are left out: the copy is pixel for pixel the same with the spots hidden
  const withSpots = await copy();
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-testid="marks-spot"]').forEach((e) => (e.style.visibility = 'hidden')));
  expect(await copy()).toEqual(withSpots);
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-testid="marks-spot"]').forEach((e) => (e.style.visibility = '')));
  // set marks are drawn: the one bet's gold and stay away's red appear
  await mark(page, 0, 'stay-away', 'one-bet');
  await expect(spot(page, 0)).not.toHaveAttribute('data-capture-exclude');
  await expect(spot(page, 1)).toHaveAttribute('data-capture-exclude', 'true');
  const marked = await copy();
  expect(marked.size).toBe(withSpots.size);
  expect(marked.gold).toBeGreaterThan(withSpots.gold + 50);
  expect(marked.red).toBeGreaterThan(withSpots.red + 50);
  // the menu, open while copying, is never in it
  await spot(page, 0).click();
  await expect(page.getByTestId('marks-menu')).toHaveAttribute('data-capture-exclude', 'true');
  await page.keyboard.press('Escape');
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  expect(errors).toEqual([]);
});
