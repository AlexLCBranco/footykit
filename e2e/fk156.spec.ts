// FK-156 (calendarkit CK-182, CK-196): a note for the whole day, one thin line between the Slate's header line and the first
// cards: there while the notes are shown, on that day only, back after a reload, on the Notes page, in the export and in
// the whole day's picture.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const DAY = '2026-11-21';
const KEY = 'fk:notes:days:v1';
async function open(page: Page, search = '?view=slate') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}
const line = (page: Page) => page.getByTestId('day-note');
const field = (page: Page) => page.getByTestId('day-note-text');
const toggle = (page: Page) => page.getByTestId('notes-hide').click();
const saved = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Record<string, { text: string }>, KEY);
const shot = (page: Page, name: string) => page.screenshot({ path: `test-output/fk156/${name}.png` });

test('typed, saved, on that day only, back after a reload; shown and hidden with the notes; the same on a league\'s Slate', async ({ page }) => {
  const errors = await open(page);
  await expect(line(page)).toHaveCount(0);
  await toggle(page);
  await expect(line(page)).toHaveAttribute('data-empty', '');
  await field(page).click();
  await page.keyboard.type('Big day: twenty matches');
  await expect.poll(async () => (await saved(page))[DAY]?.text).toBe('Big day: twenty matches');
  await page.keyboard.press('Escape');
  await page.getByLabel('Next').click();
  await expect(line(page)).toHaveAttribute('data-day', '2026-11-22');
  await expect(field(page)).toHaveText('');
  await page.getByLabel('Previous').click();
  await expect(field(page)).toHaveText('Big day: twenty matches');
  await page.reload();
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  await expect(line(page)).toHaveCount(0);
  await toggle(page);
  await expect(field(page)).toHaveText('Big day: twenty matches');
  await toggle(page);
  await expect(line(page)).toHaveCount(0);
  // another Slate of that day, and one without a match
  for (const [search, cards] of [['?view=slate&comp=eng.1', 7], ['?view=slate&mine=1', 0]] as const) {
    await page.goto(`/football/${search}`);
    await toggle(page);
    await expect(page.getByTestId('slate-card')).toHaveCount(cards);
    await expect(field(page)).toHaveText('Big day: twenty matches');
    await shot(page, `cards-${cards}`);
  }
  expect(errors).toEqual([]);
});

test('@size: as wide as the header line, one line high; it grows while typed in, then is one line again with the rest in its hover; the cards keep their size', async ({ page }) => {
  await open(page);
  await toggle(page);
  const rect = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
  const [head, note, card] = [await rect('.fk-slate-header'), await rect('.fk-daynote'), await rect('.fk-card')];
  expect([note.x, note.width]).toEqual([head.x, head.width]);
  expect(note.y).toBeGreaterThanOrEqual(head.y + head.height);
  expect(card.y).toBeGreaterThanOrEqual(note.y + note.height);
  expect(note.height).toBe(28);
  expect(await line(page).locator('.fk-daynote-grow').evaluate((e) => getComputedStyle(e, '::before').content)).toBe('"Note for the whole day…"');
  await shot(page, 'empty');
  await field(page).click();
  const heights: number[] = [];
  for (let i = 1; i <= 14; i++) {
    await page.keyboard.type(`line ${i}`);
    heights.push(Math.round((await rect('.fk-daynote')).height));
    if (i < 14) await page.keyboard.press('Enter');
  }
  expect(heights[0]).toBe(28);
  for (let i = 1; i < 12; i++) expect(heights[i]).toBe(28 + 20 * i);
  expect(heights.slice(12)).toEqual([heights[11], heights[11]]); // then it scrolls inside
  await shot(page, 'typing');
  await field(page).blur();
  expect((await rect('.fk-daynote')).height).toBe(28);
  expect(await field(page).evaluate((e) => e.scrollTop)).toBe(0);
  await page.mouse.move(5, 5);
  await field(page).hover();
  await expect(line(page).locator('.fk-daynote-grow')).toHaveAttribute('title', /line 14$/);
  await shot(page, 'left');
  // a text that fits has no hover
  await field(page).fill('short');
  await field(page).blur();
  await page.mouse.move(5, 5);
  await field(page).hover();
  await expect(line(page).locator('.fk-daynote-grow')).not.toHaveAttribute('title');
  expect(await rect('.fk-card')).toEqual(card);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the whole day\'s picture has all its words; none without words, and with the notes hidden', async ({ page }) => {
  await open(page);
  const height = async (name: string) => {
    await page.getByTestId('share-button').click();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('save-view').click()]);
    await file.saveAs(`test-output/fk156/${name}.png`);
    await page.keyboard.press('Escape');
    return readFileSync(`test-output/fk156/${name}.png`).readUInt32BE(20) / 4; // the PNG's own height, at 4x
  };
  const hidden = await height('picture-hidden');
  await toggle(page);
  const empty = await height('picture-empty');
  await field(page).fill('One\nTwo\nThree');
  await field(page).blur();
  const full = await height('picture-note');
  expect(full - empty).toBeGreaterThan(60);
  expect(full - empty).toBeLessThan(85);
  await expect(line(page)).toHaveClass('fk-daynote'); // the page is as it was
  await toggle(page);
  expect(await height('picture-hidden-2')).toBe(hidden);
});

test('the Notes page: under its day, before its matches; changed there; its date opens that Slate with the note on show; in the export', async ({ page }) => {
  const errors = await open(page);
  const id = (await page.getByTestId('slate-card').first().getAttribute('data-game-id'))!;
  await page.evaluate(([k, d, m]) => {
    localStorage.setItem(k!, JSON.stringify({ [d!]: { text: 'Twenty matches, two derbies' } }));
    localStorage.setItem('fk:notes:v1', JSON.stringify({ [m!]: { pre: 'a match', live: '', post: '', shown: 'pre' } }));
  }, [KEY, DAY, id]);
  await page.goto('/football/?view=notes');
  await expect(page.getByTestId('notes-count')).toHaveText('1 match and 1 day with notes');
  expect(await page.getByTestId('notes-list').locator('article').evaluateAll((l) => l.map((e) => e.getAttribute('data-testid')))).toEqual(['notes-day-card', 'notes-card']);
  const day = page.getByTestId('notes-day-card');
  await expect(day.getByTestId('notes-line')).toHaveText('The whole day');
  const box = await day.boundingBox();
  await day.getByTestId('notes-words').click();
  await page.keyboard.type('!');
  expect(await day.boundingBox()).toEqual(box);
  await page.keyboard.press('Escape');
  await expect(day.getByTestId('notes-words')).toHaveText('Twenty matches, two derbies!');
  expect((await saved(page))[DAY]?.text).toBe('Twenty matches, two derbies!');
  await shot(page, 'notes-page');

  await page.getByTestId('options-button').click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('notes-export').click()]);
  await expect(page.getByTestId('notes-message')).toHaveText('Saved the notes of 1 match and 1 day in a file.');
  const buffer = readFileSync((await file.path())!);
  expect(JSON.parse(buffer.toString()).days).toEqual({ [DAY]: { text: 'Twenty matches, two derbies!' } });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId('notes-empty')).toBeVisible();
  await page.getByTestId('options-button').click();
  await page.getByTestId('notes-file').setInputFiles({ name: 'n.json', mimeType: 'application/json', buffer });
  await expect(page.getByTestId('notes-message')).toHaveText('Added the notes of 1 match and 1 day.');
  await page.keyboard.press('Escape');

  await day.getByTestId('notes-day-link').click();
  await expect(line(page)).toHaveAttribute('data-day', DAY);
  await expect(field(page)).toHaveText('Twenty matches, two derbies!');
  expect(errors).toEqual([]);
});

test('a picture of a few matches is about those matches: the day\'s note is not in it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  const ids = await page.getByTestId('slate-card').evaluateAll((l) => l.slice(0, 2).map((e) => e.getAttribute('data-game-id')));
  await page.goto(`/football/?view=slate&day=${DAY}&games=${ids.join(',')}`);
  await toggle(page);
  const height = async () => {
    const copy = page.getByTestId('selection-bar').getByTestId('copy');
    await copy.click();
    await expect(copy).toHaveText('✓', { timeout: 20_000 });
    await expect(copy).not.toHaveText('✓');
    return page.evaluate(async () => (await createImageBitmap(await (await navigator.clipboard.read())[0]!.getType('image/png'))).height);
  };
  const without = await height();
  await page.evaluate(([k, d]) => { localStorage.setItem(k!, JSON.stringify({ [d!]: { text: 'One\nTwo\nThree' } })); }, [KEY, DAY]);
  await page.goto(`/football/?view=slate&day=${DAY}&games=${ids.join(',')}`);
  await toggle(page);
  await expect(field(page)).toContainText('Three');
  expect(await height()).toBe(without);
});
