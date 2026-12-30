// FK-160: the Grid: the shaded rows, the drag that moves the days, and one test per fix taken from calendarkit's CK-197.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1900, height: 870 } });
async function open(page: Page, search = '?view=grid&league=eng.1') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('league-grid')).toBeVisible();
  return errors;
}
const grid = (page: Page) => page.getByTestId('league-grid');
const heads = (page: Page) => page.getByTestId('grid-day').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.day));
const column = async (page: Page) => (await page.getByTestId('grid-day').first().boundingBox())!.width;
const settled = (page: Page) => expect(page.locator('.fk-grid-moving')).toHaveCount(0);
const back = async (page: Page, times: number) => { for (let i = 0; i < times; i++) await page.getByRole('button', { name: 'Previous', exact: true }).click(); };

test('every second row is a shade lighter; the row under the pointer is clearly stronger', async ({ page }) => {
  await open(page);
  await page.mouse.move(5, 860);
  const bg = () => page.getByTestId('grid-row').evaluateAll((rows) => rows.map((r) => Number(getComputedStyle(r).backgroundColor.match(/[\d.]+\)$/)?.[0].slice(0, -1) ?? 1)));
  const rest = await bg();
  expect(rest).toEqual(Array.from({ length: 20 }, (_, i) => (i % 2 ? rest[1] : 0)));
  expect(rest[1]).toBeGreaterThan(0);
  for (const i of [2, 3]) {
    await page.getByTestId('grid-row').nth(i).getByTestId('grid-n').hover();
    expect((await bg())[i]).toBeGreaterThan(rest[1]! * 3);
  }
});

test('a drag of one column moves one day, also from on top of a match: one step of ←, the address follows, no match opens', async ({ page, context }) => {
  const errors = await open(page);
  let tabs = 0;
  context.on('page', () => tabs++);
  const w = await column(page);
  const first = await heads(page);
  const length = await page.evaluate(() => history.length);
  const b = (await grid(page).locator('[data-match="401879233"]').first().boundingBox())!;
  const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + w * 0.9, at.y + 3, { steps: 10 });
  // on the way: the match is under the pointer, no selection box, the address is still the old one
  const now = (await grid(page).locator('[data-match="401879233"]').first().boundingBox())!;
  expect(Math.abs(now.x - b.x - w * 0.9)).toBeLessThan(2);
  await expect(page.getByTestId('marquee')).toBeHidden();
  await page.screenshot({ path: 'test-output/fk160/dragging.png' });
  await page.mouse.up();
  await settled(page);
  await expect(grid(page)).toHaveAttribute('data-start', '2026-11-20');
  expect(await heads(page)).toEqual(['2026-11-20', ...first.slice(0, 13)]);
  await expect(page).toHaveURL(/2026-11-20/);
  expect(await page.evaluate(() => history.length)).toBe(length + 1);
  expect(tabs).toBe(0);
  const row = page.getByTestId('grid-row').first();
  await expect(row.getByTestId('grid-n')).toHaveText(String(await row.getByTestId('grid-game').count()));
  // to the left: a later day, from a day's head (its click does not open the day)
  const h = (await page.getByTestId('grid-day').nth(5).locator('button').first().boundingBox())!;
  await page.mouse.move(h.x + 20, h.y + 8);
  await page.mouse.down();
  await page.mouse.move(h.x + 20 - w * 2, h.y + 8, { steps: 10 });
  await page.mouse.up();
  await settled(page);
  await expect(grid(page)).toHaveAttribute('data-start', '2026-11-22');
  await page.goBack();
  await expect(grid(page)).toHaveAttribute('data-start', '2026-11-20');
  await page.goBack();
  expect(await heads(page)).toEqual(first);
  expect(errors).toEqual([]);
});

test('a press that hardly moves is a click; out and back changes nothing', async ({ page, context }) => {
  await open(page);
  await context.route(/google\./, (r) => r.fulfill({ contentType: 'text/html', body: 'match' }));
  const b = (await grid(page).locator('[data-match="401879233"]').first().boundingBox())!;
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  const tab = context.waitForEvent('page');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 3, y);
  await page.mouse.up();
  await (await tab).close();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 5 });
  await page.mouse.move(x, y, { steps: 5 });
  await page.mouse.up();
  await settled(page);
  await expect(grid(page)).toHaveAttribute('data-start', '2026-11-21');
  expect(context.pages()).toHaveLength(1);
});

test('fixes 1 and 2: the date box and the days\' heads are whole; matches under each day, a big day on its own line', async ({ page }) => {
  await open(page);
  const whole = () => page.evaluate(() => {
    const cut = (e: Element) => e.scrollWidth > e.clientWidth + 1;
    const heads = [...document.querySelectorAll<HTMLElement>('.fk-grid-head .fk-grid-day')];
    return {
      date: cut(document.querySelector('[data-testid="date-text"]')!),
      heads: heads.filter((d) => [...d.children].some((c) => cut(c) || c.getBoundingClientRect().right > d.getBoundingClientRect().right + 0.5 || c.getBoundingClientRect().bottom > d.parentElement!.getBoundingClientRect().bottom + 0.5)).map((d) => d.textContent),
      wide: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      down: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
    };
  });
  const fine = { date: false, heads: [], wide: 0, down: 0 };
  expect(await whole()).toEqual(fine);
  await expect(page.locator('[data-testid="grid-day"][data-day="2026-11-24"]').getByTestId('big-day')).toBeVisible();
  const day = '2026-11-21';
  const ids = await grid(page).locator(`[data-testid="grid-row"] [data-day="${day}"] [data-testid="grid-game"]`).evaluateAll((l) => new Set(l.map((e) => (e as HTMLElement).dataset.match)).size);
  await expect(page.locator(`[data-testid="grid-day"][data-day="${day}"]`).getByTestId('grid-day-n')).toHaveText(`${ids} matches`);
  for (let i = 0; i < 5; i++) { await page.getByRole('button', { name: 'Next', exact: true }).click(); expect(await whole()).toEqual(fine); }
  await expect(page.getByTestId('date-text')).toHaveText('Dec 26 – Jan 8, 2027');
  await page.screenshot({ path: 'test-output/fk160/new-year.png' });
});

test('fixes 3 and 4: a played match says how it went on green, grey or red; one to come says who, its time in the hover', async ({ page }) => {
  await open(page);
  const next = grid(page).locator('[data-match="401879233"]').first();
  await expect(next.locator('.fk-grid-score')).toHaveCount(0);
  await expect(next).toHaveAttribute('title', /\d\d:\d\d/);
  await back(page, 3);
  const color = (r: string) => grid(page).locator(`[data-result="${r}"]`).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(new Set([await color('W'), await color('D'), await color('L')]).size).toBe(3);
  const won = grid(page).locator('[data-result="W"][data-comp="eng.1"]').first();
  await expect(won.locator('.fk-grid-score')).toHaveText(/^W \d+-\d+$/);
  // the same match in the other club's row: lost, the goals the other way round
  const id = (await won.getAttribute('data-match'))!;
  const [w, l] = (await won.locator('.fk-grid-score').textContent())!.slice(2).split('-');
  await expect(grid(page).locator(`[data-match="${id}"][data-result="L"] .fk-grid-score`)).toHaveText(`L ${l}-${w}`);
  await page.screenshot({ path: 'test-output/fk160/played.png' });
});

test('fix 6: the key is over the rows', async ({ page }) => {
  await open(page);
  const [key, table] = [(await page.getByTestId('grid-key').boundingBox())!, (await page.getByTestId('grid-table').boundingBox())!];
  expect(key.y + key.height).toBeLessThanOrEqual(table.y);
});

test('fix 7: "Matches" sorts: most first, fewest first, A to Z', async ({ page }) => {
  await open(page);
  const names = () => page.getByTestId('grid-row').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.team));
  const counts = async () => (await page.getByTestId('grid-n').allTextContents()).map(Number);
  const az = await names();
  const sort = page.getByTestId('grid-sort');
  await sort.click();
  expect(await counts()).toEqual([...(await counts())].sort((a, b) => b - a));
  await expect(sort).toContainText('▼');
  await sort.click();
  expect(await counts()).toEqual([...(await counts())].sort((a, b) => a - b));
  await expect(sort).toContainText('▲');
  await sort.click();
  expect(await names()).toEqual(az);
});

test('fix 8: pointing at a match lights its two clubs\' rows and dims the rest; nothing moves', async ({ page }) => {
  await open(page);
  const boxes = () => page.getByTestId('grid-game').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width].join(); }));
  const before = await boxes();
  await grid(page).locator('[data-match="401879233"]').first().hover();
  await expect(page.locator('.fk-grid-row[data-lit]')).toHaveCount(2);
  expect((await page.locator('.fk-grid-row[data-lit]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.team))).sort()).toEqual(['FUL', 'MNC']);
  expect(await page.getByTestId('grid-row').first().evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThan(1);
  expect(await boxes()).toEqual(before);
  await page.screenshot({ path: 'test-output/fk160/lit.png' });
  await page.mouse.move(5, 860);
  await expect(page.locator('.fk-grid-row[data-lit]')).toHaveCount(0);
});
