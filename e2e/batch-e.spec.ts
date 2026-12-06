// Batch E (FK-87 the "if it ended now" rail, FK-89 the "Can finish" column) on the Champions League page. Same setup
// as features.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot (after matchday 4), nothing
// from ESPN. Later states of the league phase are the snapshot with matches played on (made here, served in its place).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
type Snap = { matches: { id: string; c: string; r?: string; t: string; st: string; hs?: number; as?: number }[] };
const base = JSON.parse(readFileSync(join(import.meta.dirname, '../tests/fixtures/snapshot.json'), 'utf8')) as Snap;

/** The snapshot with every Champions League match before `until` played, 1-0, 0-0, 2-1, 0-2 by turns (before February all are league phase). */
function playedUntil(until: string): Snap {
  let k = 0;
  const scores = [[1, 0], [0, 0], [2, 1], [0, 2]];
  return { ...base, matches: base.matches.map((m) => (m.c === 'uefa.champions' && m.st !== 'post' && m.t < until ? { ...m, st: 'post', hs: scores[k % 4]![0], as: scores[k++ % 4]![1] } : m)) };
}

async function open(page: Page, search: string, snap?: Snap) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  if (snap) await page.route(/\/data\/snapshot\.json/, (r) => r.fulfill({ json: snap }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('ucl-page')).toBeVisible();
  await expect(page.getByTestId('ucl-row')).toHaveCount(36);
  return errors;
}

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe('FK-87: the rail', () => {
  test.use({ viewport: { width: 1920, height: 900 } });

  test('mid league phase: beside the table, the 8 pairings of the section below, still in view at row 36', async ({ page }) => {
    const errors = await open(page, '?view=ucl');
    const rail = page.getByTestId('ucl-rail');
    await expect(rail).toBeVisible();
    // beside the table: right of every table column, its top level with the table's
    const table = await page.getByTestId('ucl-split').locator('table').first().boundingBox();
    const box = (await rail.boundingBox())!;
    expect(box.x).toBeGreaterThan(table!.x + table!.width);
    expect(Math.abs(box.y - table!.y)).toBeLessThan(30);

    const pairs = rail.getByTestId('ucl-rail-pair');
    await expect(pairs).toHaveCount(8);
    // the same teams as the knockout section's "if it ended now" play-off places: 9th/10th v 23rd/24th, …
    const abbr = (n: number) => page.getByTestId('ucl-row').nth(n - 1).getAttribute('data-team');
    const projected = page.getByTestId('ucl-knockout').getByTestId('ko-projected');
    const sections = [[9, 10, 23, 24, 7, 8], [11, 12, 21, 22, 5, 6], [13, 14, 19, 20, 3, 4], [15, 16, 17, 18, 1, 2]];
    for (const [i, [s1, s2, u1, u2, r1, r2]] of sections.entries()) {
      await expect(projected.nth(i)).toContainText(`${await abbr(s1!)} / ${await abbr(s2!)} v ${await abbr(u1!)} / ${await abbr(u2!)}`);
      const sec = rail.getByTestId('ucl-rail-section').nth(i);
      for (const [k, s] of [s1!, s2!].entries()) {
        const pair = sec.getByTestId('ucl-rail-pair').nth(k);
        await expect(pair).toContainText(new RegExp(`^${s}\\D`));
        await expect(pair.locator('.fk-rail-seed')).toHaveCount(1);
        await expect(pair).toContainText(`${u1}`); await expect(pair).toContainText(`${u2}`);
      }
      await expect(sec.getByTestId('ucl-rail-r16')).toContainText(new RegExp(`^then${r1}\\D.*or${r2}\\D`));
    }
    // team names as everywhere: a followed club is a link to its calendar, another is plain text
    await expect(rail.locator('.fk-team')).toHaveCount(4 * 8); // per section: 2 lines of a seeded team v two others, then two top-8 teams
    await expect(rail.locator('.fk-team-link').first()).toBeVisible();

    await page.getByTestId('ucl-row').nth(35).scrollIntoViewIfNeeded();
    await page.getByTestId('ucl-row').nth(35).evaluate((e) => e.scrollIntoView({ block: 'end' }));
    await expect(rail).toBeInViewport({ ratio: 1 });
    const after = (await rail.boundingBox())!;
    // below the pinned header, never under it
    const header = (await page.locator('.fk-header').boundingBox())!;
    expect(after.y).toBeGreaterThanOrEqual(header.y + header.height);
    // the rules stay under the table, and the section is still there
    await expect(page.getByTestId('ucl-rules')).toBeAttached();
    await expect(page.getByTestId('ucl-knockout')).toContainText('if the league phase ended now');
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('with the Stakes column on (matchday 6): no sideways scroll bar, the rail fits beside the table or is left out', async ({ page }) => {
    const errors = await open(page, '?view=ucl', playedUntil('2027-01-15'));
    await expect(page.getByText('Stakes', { exact: true })).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
    const rail = page.getByTestId('ucl-rail');
    if (await rail.count()) {
      const tables = await page.getByTestId('ucl-split').locator('table').evaluateAll((ts) => Math.max(...ts.map((t) => t.getBoundingClientRect().right)));
      expect((await rail.boundingBox())!.x).toBeGreaterThan(tables);
    }
    await expect(page.getByTestId('ucl-knockout').getByTestId('ko-projected').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('long team names (eve of matchday 8): the page shows, the rail\'s lines stay inside it, nothing scrolls sideways', async ({ page }) => {
    // the rail's lines were once wider than the rail: the page grew a sideways scroll bar, the fit check hid the rail,
    // the bar went, the rail came back… a loop that left the page blank
    const errors = await open(page, '?view=ucl', playedUntil('2027-01-25'));
    const rail = page.getByTestId('ucl-rail');
    await expect(rail).toBeVisible();
    expect(await rail.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('a finished league phase: no rail', async ({ page }) => {
    const errors = await open(page, '?view=ucl', playedUntil('2027-02-01'));
    await expect(page.getByTestId('ucl-matchday')).toHaveText('final table');
    await expect(page.getByTestId('ucl-rail')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('the Pots tab: no rail', async ({ page }) => {
    await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
    await page.goto('/football/?view=ucl&tab=pots');
    await expect(page.getByTestId('ucl-pots')).toBeVisible();
    await expect(page.getByTestId('ucl-rail')).toHaveCount(0);
  });
});

for (const [name, size] of [['1280 wide', { width: 1280, height: 800 }], ['a phone', { width: 375, height: 812 }]] as const) {
  test.describe(`FK-87: ${name}`, () => {
    test.use({ viewport: size });
    test('no rail; the pairings stay under the table', async ({ page }) => {
      const errors = await open(page, '?view=ucl');
      await expect(page.getByTestId('ucl-knockout')).toContainText('if the league phase ended now');
      await expect(page.getByTestId('ucl-rail')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('FK-89: "Can finish"', () => {
  test.use({ viewport: { width: 1920, height: 900 } });

  test('on from matchday 5: a range per team holding its place, the hover in plain words; off at matchday 4 and on the final table', async ({ page }) => {
    let errors = await open(page, '?view=ucl');
    await expect(page.getByTestId('ucl-matchday')).toHaveText('after matchday 4 of 8');
    await expect(page.getByTestId('ucl-range-head')).toHaveCount(0);
    await expect(page.getByTestId('ucl-range')).toHaveCount(0);
    expect(errors).toEqual([]);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    errors = await open(page, '?view=ucl', playedUntil('2026-11-27'));
    await expect(page.getByTestId('ucl-matchday')).toHaveText('after matchday 5 of 8');
    await expect(page.getByTestId('ucl-range-head')).toHaveText('Can finish');
    const ranges = page.getByTestId('ucl-range');
    await expect(ranges).toHaveCount(36);
    const all = await ranges.evaluateAll((els) => els.map((e) => [Number(e.getAttribute('data-best')), Number(e.getAttribute('data-worst')), e.textContent]));
    all.forEach(([best, worst, text], i) => {
      expect(best as number).toBeLessThanOrEqual(i + 1);
      expect(worst as number).toBeGreaterThanOrEqual(i + 1);
      expect(text).toMatch(/^\d+(st|nd|rd|th)(–\d+(st|nd|rd|th))?$/);
    });
    await expect(ranges.first()).toHaveAttribute('title', /^Can (still finish anywhere from \d+\w+ to \d+\w+|only finish \d+\w+)\.\n(.*\n)?This counts points only, so the real range can be smaller, but never bigger\.$/);
    expect(await noSideScroll(page)).toBe(true);
    expect(errors).toEqual([]);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    errors = await open(page, '?view=ucl', playedUntil('2027-02-01'));
    await expect(page.getByTestId('ucl-matchday')).toHaveText('final table');
    await expect(page.getByTestId('ucl-range')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('with the Stakes column too (eve of matchday 8): no sideways scroll bar; the rail beside the table or under it', async ({ page }) => {
    const errors = await open(page, '?view=ucl', playedUntil('2027-01-25'));
    await expect(page.getByTestId('ucl-range-head')).toBeVisible();
    await expect(page.getByText('Stakes', { exact: true })).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
    const right = await page.getByTestId('ucl-split').locator('table').evaluateAll((ts) => Math.max(...ts.map((t) => t.getBoundingClientRect().right)));
    const rail = page.getByTestId('ucl-rail');
    if (await rail.count()) expect((await rail.boundingBox())!.x).toBeGreaterThan(right);
    // a range wholly inside one zone is drawn in its colour
    await expect(page.locator('[data-testid="ucl-range"][class*="fk-range-"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
