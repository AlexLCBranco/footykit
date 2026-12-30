// FK-152: Share: a link that opens the same page in a fresh browser on another day, and a picture of the page.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { copyView } from './menu';

const NOW = '2026-11-21T15:00:00Z';
const LATER = '2026-12-02T15:00:00Z';
async function open(page: Page, url: string, now = NOW) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((n) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = n; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(url);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
const clip = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const image = (page: Page) => page.evaluate(async () => {
  const [item] = await navigator.clipboard.read();
  const bmp = await createImageBitmap(await item!.getType('image/png'));
  return { w: bmp.width, h: bmp.height };
});
async function copyLink(page: Page) {
  if ((await page.getByTestId('share-button').getAttribute('aria-expanded')) !== 'true') await page.getByTestId('share-button').click();
  await page.getByTestId('share-link').click();
  await expect(page.getByTestId('share-link')).toHaveText('Copied ✓');
  return clip(page);
}
/** The link in a browser of its own (nothing stored), eleven days later. */
async function fresh(browser: Browser, url: string) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 911 } });
  const page = await context.newPage();
  await open(page, url, LATER);
  return { page, close: () => context.close() };
}
test.beforeEach(({ context }) => context.grantPermissions(['clipboard-read', 'clipboard-write']));

const VIEWS: [string, string, (page: Page) => Promise<void>][] = [
  ['a Slate day', '?view=slate', async (p) => { await p.getByRole('button', { name: 'Previous', exact: true }).click(); }],
  ['a league\'s Slate', '?view=slate&comp=eng.1', async () => {}],
  ['a club\'s calendar, a month back', '?view=cal&team=359&span=month', async (p) => { await p.locator('.fk-side-arrow').first().click(); }],
  ['a league table by away games', '?view=table&league=esp.1&by=away', async () => {}],
  ['the day list', '?', async () => {}],
  ['a league\'s Calendar', '?view=league&comp=ita.1&mode=cal', async () => {}],
  ['a league\'s round', '?view=rounds&league=eng.1', async () => {}],
];
for (const [name, search, act] of VIEWS) {
  test(`the link of ${name} opens the same view in a fresh browser, days later`, async ({ page, browser }) => {
    const errors = await open(page, `/football/${search}`);
    const before = page.url();
    await act(page);
    if (name.includes('back') || name === 'a Slate day') await expect(page).not.toHaveURL(before);
    const heading = (p: Page) => p.locator('.fk-capture').locator('h2, [data-testid="slate-header"], [data-testid="team-period"]').first().innerText();
    const url = await copyLink(page);
    expect(url).not.toContain('date=');
    const f = await fresh(browser, url);
    // the address the app writes says what is on screen (a round's is written with its number)
    if (name !== 'a league\'s round') expect(new URL(f.page.url()).search).toBe(new URL(page.url()).search);
    await expect.poll(() => heading(f.page)).toBe(await heading(page));
    await f.close();
    expect(errors).toEqual([]);
  });
}

test('the picture: copied, saved as a file, with the site\'s name under it when switched on', async ({ page }) => {
  const errors = await open(page, '/football/?view=table&league=eng.1');
  await expect(page.getByTestId('league-row').first()).toBeVisible();
  await copyView(page);
  const plain = await image(page);
  expect(plain.w).toBeGreaterThan(1000);
  await page.getByTestId('share-strip').check();
  await expect(page.getByTestId('copy-view')).toHaveText('Copy picture', { timeout: 5000 });
  await copyView(page);
  const strip = await image(page);
  expect(strip.w).toBe(plain.w);
  expect(strip.h).toBeGreaterThan(plain.h);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('save-view').click()]);
  expect(file.suggestedFilename()).toMatch(/^footykit-premier-league-table-.*\.png$/);
  await page.reload();
  await page.getByTestId('share-button').click();
  await expect(page.getByTestId('share-strip')).toBeChecked();
  expect(errors).toEqual([]);
});

test('the menu by keyboard, and closed by Escape or a press outside', async ({ page }) => {
  await open(page, '/football/?view=clubs');
  await page.getByTestId('share-button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('share-link')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('copy-view')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('share-menu')).toHaveCount(0);
  await page.getByTestId('share-button').click();
  await page.mouse.click(5, 600);
  await expect(page.getByTestId('share-menu')).toHaveCount(0);
});

test('a match\'s and a selection\'s link outline those matches', async ({ page, browser }) => {
  await open(page, '/football/?view=slate&comp=eng.1');
  const cards = page.getByTestId('slate-card');
  const id = (await cards.nth(2).getAttribute('data-game-id'))!;
  await cards.nth(2).getByTestId('game-menu').hover();
  const pop = page.getByTestId('game-links-popup');
  await pop.getByTestId('share-match-picture').click();
  await expect(pop.getByTestId('share-match-picture')).toHaveText('Copied ✓', { timeout: 20_000 });
  expect((await image(page)).w).toBeGreaterThan(1000);
  await pop.getByTestId('share-match-link').click();
  await expect(pop.getByTestId('share-match-link')).toHaveText('Copied ✓');
  const f = await fresh(browser, await clip(page));
  await expect(f.page.getByTestId('selection-count')).toHaveText('1 match selected');
  await expect(f.page.locator(`[data-testid="slate-card"][data-game-id="${id}"]`)).toHaveCSS('outline-style', 'solid');
  await f.close();
  await page.mouse.move(5, 600);
  for (const i of [0, 1]) await cards.nth(i).getByTestId('card-stadium').click({ modifiers: ['Shift'] });
  await page.getByTestId('selection-link').click();
  await expect(page.getByTestId('selection-link')).toHaveText('Copied ✓');
  const g = await fresh(browser, await clip(page));
  await expect(g.page.getByTestId('selection-count')).toHaveText('2 matches selected');
  await g.close();
});
