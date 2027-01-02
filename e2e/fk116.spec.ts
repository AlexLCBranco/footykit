// FK-116 (gauntlet GT-39, calendarkit CK-66): a host draws a Slate small or big on its whiteboard and sets the CSS custom
// property --slate-pop-scale; every hover window of a football card (the streak, the season series, the competition,
// the game links, the team tags) is then drawn at that scale, still inside the browser's window and clear of the
// card. Without the property nothing changes. Run on the site's own Slate, the property set on the Slate by the test.
import { expect, test, type Locator, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate');
  await expect(page.getByTestId('footy')).toBeVisible();
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  return errors;
}
const setScale = (page: Page, s: number | null) => page.evaluate((s) => {
  const el = document.querySelector<HTMLElement>('[data-testid="slate"]')!;
  if (s === null) el.style.removeProperty('--slate-pop-scale'); else el.style.setProperty('--slate-pop-scale', String(s));
}, s);

/** Each window: what opens it (in the first card that has one) and the window. */
const WINDOWS: { name: string; anchor: (p: Page) => Locator; pop: string }[] = [
  { name: 'streak', anchor: (p) => p.getByTestId('slate').getByTestId('streak').first(), pop: 'streak-popup' },
  { name: 'season series', anchor: (p) => p.getByTestId('slate').getByTestId('series-chip').first(), pop: 'series-popup' },
  { name: 'game links', anchor: (p) => p.getByTestId('slate').getByTestId('game-menu').first(), pop: 'game-links-popup' },
  { name: 'team tags', anchor: (p) => p.getByTestId('slate').getByTestId('team-tags').first(), pop: 'tag-popup' },
];

/** Hovers `anchor`, returns the window's drawn box and the box of what was hovered; then moves away until it closes. */
async function hoverBox(page: Page, anchor: Locator, pop: string) {
  await anchor.scrollIntoViewIfNeeded();
  await anchor.hover();
  const w = page.getByTestId(pop);
  await expect(w).toBeVisible();
  const box = await w.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight, transform: getComputedStyle(e).transform }; });
  const at = (await anchor.boundingBox())!;
  await page.mouse.move(1, 1);
  await expect(w).toHaveCount(0);
  return { box, at };
}

test('every card window is half as wide and tall at 0.5, beside what was hovered, and unchanged without the property', async ({ page }) => {
  const errors = await open(page);
  for (const { name, anchor, pop } of WINDOWS) {
    await expect(anchor(page), name).toBeVisible();
    const plain = await hoverBox(page, anchor(page), pop);
    expect(plain.box.transform, `${name}: no scale without the property`).toBe('none');
    await setScale(page, 0.5);
    const half = await hoverBox(page, anchor(page), pop);
    expect(Math.abs(half.box.w / plain.box.w - 0.5), `${name}: half as wide`).toBeLessThan(0.01);
    expect(Math.abs(half.box.h / plain.box.h - 0.5), `${name}: half as tall`).toBeLessThan(0.01);
    // FK-165: placed by its drawn size too: just past the card and the one next to it, never over them
    const [x, y] = [Math.max(half.box.x - half.at.x - half.at.width, half.at.x - half.box.right), Math.max(half.box.y - half.at.y - half.at.height, half.at.y - half.box.bottom)];
    expect(Math.max(x, y), `${name}: not over the card`).toBeGreaterThan(10);
    expect(Math.max(y, 0), `${name}: near what was hovered`).toBeLessThan(250);
    await setScale(page, 1);
    const one = await hoverBox(page, anchor(page), pop);
    expect(one.box, `${name}: 1 is the same as no property`).toEqual(plain.box);
    await setScale(page, null);
    const again = await hoverBox(page, anchor(page), pop);
    expect(again.box, `${name}: unchanged without the property`).toEqual(plain.box);
  }
  expect(errors).toEqual([]);
});

test('a window drawn big near the window\'s edge stays fully inside it', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  const errors = await open(page);
  await setScale(page, 1.6);
  for (const { name, anchor, pop } of WINDOWS) {
    // what is hovered sits at the bottom right of the window: the window must go up and left
    const a = anchor(page);
    await a.evaluate((e) => {
      const r = e.getBoundingClientRect();
      scrollBy(0, r.bottom - (innerHeight - 30));
    });
    const { box } = await hoverBox(page, a, pop);
    expect(box.x, `${name}: left edge`).toBeGreaterThanOrEqual(0);
    expect(box.y, `${name}: top edge`).toBeGreaterThanOrEqual(0);
    expect(box.right, `${name}: right edge`).toBeLessThanOrEqual(box.vw);
    expect(box.bottom, `${name}: bottom edge`).toBeLessThanOrEqual(box.vh);
  }
  expect(errors).toEqual([]);
});
