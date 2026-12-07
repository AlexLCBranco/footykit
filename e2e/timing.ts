// Click-to-screen timings for the speed tests (nav.spec.ts, wc-quality.spec.ts).
// One click's time swings 2–3× on the same code with the computer's state (measured 2026-12-07 on the World Cup 2026
// Bracket → Groups click: 59–145 ms in a row, 43–49 ms once the processor was awake), so a single click against a
// 100 ms limit fails at random. Each click is timed three times and the fastest counts (owner, 2026-12-07): the
// fastest is the closest to what the app itself costs. A slowdown in the app raises all three.
import type { Page } from '@playwright/test';

/** ms from a click on `click` to the frame after at least `count` elements match `done`. */
export const timed = (page: Page, click: string, done: string, count = 1) => page.evaluate(async ({ click, done, count }) => {
  const t0 = performance.now();
  (document.querySelector(click) as HTMLElement).click();
  while (document.querySelectorAll(done).length < count) await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => requestAnimationFrame(r));
  return performance.now() - t0;
}, { click, done, count });

export const TRIES = 3;

/** The fastest of three timings of the same click. `back` puts the page back where the click starts from; it runs
 * between tries, never after the last one, so the page ends where one click leaves it. `count(i)` is how many `done`
 * elements try `i` (from 0) waits for, for a click that adds one each time. */
export async function fastest(page: Page, click: string, done: string, back: () => Promise<unknown>, count: (i: number) => number = () => 1): Promise<number> {
  const times: number[] = [];
  for (let i = 0; i < TRIES; i++) {
    if (i) await back();
    times.push(await timed(page, click, done, count(i)));
  }
  return Math.min(...times);
}
