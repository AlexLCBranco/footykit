// FK-121: the top scorers and assist makers sit in the empty space right of a league's table, and the table is
// exactly where and as wide as without them. The fixture snapshot carries eng.1's and bra.1's real lists (2026-12-13).
import { expect, test, type Page } from '@playwright/test';

async function tableBox(page: Page) {
  await expect(page.getByTestId('league-page')).toBeVisible();
  await expect(page.getByTestId('league-row').first()).toBeVisible();
  return page.getByTestId('league-split').evaluate((el) => [...el.querySelectorAll('table')].map((t) => t.getBoundingClientRect().toJSON()));
}

test('FK-121: Goals and Assists lists beside the Premier League table, the table unchanged', async ({ page, browser }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/football/?view=table&league=eng.1');
  const with_ = await tableBox(page);
  const box = page.getByTestId('leaders');
  await expect(page.getByTestId('beside-table')).toHaveAttribute('data-place', 'beside');
  const goals = box.locator('[data-testid="leaders-list"][data-kind="g"]');
  const assists = box.locator('[data-testid="leaders-list"][data-kind="a"]');
  await expect(goals.getByRole('heading')).toHaveText('Goals');
  await expect(assists.getByRole('heading')).toHaveText('Assists');
  await expect(goals.getByTestId('leader')).toHaveCount(10);
  await expect(assists.getByTestId('leader')).toHaveCount(10);
  await expect(goals.getByTestId('leader').first()).toContainText('Erling Haaland');
  await expect(goals.getByTestId('leader').first().locator('.fk-ll-v')).toHaveText('13');
  // a followed club's badge opens its calendar
  await assists.getByTestId('leader').first().locator('.fk-team-link').click();
  await expect(page).toHaveURL(/team=/);
  // beside, not over: the lists start right of the table's last column
  await page.goto('/football/?view=table&league=eng.1');
  await tableBox(page);
  const right = Math.max(...with_.map((b) => b.right));
  expect((await page.getByTestId('leaders').boundingBox())!.x).toBeGreaterThan(right);

  // the same page without the lists: the tables sit at the same place with the same size
  const ctx = await browser.newContext({ viewport: page.viewportSize()!, timezoneId: 'America/Sao_Paulo', locale: 'en-US' });
  const p2 = await ctx.newPage();
  await p2.route('**/football/data/snapshot.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json() as { leaders?: unknown };
    delete j.leaders;
    await r.fulfill({ response: res, json: j });
  });
  await p2.goto('http://localhost:4190/football/?view=table&league=eng.1');
  const without = await tableBox(p2);
  await expect(p2.getByTestId('leaders')).toHaveCount(0);
  expect(without).toEqual(with_);
  await ctx.close();
  expect(errors).toEqual([]);
});

test('FK-121: a league with no lists in the data shows none', async ({ page }) => {
  await page.goto('/football/?view=table&league=esp.1');
  await tableBox(page);
  await expect(page.getByTestId('leaders')).toHaveCount(0);
});
