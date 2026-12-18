// FK-136 / FK-137: the Europa League and the Conference League are full competitions: their page opens from the menu,
// the table has every team of the league phase with what its place means, Rules opens, the simulator works, their own
// Slate, and the line of leagues shows them only on days they play. Recorded snapshot, frozen clock, no weather.
import { expect, test, type Page } from '@playwright/test';
import { part, section } from './menu';

async function open(page: Page, search: string, now = '2026-11-21T15:00:00Z') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((n) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = n; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

for (const [comp, name, games] of [['uefa.europa', 'Europa League', 8], ['uefa.europa.conf', 'Conference League', 6]] as const) {
  test(`FK-136/137: the ${name} page from the menu: every team, its place's meaning, Rules, Simulator`, async ({ page }) => {
    const errors = await open(page, '?view=table&league=eng.1');
    await section(page, 'tables');
    await part(page, comp);
    await expect(page).toHaveURL(new RegExp(`view=ucl&cup=${comp.replace(/\./g, '\\.')}$`));
    await expect(page.getByTestId('ucl-title')).toContainText(name);
    await expect(page).toHaveTitle(new RegExp(`^${name} — `));
    const rows = page.getByTestId('ucl-row');
    await expect(rows).toHaveCount(36);
    await expect(rows.first().getByTestId('ucl-square')).toHaveCount(games);
    await expect(rows.first().getByTestId('ucl-rank')).toHaveAttribute('title', /^1st: round of 16/);
    await expect(rows.nth(35).getByTestId('ucl-rank')).toHaveAttribute('title', /^36th: eliminated \(no place in another competition\)/);
    await expect(page.getByTestId('ucl-missing')).toContainText('The draw pots');
    // a reload lands on the same page
    await page.reload();
    await expect(page.getByTestId('ucl-title')).toContainText(name);
    // Rules: this competition's own
    await page.getByTestId('rules-btn').click();
    const box = page.getByTestId('rules-box');
    await expect(box).toHaveAttribute('data-comp', comp);
    await expect(box).toContainText(`Each club plays ${games} different clubs`);
    await page.getByTestId('rules-close').click();
    // no Pots or History, a Simulator of its own
    await expect(page.getByTestId('how').getByRole('tab')).toHaveText(['League phase', 'Calendar', 'Slate', 'Simulator']);
    await page.getByTestId('how').getByRole('tab', { name: 'Simulator', exact: true }).click();
    await expect(page.getByTestId('whatif-page')).toContainText(`${name} league phase`);
    await expect(page.getByTestId('wi-row')).toHaveCount(36);
    expect(errors).toEqual([]);
  });
}

test('FK-136/137: the line of leagues shows them only on a day they play, and opens their Slate', async ({ page }) => {
  // Thursday 2026-11-26: a Europa League and a Conference League matchday
  const errors = await open(page, '?view=slate', '2026-11-26T15:00:00Z');
  const item = (v: string) => page.locator(`[data-testid="sub-nav"] [data-value="${v}"], [data-testid="sub-more-menu"] [data-value="${v}"]`);
  await page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]').first().waitFor();
  await part(page, 'uefa.europa');
  await expect(page).toHaveURL(/view=slate&comp=uefa\.europa(&|$)/);
  await expect(page.locator('[data-testid="slate-card"]').first()).toBeVisible();
  // Wednesday 2026-11-25: neither plays
  await open(page, '?view=slate', '2026-11-25T15:00:00Z');
  await page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]').first().waitFor();
  await expect(item('uefa.europa')).toHaveCount(0);
  await expect(item('uefa.europa.conf')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("FK-136: the Champions League page keeps its Pots and its addresses", async ({ page }) => {
  const errors = await open(page, '?view=ucl');
  await expect(page.getByTestId('ucl-title')).toContainText('Champions League');
  await expect(page.getByTestId('how').getByRole('tab')).toHaveText(['League phase', 'Pots', 'Calendar', 'Slate', 'Simulator', 'History']);
  await expect(page.getByTestId('ucl-missing')).toHaveCount(0);
  expect(errors).toEqual([]);
});
