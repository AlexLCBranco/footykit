// FK-146: the Focus switch in the top bar: All · Europe · South America narrows the lists, says what it left out, is kept
// after a reload and is a step of ← →; a page of the other side still opens.
import { expect, test, type Page } from '@playwright/test';
import { litPart, part, section } from './menu';

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}
const pick = (page: Page, v: 'all' | 'europe' | 'south-america') => page.getByTestId('focus').locator(`[data-value="${v}"]`).click();
const lit = (page: Page) => page.getByTestId('focus').locator('[aria-pressed="true"]');
const cards = (page: Page) => page.getByTestId('slate-card');
const south = (page: Page) => page.locator('[data-testid="slate-card"][data-comp^="bra."], [data-testid="slate-card"][data-comp^="conmebol."]');
/** the "+ n in …" at the end of the page's list (the menu's row has its own) */
const more = (page: Page) => page.locator('.fk-capture').getByTestId('focus-more');

test('the Slate: Europe has no Brasileirão match and says how many are hidden; reload, ←, and the click on "+ n"', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await expect(lit(page)).toHaveText('All');
  const all = await cards(page).count(), sa = await south(page).count();
  expect(sa).toBeGreaterThan(0);
  await expect(page.getByTestId('focus-more')).toHaveCount(0);

  await pick(page, 'europe');
  await expect(cards(page)).toHaveCount(all - sa);
  await expect(south(page)).toHaveCount(0);
  await expect(more(page)).toHaveText(`+ ${sa} in South America`);
  await expect(page.getByTestId('sub-nav').locator('[data-value="bra.1"]')).toHaveCount(0);
  await expect(page.getByTestId('sub-nav').getByTestId('focus-more')).toHaveText('+ 2 in South America'); // the Brasileirão and the Sudamericana's final

  await page.reload();
  await expect(lit(page)).toHaveText('Europe');
  await expect(cards(page)).toHaveCount(all - sa);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(lit(page)).toHaveText('All');
  await expect(cards(page)).toHaveCount(all);

  await pick(page, 'south-america');
  await expect(cards(page)).toHaveCount(sa);
  await expect(more(page)).toHaveText(`+ ${all - sa} in Europe`);
  await more(page).click();
  await expect(lit(page)).toHaveText('All');
  await expect(cards(page)).toHaveCount(all);
  expect(errors).toEqual([]);
});

test('a Brasileirão link from outside opens and leaves the switch on Europe; so do a club found by name and the app name', async ({ page }) => {
  const errors = await open(page);
  await pick(page, 'europe');
  await page.goto('about:blank');
  await page.goto('/football/?view=slate&comp=bra.1&date=2026-11-21');
  await expect(cards(page).first()).toHaveAttribute('data-comp', 'bra.1');
  await expect(litPart(page)).toHaveAttribute('data-value', 'bra.1');
  await expect(lit(page)).toHaveText('Europe');
  await page.keyboard.press('Control+k');
  await page.getByTestId('go-input').fill('flamengo');
  await page.keyboard.press('Enter');
  await expect(page).toHaveTitle(/^FLA schedule/);
  await expect(lit(page)).toHaveText('Europe');
  await page.getByTestId('app-name').click();
  await expect(page).toHaveTitle(/^Day · Nov 21/);
  await expect(lit(page)).toHaveText('Europe');
  expect(errors).toEqual([]);
});

test('Today, Clubs, the club box, Tables, Leagues and My Slate follow it too', async ({ page }) => {
  const errors = await open(page);
  const rows = page.getByTestId('match-row');
  const all = await rows.count();
  const day = page.getByTestId('day-strip').locator('.fk-on .fk-strip-n');
  await expect(day).toHaveText(String(all));
  await pick(page, 'south-america');
  const sa = await rows.count();
  expect(sa).toBeLessThan(all);
  await expect(more(page)).toHaveText(`+ ${all - sa} in Europe`);
  await expect(day).toHaveText(String(sa));

  await part(page, 'clubs');
  await expect(page.getByTestId('clubs-page').locator('h3')).toHaveText(['Brasileirão']);
  await expect(more(page)).toHaveText(/^\+ \d+ in Europe$/);
  await page.getByTestId('scope-picker').click();
  const list = page.getByTestId('club-list');
  await expect(list.locator('.fk-club-head')).toHaveText(['Brasileirão']);
  await expect(list.getByTestId('focus-more')).toBeVisible();
  await page.getByTestId('scope-picker').fill('arsenal'); // typed on purpose: found on either side
  await expect(list.locator('[data-team-id="359"]')).toBeVisible();
  await page.keyboard.press('Escape');

  await section(page, 'tables');
  await expect(page).toHaveTitle(/^Brasileirão table/);
  const parts = page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]');
  await expect(parts).toHaveText(['Brasileirão', 'Libertadores', 'Sudamericana', 'Copa do Brasil', 'World Cup']);
  await section(page, 'leagues');
  await expect(parts).toHaveText(['Brasileirão']);
  await expect(page.getByTestId('sub-nav').getByTestId('focus-more')).toHaveText('+ 5 in Europe');

  // My Slate: a European pick is counted, not shown
  await pick(page, 'all');
  await section(page, 'slate');
  await page.locator('[data-testid="slate-card"][data-comp="eng.1"]').first().getByTestId('pick-star').click();
  await part(page, 'mine');
  await expect(cards(page)).toHaveCount(1);
  await pick(page, 'south-america');
  await expect(cards(page)).toHaveCount(0);
  await expect(page.getByTestId('no-matches')).toContainText('No picked matches in South America on this day.');
  await expect(more(page)).toHaveText('+ 1 in Europe');
  expect(errors).toEqual([]);
});

test('the top bar holds the switch as the window narrows: nothing overlaps, no sideways scroll', async ({ page }) => {
  await open(page, '?view=clubs');
  await pick(page, 'europe');
  for (const w of [1920, 1600, 1366, 1280, 1100, 860, 600, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(150); // the app lays itself out again on the resize
    const m = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const kids = [...document.querySelectorAll<HTMLElement>('.fk-section, .fk-focus, .fk-head-end > *, .fk-app-name, .fk-hist')].filter((e) => e.offsetParent && !e.contains(document.querySelector('.fk-focus')) || e.classList.contains('fk-focus')).map((e) => e.getBoundingClientRect());
      const over = kids.some((a, i) => kids.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      return { over, out: kids.some((k) => k.right > window.innerWidth + 1), wide: document.documentElement.scrollWidth > window.innerWidth, focus: box('.fk-focus').width };
    });
    expect(m, String(w)).toMatchObject({ over: false, out: false, wide: false });
    expect(m.focus, String(w)).toBeGreaterThan(0);
  }
});
