// FK-127 (calendarkit CK-72): the eyes mark on a Slate card is bigger (24 px tall, was 18) and starts a little higher,
// above the note box (football's spot sits right above PRE ⇄); the card, PRE ⇄ and the note box keep their places.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate');
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('notes-hide')).toHaveText('Hide all notes');
  return errors;
}
const geo = (page: Page, i: number) => page.getByTestId('slate-card').nth(i).evaluate((c) => {
  const r = (s: string) => { const b = (s ? c.querySelector(s)! : c).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, w: b.width, h: b.height }; };
  return { card: r(''), eyes: r('[data-testid="marks-spot"] .fk-mark-eyes'), spot: r('[data-testid="marks-spot"]'), pre: r('.fk-gnote-head'), note: r('[contenteditable], textarea, .fk-gnote-box, .fk-note-field') };
});

test('FK-127: the eyes are bigger and start above the note box; the card, PRE ⇄ and the note keep their places', async ({ page }) => {
  const errors = await open(page);
  const unset = await geo(page, 0);
  expect(unset.eyes.w).toBeGreaterThanOrEqual(22);
  expect(unset.eyes.h).toBe(24);
  // above the note box, and above PRE ⇄ (no overlap), inside the card
  expect(unset.eyes.top).toBeLessThan(unset.note.top - 4);
  expect(unset.spot.bottom).toBeLessThanOrEqual(unset.pre.top);
  expect(unset.spot.top).toBeGreaterThanOrEqual(unset.card.top);
  // set marks draw the eyes at the same size; the card's height is the same as a card whose eyes are unset
  await page.getByTestId('slate-card').nth(0).getByTestId('marks-spot').click();
  await page.getByTestId('marks-menu').getByTestId('mark-will-live').click();
  await page.keyboard.press('Escape');
  const set = await geo(page, 0);
  expect(set.eyes.h).toBe(24);
  expect(set.card.h).toBe(unset.card.h);
  expect(set.card.h).toBe((await geo(page, 1)).card.h);
  expect([set.pre.top, set.note.top]).toEqual([unset.pre.top, unset.note.top]);
  // the menu keeps its own 18 px eyes
  await page.getByTestId('slate-card').nth(0).getByTestId('marks-spot').click();
  expect(await page.getByTestId('marks-menu').locator('.fk-mark-eyes').first().evaluate((e) => e.getBoundingClientRect().height)).toBe(18);
  // clean up the throwaway mark
  await page.getByTestId('marks-menu').getByTestId('mark-will-live').click();
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
