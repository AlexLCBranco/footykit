// FK-161: the day's spots as one line over the Slate, and the Spots page it opens (the recorded season, Nov 21, 2026).
import { expect, test, type Page } from '@playwright/test';

const FLAGS = ['second', 'rested', 'cup', 'trip'] as const;

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
const count = async (page: Page, id: string) => Number(await page.getByTestId(id).getAttribute('data-count'));

test('the line over the Slate counts the clubs; a click opens the Spots page on those clubs; Back returns', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  const line = page.getByTestId('spots-line');
  await expect(line).toBeVisible();
  const [l, card] = [await line.boundingBox(), await page.getByTestId('slate-card').first().boundingBox()];
  expect(l!.y + l!.height).toBeLessThanOrEqual(card!.y);
  expect(l!.height).toBeLessThan(40); // one line
  const counts = await Promise.all(FLAGS.map((f) => count(page, `spots-line-${f}`)));
  await page.getByTestId('spots-line-rested').click();
  await expect(page.getByTestId('spots-page')).toHaveAttribute('data-spot', 'rested');
  await expect(page).toHaveURL(/view=spots&spot=rested&date=2026-11-21/);
  await expect(page).toHaveTitle(/^Spots · Nov 21/);
  expect(await Promise.all(FLAGS.map((f) => count(page, `spot-filter-${f}`)))).toEqual(counts);
  const rows = page.getByTestId('spots-row');
  await expect(rows).toHaveCount(counts[1]!);
  expect(await rows.evaluateAll((rs) => rs.every((r) => r.getAttribute('data-spots')!.includes('rested')))).toBe(true);
  // the lit button brings every club back, in the same step of the history
  await page.getByTestId('spot-filter-rested').click();
  expect(await rows.count()).toBeGreaterThan(counts[1]!);
  await page.goBack();
  await expect(line).toBeVisible();
  expect(errors).toEqual([]);
});

test('no line on one competition\'s Slate or on My Slate', async ({ page }) => {
  await open(page, '?view=slate&comp=eng.1');
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  await expect(page.getByTestId('spots-line')).toHaveCount(0);
  await open(page, '?view=slate&mine=1');
  await expect(page.getByTestId('no-matches')).toBeVisible();
  await expect(page.getByTestId('spots-line')).toHaveCount(0);
});

for (const width of [1900, 1280])
  test(`the page at ${width}: a match's two clubs in one card, full width, the four rules with a real example, nothing cut @size`, async ({ page }) => {
    await page.setViewportSize({ width, height: 870 });
    const errors = await open(page, '?view=spots');
    const cards = page.getByTestId('spots-card');
    await expect(cards.first()).toBeVisible();
    expect(await cards.evaluateAll((cs) => cs.every((c) => c.querySelectorAll('[data-testid="spots-row"]').length === 2))).toBe(true);
    for (const f of FLAGS) await expect(page.getByTestId(`spot-rule-${f}`).getByTestId('spot-example')).toContainText(/ plays .+ on [A-Z][a-z]{2}, [A-Z][a-z]{2} \d+\./);
    const box = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="spots-card"]')!.getBoundingClientRect();
      return {
        share: c.width / document.documentElement.clientWidth,
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // a cell's words never leave the cell
        spill: [...document.querySelectorAll<HTMLElement>('.fk-spots-row > span, .fk-spots-rail, .fk-spots-rule')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      };
    });
    expect(box.share).toBeGreaterThan(0.9);
    expect(box.sideways).toBeLessThanOrEqual(0);
    expect(box.spill).toEqual([]);
    await page.screenshot({ path: `test-output/spots-${width}.png` });
    expect(errors).toEqual([]);
  });

test('sorting by the trip gives each club its card, the longest first; "Next 7 days" names the clubs and opens a day', async ({ page }) => {
  await open(page, '?view=spots');
  await page.getByTestId('spots-sort-trip').click();
  await expect(page.getByTestId('spots-card').first().getByTestId('spots-row')).toHaveCount(1);
  const km = await page.getByTestId('spots-row').evaluateAll((rs) => rs.map((r) => Number(/([\d,]+) km/.exec(r.lastElementChild!.textContent!)?.[1]!.replace(',', '') ?? -1)));
  expect(km[0]).toBeGreaterThanOrEqual(1000);
  expect(km.filter((x) => x > 0)).toEqual(km.filter((x) => x > 0).sort((a, b) => b - a));
  await page.getByTestId('spots-week').click();
  const days = page.getByTestId('spots-week-day');
  await expect(days).toHaveCount(7);
  await expect(days.first().locator('.fk-team-name').first()).toBeVisible();
  await page.screenshot({ path: 'test-output/spots-week.png' });
  await days.nth(1).getByRole('button', { name: 'Sun, Nov 22' }).click();
  await expect(page.getByTestId('spots-page')).toHaveAttribute('data-day', '2026-11-22');
  await expect(page.getByTestId('spots-table')).toBeVisible();
});

test('another day shows every club; the time opens the match on the Slate; a day without matches says so', async ({ page }) => {
  await open(page, '?view=spots&spot=cup');
  await expect(page.getByTestId('spots-page')).toHaveAttribute('data-spot', 'cup');
  await page.getByTestId('day-picker').getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('spots-page')).toHaveAttribute('data-day', '2026-11-22');
  await expect(page.getByTestId('spots-page')).not.toHaveAttribute('data-spot');
  const id = await page.getByTestId('spots-card').first().getAttribute('data-game-id');
  await page.getByTestId('spots-time').first().click();
  await expect(page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`)).toBeInViewport();
  await expect(page).toHaveURL(/view=slate/);
  await open(page, '?view=spots&day=2026-11-17');
  await expect(page.getByTestId('spots-empty')).toHaveText('No matches on this day.');
});
