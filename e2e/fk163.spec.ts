// FK-163: a Slate card with its note box hidden has the eyes at its right edge on the first team's line (the same menu, the
// same saved mark), its note in one line after the stadium's name (whole on hover, a click opens it to write), and, in the
// Slate kit, room for a host's bets right of the game squares. The card keeps its size. On the site and in the kit alike.
import { build } from 'esbuild';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { CARD_H, CARD_W } from './cardSize';

const NOW = '2026-11-21T15:00:00Z';
const TZ = 'America/Sao_Paulo';
const KEY = 'fk:notes:v1';
const LONG = 'Watch the left back, he was slow last week and they attack that side a lot.\nSecond line: the keeper is new, the first choice is injured until January.';

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Record<string, { marks?: string[]; pre?: string; post?: string; shown?: string }>, KEY);
const size = async (c: Locator) => { const b = (await c.boundingBox())!; return [Math.round(b.width), Math.round(b.height)]; };
/** A card's parts on screen. */
const geo = (c: Locator) => c.evaluate((el) => {
  const b = (e: Element) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const words = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return b({ getBoundingClientRect: () => r.getBoundingClientRect() } as Element); };
  const row = (s: string) => el.querySelector(`.fk-card-row[data-side="${s}"]`)!;
  const odds = row('home').querySelector('.fk-card-odds')!;
  return { card: b(el), home: b(row('home')), eyes: b(el.querySelector('[data-testid="marks-spot"]')!), squares: b(row('home').querySelector('.fk-fgstrip')!), odds: odds.textContent ? words(odds) : null, venue: b(el.querySelector('.fk-card-venue')!) };
});
function eyesInPlace(g: Awaited<ReturnType<typeof geo>>) {
  expect(g.eyes.right).toBeLessThanOrEqual(g.card.right);
  expect(g.card.right - g.eyes.right).toBeLessThanOrEqual(10);
  expect(g.eyes.left).toBeGreaterThanOrEqual(g.squares.right);
  expect(g.eyes.top).toBeGreaterThanOrEqual(g.card.top);
  expect(g.eyes.bottom).toBeLessThanOrEqual(g.home.bottom);
  if (g.odds) expect(g.odds.top).toBeGreaterThanOrEqual(g.eyes.bottom - 2);
  else expect(Math.abs((g.eyes.top + g.eyes.bottom) / 2 - (g.home.top + g.home.bottom) / 2)).toBeLessThanOrEqual(1.5);
}

async function site(page: Page, odds = false) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  if (odds) {
    const ms = ((await (await page.request.get('/football/data/snapshot.json')).json()) as { matches: { id: string }[] }).matches;
    await page.route(/\/football\/api\/day/, async (r) => { const j = await (await r.fetch()).json(); await r.fulfill({ json: { ...j, odds: Object.fromEntries(ms.map((m) => [m.id, { h: 1.85, d: 3.4, a: 13.5 }])) } }); });
  }
  await page.goto('/football/?view=slate');
  await expect(page.getByTestId('slate-card')).toHaveCount(20);
  return errors;
}

test('the eyes on a card with notes hidden: at the right edge, the same menu, the same saved mark; the card keeps its size', async ({ page }) => {
  const errors = await site(page);
  const card = page.getByTestId('slate-card').first();
  const id = (await card.getAttribute('data-match-id'))!;
  await expect(page.getByTestId('marks-spot')).toHaveCount(20);
  expect(await size(card)).toEqual([CARD_W, CARD_H]);
  eyesInPlace(await geo(card));
  await card.getByTestId('marks-spot').click();
  const menu = page.getByTestId('marks-menu');
  for (const m of ['will-live', 'part-2h', 'stay-away', 'one-bet']) await menu.getByTestId(`mark-${m}`).click();
  await page.screenshot({ path: 'test-output/fk163/menu.png' });
  await page.keyboard.press('Escape');
  await expect(card.locator('[data-testid="marks-spot"] [data-mark="eyes"]')).toHaveAttribute('data-state', 'will-live');
  await expect(card.getByTestId('side-marks').locator('svg')).toHaveCount(2);
  expect((await stored(page))[id]!.marks).toEqual(['will-live', 'part-2h', 'stay-away', 'one-bet']);
  expect(await size(card)).toEqual([CARD_W, CARD_H]);
  eyesInPlace(await geo(card));
  // the same mark with the note boxes shown, and one spot a card there too
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('marks-spot')).toHaveCount(20);
  await expect(card.getByTestId('marks-spot')).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  await page.reload();
  await expect(card.getByTestId('marks-spot')).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  expect(errors).toEqual([]);
});

test('with prices the eyes stand over the first one, touching nothing', async ({ page }) => {
  const errors = await site(page, true);
  const card = page.getByTestId('slate-card').first();
  await expect(card.getByTestId('card-odds').first()).toHaveText('1.85');
  const g = await geo(card);
  expect(g.odds).not.toBeNull();
  eyesInPlace(g);
  expect(await size(card)).toEqual([CARD_W, CARD_H]);
  await page.screenshot({ path: 'test-output/fk163/odds.png' });
  expect(errors).toEqual([]);
});

test('the note in one line: cut at the card\'s edge, whole on hover, ⇄ to the next one, a click opens it to write; no note, nothing', async ({ page }) => {
  const errors = await site(page);
  await expect(page.getByTestId('note-line')).toHaveCount(0);
  const card = page.getByTestId('slate-card').first();
  const id = (await card.getAttribute('data-match-id'))!;
  await page.evaluate(({ k, id, pre }) => localStorage.setItem(k, JSON.stringify({ [id]: { pre, live: '', post: 'Good game', shown: 'pre' } })), { k: KEY, id, pre: LONG });
  await page.reload();
  const line = card.getByTestId('note-line'), text = card.getByTestId('note-line-text');
  await expect(page.getByTestId('note-line')).toHaveCount(1);
  await expect(line).toContainText('PRE⇄Watch the left back');
  await expect(text).toHaveAttribute('title', new RegExp('injured until January'));
  const at = await text.evaluate((e) => ({ cut: e.scrollWidth > e.clientWidth, high: e.getBoundingClientRect().height, right: e.getBoundingClientRect().right }));
  expect(at.cut).toBe(true);
  expect(at.high).toBeLessThanOrEqual(17);
  expect(at.right).toBeLessThanOrEqual((await geo(card)).card.right);
  expect(await size(card)).toEqual([CARD_W, CARD_H]);
  await page.screenshot({ path: 'test-output/fk163/note.png' });
  await card.getByTestId('note-line-switch').click();
  await expect(line).toContainText('POST⇄Good game');
  expect((await stored(page))[id]!.shown).toBe('post');
  // the click: the note's window, the caret after its words
  await text.click();
  await expect(page.getByTestId('note-pop')).toHaveAttribute('data-pinned', 'true');
  await page.keyboard.type(', twice');
  await expect(text).toHaveText('Good game, twice');
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await stored(page))[id]!.post).toBe('Good game, twice');
  expect(errors).toEqual([]);
});

// ---------- the Slate kit, as the gauntlet's Football Slate draws it: one card, no `notes` ----------
async function kitCard(page: Page, props: Record<string, unknown> = {}) {
  await page.evaluate(({ tz, now, props }) => {
    const w = window as unknown as { __kit: Record<string, unknown>; __data: unknown; __id: string; __footykitHost: { react: { createElement: (...a: unknown[]) => unknown } }; __createRoot: (el: Element) => { render: (n: unknown) => void }; __root?: { render: (n: unknown) => void } };
    w.__root ??= w.__createRoot(document.getElementById('root')!);
    w.__root.render(w.__footykitHost.react.createElement(w.__kit.SlateMatchCard, { data: w.__data, timeZone: tz, now: Date.parse(now), matchId: w.__id, ...props }));
  }, { tz: TZ, now: NOW, props });
}
async function kit(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const host = (await build({
    stdin: {
      contents: `import * as react from 'react'; import * as jsxRuntime from 'react/jsx-runtime'; import * as reactDom from 'react-dom'; import { createRoot } from 'react-dom/client';
        globalThis.__footykitHost = { react, jsxRuntime, reactDom }; globalThis.__createRoot = createRoot;`,
      resolveDir: process.cwd(),
    },
    bundle: true, format: 'iife', write: false, minify: true, define: { 'process.env.NODE_ENV': '"production"' },
  })).outputFiles[0]!.text;
  await page.route('**/football/__blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="margin:0;background:#0f1115"><div id="root" style="padding:20px"></div></body></html>' }));
  await page.goto('/football/__blank.html');
  await page.addScriptTag({ content: host });
  await page.evaluate(async ({ tz, now }) => {
    const manifest = await (await fetch('/football/slatekit/manifest.json', { cache: 'no-store' })).json() as { js: string; css: string };
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: manifest.css });
    document.head.append(link);
    await new Promise((ok, bad) => { link.onload = ok; link.onerror = bad; });
    const k = await import(manifest.js);
    const data = await k.loadFootyData(tz);
    Object.assign(window, { __kit: k, __data: data, __id: k.slateMatches(data, k.slateDayOf(Date.parse(now)))[0].id });
  }, { tz: TZ, now: NOW });
  await kitCard(page);
  await expect(page.getByTestId('slate-card')).toBeVisible();
  return errors;
}

test('the kit\'s card: the eyes save a mark, and the note\'s click opens its box on the card until it is left', async ({ page }) => {
  const errors = await kit(page);
  const card = page.getByTestId('slate-card');
  const id = (await card.getAttribute('data-match-id'))!;
  expect(await size(card)).toEqual([561, 96]);
  eyesInPlace(await geo(card));
  await card.getByTestId('marks-spot').click();
  await page.getByTestId('mark-will-rec').click();
  await page.keyboard.press('Escape');
  expect((await stored(page))[id]!.marks).toEqual(['will-rec']);
  await expect(card.getByTestId('note-line')).toHaveCount(0);
  await page.evaluate(({ id }) => (window as unknown as { __kit: { localNotesStore: () => { set: (id: string, p: object, now: boolean) => void } } }).__kit.localNotesStore().set(id, { post: 'Good game' }, true), { id });
  await expect(card.getByTestId('note-line')).toContainText('POST⇄Good game');
  expect(await size(card)).toEqual([561, 96]);
  await card.getByTestId('note-line-text').click();
  await expect(card.getByTestId('note-text')).toBeFocused();
  await expect(card.getByTestId('marks-spot')).toHaveCount(1);
  await page.keyboard.type(', twice');
  await page.screenshot({ path: 'test-output/fk163/kit-write.png' });
  await page.mouse.click(900, 500);
  await expect(card.getByTestId('note-writer')).toHaveCount(0);
  await expect(card.getByTestId('note-line-text')).toHaveText('Good game, twice');
  expect((await stored(page))[id]).toMatchObject({ post: 'Good game, twice', shown: 'post', marks: ['will-rec'] });
  expect(await size(card)).toEqual([561, 96]);
  expect(errors).toEqual([]);
});

test('the kit\'s card draws a host\'s bets right of the squares, one a team line, the rest behind "+n"; a wider card has more room', async ({ page }) => {
  const errors = await kit(page);
  const card = page.getByTestId('slate-card'), bets = card.getByTestId('card-bet');
  await expect(bets).toHaveCount(0);
  const two = ['Brighton G ×2 · won', 'Brighton 2h G · lost'];
  for (const width of [undefined, 680]) {
    await kitCard(page, { bets: two, width });
    await expect(bets).toHaveText(two);
    await expect(card.getByTestId('card-bet-more')).toHaveCount(0);
    expect(await size(card)).toEqual([width ?? 561, 96]);
    const g = await geo(card);
    eyesInPlace(g);
    for (const [i, side] of ['home', 'away'].entries()) {
      const b = (await bets.nth(i).boundingBox())!, row = (await card.locator(`.fk-card-row[data-side="${side}"]`).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(g.squares.right);
      expect(b.x + b.width).toBeLessThanOrEqual(g.eyes.left);
      expect(b.y).toBeGreaterThanOrEqual(row.y - 0.5);
      expect(b.y + b.height).toBeLessThanOrEqual(row.y + row.height + 0.5);
      // all of it is on show: in two small lines in the usual card, in one in a wider one
      const words = bets.nth(i).locator('.fk-card-bet-text');
      expect(await words.evaluate((e) => [e.scrollHeight > e.clientHeight + 1, e.scrollWidth > e.clientWidth + 1])).toEqual([false, false]);
      if (width) expect((await words.boundingBox())!.height).toBeLessThan(15);
    }
    await page.screenshot({ path: `test-output/fk163/bets-${width ?? 561}.png`, clip: { x: 0, y: 0, width: 760, height: 150 } });
  }
  await kitCard(page, { bets: [...two, 'Over 2.5 · won', 'Draw · lost'] });
  await expect(card.getByTestId('card-bet-more')).toHaveText('+2');
  await expect(card.getByTestId('card-bet-more')).toHaveAttribute('title', 'Over 2.5 · won\nDraw · lost');
  expect(await size(card)).toEqual([561, 96]);
  expect(errors).toEqual([]);
});
