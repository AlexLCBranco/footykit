// FK-155: the Notes page (every match with a note, its filters) and the N on a match with a note, wherever it is drawn.
import { expect, test, type Locator, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const NOTES = 'fk:notes:v1';
type Note = { pre?: string; live?: string; post?: string };
async function open(page: Page, search: string, notes?: Record<string, Note>) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(([n, key, json]) => {
    (window as { __FK_NOW__?: string }).__FK_NOW__ = n;
    if (json && !localStorage.getItem(key!)) localStorage.setItem(key!, json);
  }, [NOW, NOTES, notes && JSON.stringify(Object.fromEntries(Object.entries(notes).map(([id, n]) => [id, { pre: '', live: '', post: '', ...n }])))] as const);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
interface M { id: string; t: string; h: string; a: string; c: string; st: string }
const matches = async (page: Page) => ((await (await page.request.get('/football/data/snapshot.json')).json()) as { matches: M[] }).matches;
const mark = (page: Page | Locator, id: string) => page.locator(`[data-testid="note-mark"][data-note="${id}"]`);
const shot = (page: Page, name: string) => page.screenshot({ path: `test-output/fk155/${name}.png` });
const noSideScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

test('a note written on the Slate: its N once the notes are hidden, the Notes page, and the club\'s calendar', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=eng.1');
  const card = page.getByTestId('slate-card').first();
  const id = (await card.getAttribute('data-game-id'))!;
  const m = (await matches(page)).find((x) => x.id === id)!;
  const high = (await card.boundingBox())!.height;
  await expect(page.getByTestId('note-mark')).toHaveCount(0);
  await page.getByTestId('notes-hide').click();
  await card.locator('[contenteditable], textarea').first().click();
  await page.keyboard.type('Watch the left back');
  await expect(mark(page, id)).toHaveCount(0); // the note itself is on screen
  await page.getByTestId('notes-hide').click();
  await expect(mark(card, id)).toBeVisible();
  expect((await card.boundingBox())!.height).toBe(high);
  await shot(page, 'slate');

  await page.locator('[data-testid="sub-item"][data-value="notes"]').click();
  await expect(page.getByTestId('notes-card')).toHaveCount(1);
  await expect(page.getByTestId('notes-card')).toHaveAttribute('data-match', id);
  await expect(page.getByTestId('notes-words')).toHaveText('Watch the left back');
  await expect(page.getByTestId('notes-count')).toHaveText('1 match with notes');

  await page.goto(`/football/?view=cal&team=${m.h}&span=month`);
  await expect(mark(page, id).first()).toBeVisible();
  await shot(page, 'calendar');
  await noSideScroll(page);
  expect(errors).toEqual([]);
});

test('no notes yet: the page says how to write one', async ({ page }) => {
  await open(page, '?view=notes');
  await expect(page.getByTestId('notes-empty')).toContainText('You have no notes yet');
  await shot(page, 'empty');
  await page.getByTestId('notes-to-slate').click();
  await expect(page.getByTestId('slate')).toBeVisible();
});

test('the Notes page: newest first, the filters, the search, words changed in place, a click opens the day', async ({ page }) => {
  await open(page, '?view=clubs');
  const all = (await matches(page)).sort((a, b) => a.t.localeCompare(b.t));
  const post = all.filter((m) => m.st === 'post');
  const eng = post.find((m) => m.c === 'eng.1')!, bra = post.findLast((m) => m.c === 'bra.1')!, next = all.findLast((m) => m.c === 'eng.1')!;
  const context = await page.context().browser()!.newContext({ viewport: { width: 1920, height: 911 }, timezoneId: 'America/Sao_Paulo' });
  page = await context.newPage();
  const errors = await open(page, '?view=notes', { [eng.id]: { pre: 'Strong left side', post: 'Lost the ball a lot' }, [bra.id]: { live: 'Pressing high' }, [next.id]: { pre: 'The left again' }, '999999999': { pre: 'old' } });
  const cards = page.getByTestId('notes-card');
  const ids = () => cards.evaluateAll((l) => l.map((e) => e.getAttribute('data-match')));
  await expect.poll(ids).toEqual([next.id, bra.id, eng.id]);
  await expect(page.getByTestId('notes-gone')).toContainText('1 more note is on an old match that');
  await shot(page, 'notes');
  await noSideScroll(page);
  await page.getByTestId('notes-comp').selectOption('bra.1');
  await expect.poll(ids).toEqual([bra.id]);
  await expect(page.getByTestId('notes-count')).toHaveText('1 of 3 matches with notes');
  await page.getByTestId('notes-clear').click();
  await page.getByTestId('notes-team').selectOption(eng.h);
  await expect.poll(ids).toContain(eng.id);
  await page.getByTestId('notes-clear').click();
  await page.getByTestId('notes-filters').getByTestId('notes-slot').getByText('POST', { exact: true }).click();
  await expect.poll(ids).toEqual([eng.id]);
  await expect(page.getByTestId('notes-words')).toHaveText('Lost the ball a lot');
  await page.getByTestId('notes-clear').click();
  await page.getByTestId('notes-search').fill('LEFT');
  await expect.poll(ids).toEqual([next.id, eng.id]);
  await expect(page.getByTestId('notes-hit')).toHaveText(['left', 'left']);
  await shot(page, 'search');
  await page.getByTestId('notes-search').fill('zzz');
  await expect(page.getByTestId('notes-none')).toBeVisible();
  await page.getByTestId('notes-clear').click();

  // changed in place, nothing moves, kept after a reload
  const card = page.locator(`[data-testid="notes-card"][data-match="${bra.id}"]`);
  const box = await card.boundingBox();
  await card.getByTestId('notes-words').click();
  await page.keyboard.type(' all game');
  expect(await card.boundingBox()).toEqual(box);
  await page.keyboard.press('Escape');
  await expect(card.getByTestId('notes-words')).toHaveText('Pressing high all game');
  await page.reload();
  await expect(card.getByTestId('notes-words')).toHaveText('Pressing high all game');

  // your own words are never in a picture from here
  await page.getByTestId('share-button').click();
  await expect(page.getByTestId('copy-view')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await card.getByTestId('notes-day-link').click();
  await expect(page.getByTestId('slate')).toBeVisible();
  await expect(page.locator(`[data-testid="slate-card"][data-game-id="${bra.id}"]`)).toBeInViewport();
  await page.goBack();
  await expect(cards).toHaveCount(3);
  await context.close();
  expect(errors).toEqual([]);
});

test('the N on every other page: nothing grows; it can be turned off', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const errors = await open(page, '?view=clubs');
  const all = (await matches(page)).sort((a, b) => a.t.localeCompare(b.t));
  const near = all.filter((m) => m.t < '2026-12-05' && m.t > '2026-11-08');
  const notes = Object.fromEntries(near.map((m, i) => [m.id, i % 2 ? { pre: 'a', post: 'b' } : { live: 'c' }]));
  const context = await browser.newContext({ viewport: { width: 1920, height: 911 }, timezoneId: 'America/Sao_Paulo' });
  const noted = await context.newPage();
  const noted2 = await open(noted, '?view=clubs', notes);
  const eng = near.find((m) => m.c === 'eng.1')!, ucl = near.find((m) => m.c === 'uefa.champions')!;
  const pages: [string, string, string][] = [
    ['day', `?view=day&day=2026-11-21`, '.fk-row-end > :not(.fk-note-mark)'],
    ['list', `?view=list&team=${eng.h}`, '.fk-row-end > :not(.fk-note-mark)'],
    ['month', `?view=cal&team=${eng.h}&span=month`, '.fk-cal-cell'],
    ['season', `?view=cal&team=${eng.h}&span=season`, '.fk-cal-cell'],
    ['compare', `?view=cal&team=${eng.h}&vs=${eng.a}`, '.fk-cal-cell'],
    ['grid', '?view=grid&league=eng.1', '.fk-grid-game'],
    ['table', '?view=table&league=eng.1', '.fk-usq'],
    ['ucl', '?view=ucl', '.fk-usq'],
  ];
  expect(ucl).toBeDefined();
  for (const [name, search, what] of pages) {
    const sizes: { n: number; list: number[][] }[] = [];
    for (const p of [page, noted]) {
      await p.goto(`/football/${search}`);
      await expect(p.locator(what).first(), name).toBeVisible();
      sizes.push(await p.evaluate((w) => ({ n: document.querySelectorAll('[data-testid="note-mark"]').length, list: [...document.querySelectorAll(w)].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((x) => Math.round(x)); }) }), what));
    }
    await noted.screenshot({ path: `test-output/fk155/on-${name}.png` });
    expect(sizes[0]!.n, name).toBe(0);
    expect(sizes[1]!.n, name).toBeGreaterThan(0);
    expect(sizes[1]!.list, name).toEqual(sizes[0]!.list);
    await noSideScroll(noted);
  }
  await noted.getByTestId('options-button').click();
  await noted.screenshot({ path: 'test-output/fk155/options.png' });
  await noted.getByTestId('note-marks-switch').uncheck();
  await expect(noted.getByTestId('note-mark')).toHaveCount(0);
  await noted.reload();
  await expect(noted.locator('.fk-usq').first()).toBeVisible();
  await expect(noted.getByTestId('note-mark')).toHaveCount(0);
  await context.close();
  expect([...errors, ...noted2]).toEqual([]);
});

test('pointing at the N shows the note; a click keeps it open to change it; a right-click writes a first one', async ({ page }) => {
  await open(page, '?view=clubs');
  const m = (await matches(page)).find((x) => x.c === 'eng.1' && x.t.startsWith('2026-11-21'))!;
  const context = await page.context().browser()!.newContext({ viewport: { width: 1920, height: 911 }, timezoneId: 'America/Sao_Paulo' });
  page = await context.newPage();
  const errors = await open(page, `?view=cal&team=${m.h}&span=month`, { [m.id]: { pre: 'Strong left side' } });
  const pop = page.getByTestId('note-pop');
  await mark(page, m.id).first().hover();
  await expect(pop).toContainText('Strong left side');
  await expect(pop).toContainText('before the match');
  await shot(page, 'hover');
  await page.mouse.move(5, 500);
  await expect(pop).toHaveCount(0);
  const url = page.url();
  await mark(page, m.id).first().click();
  await expect(pop).toHaveAttribute('data-pinned', 'true');
  expect(page.url()).toBe(url); // the cell's own click did not happen
  await pop.getByTestId('note-pop-add-post').click();
  await page.keyboard.type('He was great');
  await shot(page, 'pinned');
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await expect(mark(page, m.id).first()).toHaveAttribute('data-filled', 'pre post');
  await mark(page, m.id).first().click();
  await pop.getByTestId('note-pop-all').click();
  await expect(page.getByTestId('notes-words')).toHaveText(['Strong left side', 'He was great']);
  await expect(pop).toHaveCount(0);

  // a first note, from the right-click menu
  await page.goto('/football/?view=slate&comp=eng.1');
  const card = page.getByTestId('slate-card').filter({ hasNot: page.getByTestId('note-mark') }).first();
  const id = (await card.getAttribute('data-game-id'))!;
  await card.getByTestId('card-stadium').click({ button: 'right' });
  await page.getByTestId('rc-note').click();
  await expect(pop).toBeVisible();
  await page.keyboard.type('First words');
  await page.mouse.click(5, 600);
  await expect(pop).toHaveCount(0);
  await expect(mark(page, id)).toBeVisible();
  await page.reload();
  await expect(mark(page, id)).toBeVisible();
  await context.close();
  expect(errors).toEqual([]);
});
