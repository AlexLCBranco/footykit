// FK-165: a hover window opens once the mouse rests on its chip, from nothing else, and covers neither the card or row
// pointed at nor the ones next to it.
import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ viewport: { width: 1900, height: 870 } });

const POPS = ['streak-popup', 'series-popup', 'game-links-popup', 'comp-popup', 'tag-popup', 'around-popup', 'injuries-popup', 'note-pop', 'lt-games-popup'];
const NOTE = { 401879233: { pre: 'Strong left side', live: '', post: '', shown: 'pre' } };

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((note) => {
    (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z';
    localStorage.setItem('fk:notes:v1', note);
  }, JSON.stringify(NOTE));
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

/** Notes every window put on the page from now on. */
const watch = (page: Page) => page.evaluate((ids) => {
  const seen = ((window as unknown as { seen: string[] }).seen = [] as string[]);
  new MutationObserver(() => { for (const id of ids) if (document.querySelector(`[data-testid="${id}"]`)) seen.push(id); }).observe(document.body, { subtree: true, childList: true });
}, POPS);
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
const box = async (l: Locator) => (await l.boundingBox())!;

/** The cards or rows (`rows`) the window lies over, among the one `chip` is in and the ones right next to it. */
const covered = (pop: string, chip: Locator, rows: string) => chip.evaluate((el, { pop, rows }) => {
  const meet = (a: DOMRect, b: DOMRect, by = 0) => a.left < b.right + by && b.left < a.right + by && a.top < b.bottom + by && b.top < a.bottom + by;
  const p = document.querySelector(`[data-testid="${pop}"]`)!.getBoundingClientRect();
  const own = el.closest(rows)!.getBoundingClientRect();
  return [...document.querySelectorAll(rows)].map((r) => r.getBoundingClientRect()).filter((r) => r.width && meet(r, own, 12) && meet(r, p)).length;
}, { pop, rows });

async function leave(page: Page) {
  await page.mouse.move(2, 868);
  for (const id of POPS) await expect(page.getByTestId(id)).toHaveCount(0);
}

test('crossing the Slate opens nothing, nor does resting on a name, a score or an empty place', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await watch(page);
  const cards = page.getByTestId('slate-card');
  const cols = await cards.evaluateAll((cs) => cs.filter((c) => Math.abs(c.getBoundingClientRect().top - cs[0]!.getBoundingClientRect().top) < 2).length);
  expect(cols).toBe(3);
  // over every height of the first row of cards, and down the chips of each column, each in under a second
  const [first, last] = [await box(cards.nth(0)), await box(cards.nth(cols - 1))];
  for (let y = first.y + 6; y < first.y + first.height; y += 24) {
    await page.mouse.move(first.x + 2, y);
    await page.mouse.move(last.x + last.width - 2, y, { steps: 25 });
  }
  for (const id of ['comp-link', 'series-chip', 'streak', 'team-tags', 'game-menu', 'around-dots']) {
    const at = await box(cards.first().getByTestId(id).first());
    await page.mouse.move(at.x + 3, first.y);
    await page.mouse.move(at.x + 3, 860, { steps: 20 });
  }
  await page.mouse.move(2, 868);
  await page.waitForTimeout(350);
  expect(await seen(page)).toEqual([]);
  // a played day has scores
  await page.getByLabel('Pick a date').fill('2026-11-08');
  const card = cards.filter({ has: page.getByTestId('card-score') }).first();
  await expect(card).toBeVisible();
  for (const at of [card.locator('.fk-card-team .fk-team-name').first(), card.locator('.fk-card-logo').first(), card.getByTestId('card-score').first(), card.getByTestId('card-stadium')]) {
    await at.hover();
    await page.waitForTimeout(350);
  }
  expect(await seen(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('on the Slate each chip opens its window after a rest, clear of its card and the ones next to it', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = await open(page, '?view=slate');
  const cards = page.getByTestId('slate-card');
  const WINDOWS = [['streak', 'streak-popup'], ['series-chip', 'series-popup'], ['game-menu', 'game-links-popup'], ['comp-link', 'comp-popup'], ['team-tags', 'tag-popup'], ['around-dots', 'around-popup']] as const;
  for (const [chipId, pop] of WINDOWS) {
    // one in the middle, one at the side
    for (const i of [4, 6]) {
      const chip = cards.nth(i).getByTestId(chipId).first();
      if (!await chip.count()) continue;
      await chip.hover();
      await page.waitForTimeout(150);
      await expect(page.getByTestId(pop), 'not before the rest').toHaveCount(0);
      await expect(page.getByTestId(pop)).toBeVisible();
      if (process.env.SHOT) await page.screenshot({ path: `test-output/fk165/slate-${chipId}-${i}.png` });
      expect(await covered(pop, chip, '.fk-card'), `${chipId} on card ${i}`).toBe(0);
      const p = await box(page.getByTestId(pop));
      expect(p.x >= 0 && p.y >= 0 && p.x + p.width <= 1900 && p.y + p.height <= 870, `${chipId}: in the window`).toBe(true);
      await leave(page);
    }
  }
  const mark = page.getByTestId('note-mark').first();
  await mark.hover();
  await expect(page.getByTestId('note-pop')).toBeVisible();
  expect(await covered('note-pop', mark, '.fk-card')).toBe(0);
  expect(errors).toEqual([]);
});

test('the way from a chip to its window, at a hand\'s pace, keeps it open', async ({ page }) => {
  await open(page, '?view=slate');
  const chip = page.getByTestId('slate-card').nth(4).getByTestId('series-chip');
  const pop = page.getByTestId('series-popup');
  await chip.hover();
  await expect(pop).toBeVisible();
  const [c, p] = [await box(chip), await box(pop)];
  const from = { x: c.x + c.width / 2, y: c.y + c.height / 2 }, to = { x: p.x + 20, y: p.y + 20 };
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 10, from.y + ((to.y - from.y) * i) / 10);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(500);
  await expect(pop).toBeVisible();
  await expect(pop.getByTestId('series-square').first()).toBeVisible();
});

test('beside the day\'s list, where there is room; clear of the rows and days next to it in a table and a calendar', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = await open(page, '');
  const list = await box(page.getByTestId('day-list'));
  const row = page.getByTestId('match-row').nth(3);
  for (const [chip, pop] of [[row.getByTestId('streak').first(), 'streak-popup'], [row.locator('.fk-comp'), 'comp-popup'], [row.getByTestId('team-tags').first(), 'tag-popup']] as const) {
    await chip.hover();
    await expect(page.getByTestId(pop)).toBeVisible();
    if (process.env.SHOT) await page.screenshot({ path: `test-output/fk165/list-${pop}.png` });
    expect((await box(page.getByTestId(pop))).x, pop).toBeGreaterThanOrEqual(list.x + list.width);
    await leave(page);
  }
  // the competition's column is not its logo
  await row.getByTestId('comp-name').hover();
  await page.waitForTimeout(350);
  await expect(page.getByTestId('comp-popup')).toHaveCount(0);

  await page.goto('/football/?view=table&league=eng.1');
  for (const i of [1, 10, 18]) {
    const rec = page.getByTestId('league-row').nth(i).getByTestId('lt-rec').first();
    await rec.hover();
    await expect(page.getByTestId('lt-games-popup')).toBeVisible();
    if (process.env.SHOT) await page.screenshot({ path: `test-output/fk165/table-${i}.png` });
    expect(await covered('lt-games-popup', rec, '[data-testid="league-row"]'), `row ${i}`).toBe(0);
    await leave(page);
  }

  await page.goto('/football/?view=cal&team=359&span=month');
  for (const i of [0, 3, 5]) {
    const dots = page.getByTestId('cal-match').nth(i).getByTestId('around-dots').first();
    await dots.hover();
    await expect(page.getByTestId('around-popup')).toBeVisible();
    if (process.env.SHOT) await page.screenshot({ path: `test-output/fk165/calendar-${i}.png` });
    expect(await covered('around-popup', dots, '.fk-cal-cell'), `match ${i}`).toBe(0);
    await leave(page);
  }
  expect(errors).toEqual([]);
});
