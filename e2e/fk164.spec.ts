// FK-164: every page at the windows the owner uses (docs/NARROW.md): his 1280 x 1024 monitor, half of it, half of the big
// screen, and two sizes between. Nothing sideways, no text over text or cut, a header of two lines, every control in reach.
import { expect, test } from '@playwright/test';
import { misfits } from './fit';
import { openPage, PAGES, start } from './fk164-pages';

// Each page is opened once per list and resized through it: opening is what takes the time.
const SIZES: Record<string, [number, number][]> = {
  'the small monitor and up': [[1280, 890], [1280, 650], [1366, 890], [1536, 890]],
  'half of each screen': [[960, 870], [960, 650], [640, 870], [640, 650]],
};

for (const [windows, sizes] of Object.entries(SIZES))
  test(`FK-164: every page fits: ${windows}`, async ({ page }) => {
    test.setTimeout(300_000);
    await start(page, ...sizes[0]!);
    for (const [name, p] of Object.entries(PAGES)) {
      await page.setViewportSize({ width: sizes[0]![0], height: sizes[0]![1] });
      await openPage(page, p);
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await expect.configure({ soft: true }).poll(() => misfits(page), { message: `${name} at ${width} x ${height}`, timeout: 6_000 }).toEqual([]);
      }
    }
  });

test('FK-164: half a small screen: the page\'s switches and the Focus are behind "View", and work there', async ({ page }) => {
  await start(page, 640, 870);
  await openPage(page, PAGES['Champions League']!);
  await expect(page.getByRole('tab', { name: 'Pots', exact: true })).toHaveCount(0);
  await page.getByTestId('view-button').click();
  const pop = page.getByTestId('view-button-pop');
  const box = (await pop.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(640);
  await pop.getByRole('tab', { name: 'Pots', exact: true }).click();
  await expect(page).toHaveURL(/tab=pots/);
  await openPage(page, PAGES.Today!);
  await page.getByTestId('view-button').click();
  const europe = pop.getByRole('button', { name: 'Europe', exact: true });
  await europe.click();
  await expect(europe).toHaveAttribute('aria-pressed', 'true');
  // a wider window has them on the page again
  await page.setViewportSize({ width: 960, height: 870 });
  await expect(page.getByTestId('view-button')).toHaveCount(0);
});

test('FK-164: the teams, the time and the score stay at every width', async ({ page }) => {
  for (const width of [1280, 960, 640]) {
    await start(page, width, 870);
    await openPage(page, PAGES.Today!);
    const next = page.locator('.fk-row').filter({ has: page.locator('.fk-time') }).first();
    await expect(next.locator('.fk-time')).toBeVisible();
    await expect(next.locator('.fk-team-name')).toHaveCount(2);
    for (const name of await next.locator('.fk-team-name').all()) await expect(name).toBeVisible();
    await openPage(page, PAGES['a club, list']!);
    const played = page.locator('.fk-tl-row').filter({ hasText: 'FT' }).first();
    await expect(played.locator('.fk-score').first()).toBeVisible();
    for (const name of await played.locator('.fk-team-name').all()) await expect(name).toBeVisible();
  }
});
