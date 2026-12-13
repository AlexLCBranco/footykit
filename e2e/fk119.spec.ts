// FK-119 (gauntlet GT-41): the style bar must stay just over the selected words while the selection grows. Before the
// fix, the bar measured its own box while still placed (and scaled) by the last change, so from the second change on
// it landed by the difference (at the Slate's corner in a scaled host). Host set up as in fk118.spec.ts.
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

/** Types into the first note, then selects from letter 5 to 6, 7, … 12, one change at a time; after each change the bar must sit just over the words, inside the window. */
async function growSelection(page: Page) {
  const field = page.getByTestId('note-text').first();
  await field.click();
  await page.keyboard.type('fade the road dog');
  const bar = page.getByTestId('style-bar');
  for (let end = 6; end <= 12; end++) {
    await field.evaluate((el, end) => {
      const t = el.firstChild!;
      const r = document.createRange();
      r.setStart(t, 5);
      r.setEnd(t, end);
      (el as HTMLElement).focus();
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(r);
    }, end);
    await expect(bar).toBeVisible();
    await expect(bar).not.toHaveCSS('visibility', 'hidden');
    // the selectionchange event and the layout effect after it have run
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const { b, s, vw, vh } = await page.evaluate(() => {
      const x = (r: DOMRect) => ({ x: r.x, y: r.y, right: r.right, bottom: r.bottom });
      return { b: x(document.querySelector('[data-testid="style-bar"]')!.getBoundingClientRect()), s: x(document.getSelection()!.getRangeAt(0).getBoundingClientRect()), vw: innerWidth, vh: innerHeight };
    });
    const at = `selection to letter ${end}`;
    expect(b.x, at).toBeGreaterThanOrEqual(0);
    expect(b.y, at).toBeGreaterThanOrEqual(0);
    expect(b.right, at).toBeLessThanOrEqual(vw);
    expect(b.bottom, at).toBeLessThanOrEqual(vh);
    expect(Math.min(Math.abs(s.y - b.bottom), Math.abs(b.y - s.bottom)), `${at}: just over or under the words`).toBeLessThan(10);
    expect(Math.abs(b.x - s.x), `${at}: left edge on the words`).toBeLessThan(3);
  }
}

test('in a scaled host with --slate-pop-scale, the bar stays over the words as the selection grows', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const errors = await kitSlate(page, 'transform:scale(0.5);transform-origin:0 0;margin:40px 0 0 60px;--slate-pop-scale:0.5');
  await growSelection(page);
  expect(errors).toEqual([]);
});

test('in a scaled host without --slate-pop-scale, the bar stays over the words as the selection grows', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const errors = await kitSlate(page, 'transform:scale(0.75);transform-origin:0 0;margin:30px 0 0 20px');
  await growSelection(page);
  expect(errors).toEqual([]);
});

test('on the Slate page, the bar stays over the words as the selection grows', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate&comp=eng.1');
  await expect(page.getByTestId('footy')).toBeVisible();
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('notes-hide')).toHaveText('Hide all notes');
  await growSelection(page);
});
