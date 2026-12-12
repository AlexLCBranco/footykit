// FK-114 (calendarkit CK-56's design): styling only the selected words of a Slate note — the bar over a selection, each
// of its buttons, the rest of the note untouched, kept over a reload (saved on click-away), an old plain note opening
// unchanged, each space keeping its own styled text, the box keeping its size, the styles in the copied image.
// Same setup as fk98.spec.ts.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const KEY = 'fk:notes:v1';

async function open(page: Page, search = '?view=slate&comp=eng.1') {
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
const field = (page: Page, i: number) => card(page, i).getByTestId('note-text');
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);

/** Selects the characters [from, to) of the field's text (through its text nodes). */
async function select(page: Page, i: number, from: number, to: number) {
  await field(page, i).evaluate(
    (el, [from, to]) => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const at = (n: number): [Node, number] => {
        let pos = 0;
        for (let t = w.nextNode(); t; t = w.nextNode()) {
          const len = t.textContent!.length;
          if (n <= pos + len) return [t, n - pos];
          pos += len;
        }
        throw new Error('past the text');
      };
      const r = document.createRange();
      w.currentNode = el;
      r.setStart(...at(from!));
      w.currentNode = el;
      r.setEnd(...at(to!));
      (el as HTMLElement).focus();
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(r);
    },
    [from, to],
  );
  await expect(page.getByTestId('style-bar')).toBeVisible();
}
/** The drawn style of each word (computed), by its text. */
const words = (page: Page, i: number) =>
  field(page, i).evaluate((el) => {
    const out: Record<string, { color: string; weight: string; style: string; deco: string; bg: string }> = {};
    const root = getComputedStyle(el).color;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const p = t.parentElement!;
      const cs = getComputedStyle(p);
      let deco = '';
      let bg = '';
      for (let e: HTMLElement | null = p; e && e !== el; e = e.parentElement) {
        deco += getComputedStyle(e).textDecorationLine.replace('none', '');
        const b = getComputedStyle(e).backgroundColor;
        if (b !== 'rgba(0, 0, 0, 0)') bg = b;
      }
      for (const word of t.textContent!.split(/\s+/).filter(Boolean)) out[word] = { color: cs.color === root ? 'default' : cs.color, weight: cs.fontWeight, style: cs.fontStyle, deco: deco.trim(), bg };
    }
    return out;
  });

test('FK-114 colour two words: only they change; saved on click-away; a reload keeps them; the box keeps its size', async ({ page }) => {
  const errors = await open(page);
  const id = (await card(page, 0).getAttribute('data-match-id'))!;
  const empty = (await card(page, 0).boundingBox())!;
  await field(page, 0).click();
  await page.keyboard.type('fade the road dog tonight');
  // one line of text: the card is as tall as with an empty note
  expect((await card(page, 0).boundingBox())!.height).toBeCloseTo(empty.height, 1);
  // "road dog" = [9, 17)
  await select(page, 0, 9, 17);
  // the bar floats above the selection and is never in a copy
  await expect(page.getByTestId('style-bar')).toHaveAttribute('data-capture-exclude', 'true');
  await page.getByTestId('style-color-red').click();
  // click-away saves at once
  await page.getByTestId('slate-header').click();
  await expect(page.getByTestId('style-bar')).toHaveCount(0);
  const n = (await stored(page))[id];
  expect(n.pre).toBe('fade the road dog tonight');
  expect(n.fmt.pre).toEqual(['fade the ', ['road dog', { c: 'red' }], ' tonight']);
  const check = async () => {
    const w = await words(page, 0);
    expect(w.road!.color).toBe('rgb(255, 107, 107)');
    expect(w.dog!.color).toBe('rgb(255, 107, 107)');
    for (const x of ['fade', 'the', 'tonight']) expect(w[x]).toEqual({ color: 'default', weight: '400', style: 'normal', deco: '', bg: '' });
  };
  await check();
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await showNotes(page);
  await expect(field(page, 0)).toHaveText('fade the road dog tonight');
  await check();
  // the same match on "All matches" shows the same styled words
  await page.goto('/football/?view=slate');
  await showNotes(page);
  const same = page.locator(`[data-testid="slate-card"][data-match-id="${id}"] [data-testid="note-text"] span`);
  await expect(same).toHaveText('road dog');
  expect(await same.evaluate((e) => getComputedStyle(e).color)).toBe('rgb(255, 107, 107)');
  // a long note still stops at 5 lines and scrolls inside
  await field(page, 1).click();
  for (let k = 0; k < 9; k++) {
    await page.keyboard.type(`line ${k}`);
    await page.keyboard.press('Enter');
  }
  const grow = card(page, 1).locator('.fk-gnote-grow');
  expect(await grow.evaluate((e) => e.scrollHeight > e.clientHeight + 10)).toBe(true);
  expect(await grow.evaluate((e) => e.getBoundingClientRect().height <= parseFloat(getComputedStyle(e).maxHeight) + 1)).toBe(true);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  expect(errors).toEqual([]);
});

test('FK-114 each button: bold, italic, underline, strikethrough, highlight, every colour; typing on keeps the text whole', async ({ page }) => {
  const errors = await open(page);
  const id = (await card(page, 1).getAttribute('data-match-id'))!;
  await field(page, 1).click();
  const text = 'aa bb cc dd ee ff gg hh ii jj kk';
  await page.keyboard.type(text);
  const plan: [string, number][] = [['bold', 0], ['italic', 3], ['underline', 6], ['strike', 9], ['highlight', 12], ['color-white', 15], ['color-red', 18], ['color-yellow', 21], ['color-green', 24], ['color-blue', 27], ['color-grey', 30]];
  for (const [btn, at] of plan) {
    await select(page, 1, at, at + 2);
    await page.getByTestId(`style-${btn}`).click();
  }
  const w = await words(page, 1);
  expect(w.aa!.weight).toBe('700');
  expect(w.bb!.style).toBe('italic');
  expect(w.cc!.deco).toContain('underline');
  expect(w.dd!.deco).toContain('line-through');
  expect(w.ee!.bg).not.toBe('');
  expect([w.ff, w.gg, w.hh, w.ii, w.jj, w.kk].map((x) => x!.color)).toEqual(['rgb(255, 255, 255)', 'rgb(255, 107, 107)', 'rgb(255, 211, 77)', 'rgb(76, 217, 138)', 'rgb(90, 169, 255)', 'rgb(139, 147, 161)']);
  // a second click takes bold off again
  await select(page, 1, 0, 2);
  await expect(page.getByTestId('style-bold')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('style-bold').click();
  expect((await words(page, 1)).aa!.weight).toBe('400');
  // Enter adds a line; the text stays whole
  await field(page, 1).press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('next line');
  await page.getByTestId('slate-header').click();
  const n = (await stored(page))[id];
  expect(n.pre).toBe(`${text}\nnext line`);
  expect(n.fmt.pre.map((s: string | [string]) => (typeof s === 'string' ? s : s[0])).join('')).toBe(n.pre);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  expect(errors).toEqual([]);
});

test('FK-114 an old plain note opens unchanged; each space keeps its own styled text', async ({ page }) => {
  const errors = await open(page);
  const id = (await card(page, 0).getAttribute('data-match-id'))!;
  const old = { pre: 'line one\nline <b>two</b>', live: 'LIVE text', post: '', shown: 'pre' };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ [id]: old })] as const);
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await showNotes(page);
  await expect(field(page, 0)).toHaveText('line oneline <b>two</b>');
  expect(await field(page, 0).evaluate((e) => (e as HTMLElement).innerText)).toBe('line one\nline <b>two</b>');
  expect(await field(page, 0).locator('b').count()).toBe(0);
  // style a word in PRE, switch to LIVE: its own text, unstyled; back: still styled
  await select(page, 0, 0, 4);
  await page.getByTestId('style-italic').click();
  await page.getByTestId('slate-header').click();
  await card(page, 0).getByTestId('note-switch').click();
  await expect(field(page, 0)).toHaveText('LIVE text');
  expect(Object.values(await words(page, 0)).every((x) => x.style === 'normal')).toBe(true);
  await card(page, 0).getByTestId('note-switch').click();
  await card(page, 0).getByTestId('note-switch').click();
  // "line" is twice in the note: the first one, the styled one
  const first = field(page, 0).locator('span').first();
  await expect(first).toHaveText('line');
  expect(await first.evaluate((e) => getComputedStyle(e).fontStyle)).toBe('italic');
  const n = (await stored(page))[id];
  expect(n.live).toBe('LIVE text');
  expect(n.fmt.live).toBeUndefined();
  expect(n.fmt.pre[0]).toEqual(['line', { i: 1 }]);
  expect(n.pre).toBe(old.pre);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  expect(errors).toEqual([]);
});

test('FK-114 copy as image shows the colours', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  /** How many of the copied image's pixels are the note's green (#4cd98a). */
  const greens = async () => {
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
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i]! - 0x4c) < 8 && Math.abs(d[i + 1]! - 0xd9) < 8 && Math.abs(d[i + 2]! - 0x8a) < 8) n++;
      return n;
    });
  };
  await field(page, 0).click();
  await page.keyboard.type('GREEN words here');
  await page.getByTestId('slate-header').click();
  const plain = await greens();
  await select(page, 0, 0, 5);
  await page.getByTestId('style-color-green').click();
  await page.getByTestId('slate-header').click();
  expect(await greens()).toBeGreaterThan(plain + 200);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  expect(errors).toEqual([]);
});
