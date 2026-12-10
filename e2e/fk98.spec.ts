// FK-98: the Slate's notes bar (calendarkit's): "Notes · Switch all: PRE LIVE POST · Show notes / Hide all notes",
// above the cards on every Slate inside footykit. Same setup as nav.spec.ts.
import { expect, test, type Page } from '@playwright/test';
import { section } from './menu';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
const slots = (page: Page, comp?: string) => page.locator(`[data-testid="slate-card"]${comp ? `[data-comp="${comp}"]` : ''} [data-testid="note-slot"]`).evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.slot));
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk:notes:v1') ?? '{}') as Record<string, { pre: string; live: string; post: string; shown: string }>);

test('FK-98: the bar is above the cards on every Slate, with calendarkit\'s words; the notes are hidden when the page opens', async ({ page }) => {
  const errors = await open(page);
  for (const [name, search, cards] of [['All matches', '?view=slate', 20], ['a league', '?view=slate&comp=eng.1', 7], ['a cup', '?view=slate&comp=uefa.champions', 0], ['My Slate', '?view=slate&mine=1', 0]] as const) {
    await page.goto(`/football/${search}`);
    const bar = page.getByTestId('notes-tools');
    await expect(bar, name).toBeVisible();
    // FK-111: the day picker leads the bar
    await expect(bar.getByTestId('day-picker'), name).toBeVisible();
    await expect(bar, name).toContainText('NotesSwitch all:PRELIVEPOSTShow notes');
    await expect(page.getByTestId('slate-card'), name).toHaveCount(cards);
    // hidden at first: no note box, "Show notes", and Switch all is off
    await expect(page.getByTestId('note-text'), name).toHaveCount(0);
    await expect(bar.getByTestId('notes-hide'), name).toHaveAttribute('aria-pressed', 'true');
    for (const s of ['pre', 'live', 'post']) await expect(bar.getByTestId(`notes-all-${s}`), name).toBeDisabled();
    // above the cards (or the "no matches" words), under the header; the header is as tall as ever
    const b = (await bar.boundingBox())!, head = (await page.getByTestId('top-bar').boundingBox())!;
    const below = (await page.locator('[data-testid="slate"], [data-testid="no-matches"]').first().boundingBox())!;
    expect(b.y, name).toBeGreaterThanOrEqual(head.y + head.height);
    expect(b.y + b.height, name).toBeLessThanOrEqual(below.y + 1);
    expect(Math.round(head.height), name).toBe(92);
    // shown: Switch all works only on a day with matches
    await bar.getByTestId('notes-hide').click();
    await expect(bar.getByTestId('notes-hide'), name).toHaveText('Hide all notes');
    await expect(bar.getByTestId('notes-hide'), name).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('note-text'), name).toHaveCount(cards);
    for (const s of ['pre', 'live', 'post']) {
      if (cards) await expect(bar.getByTestId(`notes-all-${s}`), name).toBeEnabled();
      else await expect(bar.getByTestId(`notes-all-${s}`), name).toBeDisabled();
    }
  }
  // not on the day list, and not in the header
  await page.goto('/football/');
  await expect(page.getByTestId('notes-tools')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('FK-98: Switch all to LIVE on one Slate: every card there, seen on the other Slates and after a reload; no text is lost; hide and show', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  const bar = page.getByTestId('notes-tools');
  await bar.getByTestId('notes-hide').click();
  const first = page.getByTestId('slate-card').first();
  const id = (await first.getAttribute('data-match-id'))!;
  await first.getByTestId('note-text').fill('typed before the match');
  expect(await slots(page)).toEqual(Array(7).fill('pre'));

  await bar.getByTestId('notes-all-live').click();
  expect(await slots(page)).toEqual(Array(7).fill('live'));
  await expect(first.getByTestId('note-text')).toHaveValue(''); // the LIVE note is empty; the PRE text is kept
  // saved at once: all 7, the typed text with them
  const s = await stored(page);
  expect(Object.values(s).filter((n) => n.shown === 'live')).toHaveLength(7);
  expect(s[id]).toEqual({ pre: 'typed before the match', live: '', post: '', shown: 'live' });
  // only that day: the league's next day is still on PRE
  await page.getByLabel('Next').click();
  expect(await slots(page)).toEqual(Array(2).fill('pre'));

  // "All matches" (the notes stay shown while you move around): the 7 Premier League cards are on LIVE, the other 13 on PRE
  await section(page, 'slate');
  await page.getByLabel('Pick a date').fill('2026-11-21');
  await expect(page.getByTestId('slate-card')).toHaveCount(20);
  expect(await slots(page, 'eng.1')).toEqual(Array(7).fill('live'));
  expect((await slots(page)).filter((x) => x === 'pre')).toHaveLength(13);

  // after a reload: hidden again (never remembered), and the switch is still there once shown
  await page.reload();
  await expect(page.getByTestId('note-text')).toHaveCount(0);
  await expect(bar.getByTestId('notes-hide')).toHaveText('Show notes');
  await bar.getByTestId('notes-hide').click();
  expect(await slots(page, 'eng.1')).toEqual(Array(7).fill('live'));

  // POST for the whole day from "All matches", then back to PRE: the text typed at the start is there
  await bar.getByTestId('notes-all-post').click();
  expect(await slots(page)).toEqual(Array(20).fill('post'));
  await bar.getByTestId('notes-all-pre').click();
  expect(await slots(page)).toEqual(Array(20).fill('pre'));
  await expect(page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`).getByTestId('note-text')).toHaveValue('typed before the match');
  // a card's own switch still works on its own
  await page.getByTestId('slate-card').nth(3).getByTestId('note-switch').click();
  expect((await slots(page)).filter((x) => x === 'live')).toHaveLength(1);

  // hide: the boxes go, the notes stay; Switch all is off while hidden
  await bar.getByTestId('notes-hide').click();
  await expect(page.getByTestId('note-text')).toHaveCount(0);
  await expect(bar.getByTestId('notes-all-live')).toBeDisabled();
  expect((await stored(page))[id]!.pre).toBe('typed before the match');
  await bar.getByTestId('notes-hide').click();
  await expect(page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`).getByTestId('note-text')).toHaveValue('typed before the match');

  await page.evaluate(() => localStorage.removeItem('fk:notes:v1'));
  expect(errors).toEqual([]);
});

test('FK-98: the bar is never in a copy of the Slate', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page, '?view=slate&comp=eng.1');
  const bar = page.getByTestId('notes-tools');
  // a copy takes the grid of cards: the bar is outside it, and marked to be left out of any capture
  expect(await page.evaluate(() => document.querySelector('.fk-capture .fk-slate')!.contains(document.querySelector('[data-testid="notes-tools"]')))).toBe(false);
  await expect(bar).toHaveAttribute('data-capture-exclude', 'true');
  // the copied image is exactly the cards' grid (7 cards in 3 columns), with no row added for the bar: same size with the bar's buttons used or not
  const copy = async () => {
    await page.getByTestId('copy').first().click();
    await expect(page.getByTestId('copy').first()).toBeEnabled();
    return page.evaluate(async () => {
      const items = await navigator.clipboard.read();
      const blob = await items[0]!.getType('image/png');
      const bmp = await createImageBitmap(blob);
      return `${bmp.width}x${bmp.height}`;
    });
  };
  const hidden = await copy();
  expect(hidden).toMatch(/^\d+x\d+$/);
  await bar.getByTestId('notes-hide').click();
  await bar.getByTestId('notes-all-live').click();
  await bar.getByTestId('notes-hide').click();
  expect(await copy()).toBe(hidden);
  await page.evaluate(() => localStorage.removeItem('fk:notes:v1'));
  expect(errors).toEqual([]);
});
