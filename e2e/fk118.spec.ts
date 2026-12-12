// FK-118 (gauntlet GT-41): the whiteboard draws a Slate from the kit inside a scaled box (transform: scale()) and sets
// --slate-pop-scale; selecting words in a card's note must open the style bar (FK-114) just over them, fully inside the
// window, drawn at --slate-pop-scale. On the Slate page it stays where it was. Host set up as in fk117.spec.ts.
import { build } from 'esbuild';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const TZ = 'America/Sao_Paulo';

let hostScript: Promise<string> | undefined;
const host = () => (hostScript ??= build({
  stdin: {
    contents: `import * as react from 'react'; import * as jsxRuntime from 'react/jsx-runtime'; import * as reactDom from 'react-dom'; import { createRoot } from 'react-dom/client';
      globalThis.__footykitHost = { react, jsxRuntime, reactDom }; globalThis.__createRoot = createRoot;`,
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'iife', write: false, minify: true, define: { 'process.env.NODE_ENV': '"production"' },
}).then((r) => r.outputFiles[0]!.text));

interface Box { x: number; y: number; w: number; h: number; right: number; bottom: number }
interface Look { bar: Box; sel: Box; vw: number; vh: number }

/** A blank page with the kit, one day's Slate with notes drawn inside #box; `box` styles the box. */
async function kitSlate(page: Page, box: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/football/__blank.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><body style="margin:0;background:#0f1115"><div id="box" style="${box}"><div id="root"></div></div></body></html>` }));
  await page.goto('/football/__blank.html');
  await page.addScriptTag({ content: await host() });
  await page.evaluate(async ({ tz, now }) => {
    const manifest = await (await fetch('/football/slatekit/manifest.json', { cache: 'no-store' })).json() as { js: string; css: string };
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = manifest.css;
    document.head.append(link);
    await new Promise((ok, bad) => { link.onload = ok; link.onerror = bad; });
    const kit = await import(manifest.js);
    const data = await kit.loadFootyData(tz);
    const w = window as unknown as { __footykitHost: { react: { createElement: (...a: unknown[]) => unknown } }; __createRoot: (el: Element) => { render: (n: unknown) => void } };
    w.__createRoot(document.getElementById('root')!).render(w.__footykitHost.react.createElement(kit.SlateDay, { data, timeZone: tz, now: Date.parse(now), day: kit.slateDayOf(Date.parse(now)), notes: kit.localNotesStore() }));
  }, { tz: TZ, now: NOW });
  await expect(page.getByTestId('note-text').first()).toBeVisible();
  return errors;
}

/** Types into the n-th note, selects its second word, and returns the bar's drawn box and the selection's. */
async function selectWord(page: Page, n: number): Promise<Look> {
  const field = page.getByTestId('note-text').nth(n);
  await field.click();
  await page.keyboard.type('fade the road dog');
  await field.evaluate((el) => {
    const t = el.firstChild!;
    const r = document.createRange();
    r.setStart(t, 5);
    r.setEnd(t, 8);
    (el as HTMLElement).focus();
    document.getSelection()!.removeAllRanges();
    document.getSelection()!.addRange(r);
  });
  const bar = page.getByTestId('style-bar');
  await expect(bar).toBeVisible();
  await expect(bar).not.toHaveCSS('visibility', 'hidden');
  return page.evaluate(() => {
    const b = (r: DOMRect): Box => ({ x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom });
    return { bar: b(document.querySelector('[data-testid="style-bar"]')!.getBoundingClientRect()), sel: b(document.getSelection()!.getRangeAt(0).getBoundingClientRect()), vw: innerWidth, vh: innerHeight };
  });
}

/** Just over the selection (or just under it), its left edge on the selection's, fully inside the window. */
function overWords({ bar, sel, vw, vh }: Look) {
  expect(bar.x).toBeGreaterThanOrEqual(0);
  expect(bar.y).toBeGreaterThanOrEqual(0);
  expect(bar.right).toBeLessThanOrEqual(vw);
  expect(bar.bottom).toBeLessThanOrEqual(vh);
  const gap = Math.min(Math.abs(sel.y - bar.bottom), Math.abs(bar.y - sel.bottom));
  expect(gap, 'just over or under the words').toBeLessThan(10);
  expect(Math.abs(bar.x - sel.x), 'left edge on the words').toBeLessThan(3);
}

test('inside a box scaled to 0.5 with --slate-pop-scale 0.5 the bar is half size, just over the words, inside the window, and works', async ({ browser }) => {
  const plainPage = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const e1 = await kitSlate(plainPage, '');
  const plain = await selectWord(plainPage, 0);
  overWords(plain);
  // the box's corner not at 0,0 either: the offset must be counted
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const e2 = await kitSlate(page, 'transform:scale(0.5);transform-origin:0 0;margin:40px 0 0 60px;--slate-pop-scale:0.5');
  const half = await selectWord(page, 0);
  expect(Math.abs(half.bar.w / plain.bar.w - 0.5), 'half as wide').toBeLessThan(0.01);
  overWords(half);
  // a later card too (further from the box's corner)
  await page.getByTestId('note-text').nth(0).evaluate((el) => (el as HTMLElement).blur());
  overWords(await selectWord(page, 2));
  // a button in the scaled bar styles the selected words
  await page.getByTestId('style-bold').click();
  await expect(page.getByTestId('note-text').nth(2).locator('[style*="bold"], b, strong').first()).toHaveText('the');
  expect([...e1, ...e2]).toEqual([]);
});

test('only the box scaled (no --slate-pop-scale): the bar is drawn at full size just over the words', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const plain = await page.context().newPage();
  await plain.setViewportSize({ width: 1400, height: 900 });
  await kitSlate(plain, '');
  const full = await selectWord(plain, 0);
  const errors = await kitSlate(page, 'transform:scale(0.5);transform-origin:0 0');
  const look = await selectWord(page, 0);
  expect(Math.abs(look.bar.w - full.bar.w)).toBeLessThan(1);
  overWords(look);
  expect(errors).toEqual([]);
});

test('on the Slate page the bar is where it was: 6 px over the words, at their left edge', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate&comp=eng.1');
  await expect(page.getByTestId('footy')).toBeVisible();
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('notes-hide')).toHaveText('Hide all notes');
  const look = await selectWord(page, 0);
  // as before FK-118: top = words' top - 34 - 6, left = words' left (window coordinates, unscaled)
  expect(Math.abs(look.bar.y - (look.sel.y - 40))).toBeLessThan(0.5);
  expect(Math.abs(look.bar.x - look.sel.x)).toBeLessThan(0.5);
  expect(await page.getByTestId('style-bar').evaluate((e) => getComputedStyle(e).transform)).toBe('none');
});
