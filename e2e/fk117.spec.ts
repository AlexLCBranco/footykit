// FK-117 (gauntlet GT-41, calendarkit CK-67): the whiteboard draws a Slate from the kit inside a scaled box
// (transform: scale()) and sets --slate-pop-scale; a card's marks menu (FK-113) must still open next to its eyes, fully
// inside the window, drawn at --slate-pop-scale. Without them it is unchanged. With the host's layer
// (setSlatePopupLayer) the menu is drawn there. Run on the kit in a blank page, as the whiteboard loads it.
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
interface Look { menu: Box; eyes: Box; vw: number; vh: number; inLayer: boolean }

/** A blank page with the kit, one day's Slate with notes drawn inside #box; `box` styles the box, `layer` gives the host's layer. */
async function kitSlate(page: Page, box: string, layer = false) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/football/__blank.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><body style="margin:0;background:#0f1115"><div id="box" style="${box}"><div id="root"></div></div><div id="layer" style="position:fixed;inset:0;pointer-events:none;z-index:100"></div></body></html>` }));
  await page.goto('/football/__blank.html');
  await page.addScriptTag({ content: await host() });
  await page.evaluate(async ({ tz, now, layer }) => {
    const manifest = await (await fetch('/football/slatekit/manifest.json', { cache: 'no-store' })).json() as { js: string; css: string };
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = manifest.css;
    document.head.append(link);
    await new Promise((ok, bad) => { link.onload = ok; link.onerror = bad; });
    const kit = await import(manifest.js);
    const data = await kit.loadFootyData(tz);
    if (layer) {
      const l = document.getElementById('layer')!;
      l.style.pointerEvents = 'none';
      kit.setSlatePopupLayer(l);
    }
    const w = window as unknown as { __footykitHost: { react: { createElement: (...a: unknown[]) => unknown } }; __createRoot: (el: Element) => { render: (n: unknown) => void } };
    w.__createRoot(document.getElementById('root')!).render(w.__footykitHost.react.createElement(kit.SlateDay, { data, timeZone: tz, now: Date.parse(now), day: kit.slateDayOf(Date.parse(now)), notes: kit.localNotesStore() }));
  }, { tz: TZ, now: NOW, layer });
  await expect(page.getByTestId('marks-spot').first()).toBeVisible();
  return errors;
}

/** Opens the first card's marks menu; returns its drawn box and the eyes'. */
async function openMenu(page: Page): Promise<Look> {
  const spot = page.getByTestId('marks-spot').first();
  await spot.click();
  const menu = page.getByTestId('marks-menu');
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveCSS('visibility', 'hidden');
  return page.evaluate(() => {
    const b = (e: Element): Box => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
    const m = document.querySelector('[data-testid="marks-menu"]')!;
    return { menu: b(m), eyes: b(document.querySelector('[data-testid="marks-spot"]')!), vw: innerWidth, vh: innerHeight, inLayer: !!m.closest('#layer') };
  });
}

/** Next to the eyes: right edges together (or kept inside the window), just under or just over them. */
function besideEyes({ menu, eyes, vw, vh }: Look) {
  expect(menu.x).toBeGreaterThanOrEqual(0);
  expect(menu.y).toBeGreaterThanOrEqual(0);
  expect(menu.right).toBeLessThanOrEqual(vw);
  expect(menu.bottom).toBeLessThanOrEqual(vh);
  const gap = Math.min(Math.abs(menu.y - eyes.bottom), Math.abs(eyes.y - menu.bottom));
  expect(gap, 'just under or over the eyes').toBeLessThan(8);
  if (eyes.right <= vw - 4) expect(Math.abs(menu.right - eyes.right), 'right edges together').toBeLessThan(2);
}

test('inside a box scaled to 0.5 with --slate-pop-scale 0.5 the menu is half size, next to the eyes, inside the window', async ({ browser }) => {
  const plainPage = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const e1 = await kitSlate(plainPage, '');
  const plain = await openMenu(plainPage);
  besideEyes(plain);
  // the box's corner not at 0,0 either: the offset must be counted
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const e2 = await kitSlate(page, 'transform:scale(0.5);transform-origin:0 0;margin:40px 0 0 60px;--slate-pop-scale:0.5');
  const half = await openMenu(page);
  expect(Math.abs(half.menu.w / plain.menu.w - 0.5), 'half as wide').toBeLessThan(0.01);
  expect(Math.abs(half.menu.h / plain.menu.h - 0.5), 'half as tall').toBeLessThan(0.01);
  besideEyes(half);
  // Escape closes it; a click outside closes it; a scroll closes it
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('marks-menu')).toHaveCount(0);
  await openMenu(page);
  await page.mouse.click(5, 895);
  await expect(page.getByTestId('marks-menu')).toHaveCount(0);
  await openMenu(page);
  await page.evaluate(() => document.dispatchEvent(new Event('scroll')));
  await expect(page.getByTestId('marks-menu')).toHaveCount(0);
  // a mark set in the scaled menu is set
  await openMenu(page);
  await page.getByTestId('mark-one-bet').click();
  await expect(page.getByTestId('marks-spot').first()).toHaveAttribute('data-marks', /one-bet/);
  expect([...e1, ...e2]).toEqual([]);
});

test('only the box scaled (no --slate-pop-scale): the menu is drawn at full size next to the eyes', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const errors = await kitSlate(page, 'transform:scale(0.5);transform-origin:0 0');
  const look = await openMenu(page);
  expect(Math.round(look.menu.w)).toBe(254); // 236 + padding + border, as on the site
  besideEyes(look);
  expect(errors).toEqual([]);
});

test("with the host's layer the menu is drawn there, half size next to the eyes, and works", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const errors = await kitSlate(page, 'transform:scale(0.5);transform-origin:0 0;--slate-pop-scale:0.5', true);
  const look = await openMenu(page);
  expect(look.inLayer).toBe(true);
  expect(Math.abs(look.menu.w - 127)).toBeLessThan(1);
  besideEyes(look);
  await page.getByTestId('mark-one-bet').click();
  await expect(page.getByTestId('marks-spot').first()).toHaveAttribute('data-marks', /one-bet/);
  // the menu has its colours in the layer too
  expect(await page.getByTestId('marks-menu').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(23, 26, 33)');
  expect(errors).toEqual([]);
});
