// FK-131: five small touches copied from calendarkit. The name "FootyKit" opens the start page (CK-71); today's cell
// in a club calendar has the strongest outline, above any marked match (CK-74); a month starting on a Thursday shows
// the three days before it, greyed (CK-77: footykit already had it, guarded here); the Slate's unset eyes are very
// faint until the card is hovered and the four watch marks each look different (CK-80); a copied table carries its day
// for the gauntlet (CK-76).
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, search: string, now = '2026-12-01T15:00:00Z') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((n) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = n; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('FK-131: the name "FootyKit" is a link to the start page; ← comes back', async ({ page }) => {
  const errors = await open(page, '');
  const start = page.url();
  await page.goto('/football/?view=table&league=eng.1');
  await expect(page.getByTestId('league-table').or(page.locator('.fk-capture table')).first()).toBeVisible();
  const name = page.getByTestId('app-name');
  await expect(name).toHaveAttribute('href', '/football/');
  await name.click();
  await expect(page).toHaveURL(start);
  await expect(page.getByTestId('section-matches')).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/view=table/);
  expect(errors).toEqual([]);
});

/** Every element of the grid with an outline, and its width in px. */
const outlines = (page: Page) => page.locator('.fk-cal-grid').first().evaluate((g) =>
  [g, ...g.querySelectorAll('*')].map((e) => { const s = getComputedStyle(e); return { day: (e as HTMLElement).dataset.day, today: e.classList.contains('fk-today'), w: s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) }; }).filter((x) => x.w > 0));

test('FK-131: today\'s cell has the strongest outline, above the matches marked for two clubs side by side', async ({ page }) => {
  const errors = await open(page, '?view=list&team=364');
  // two clubs side by side from a match (FK-130), shown as calendars: their meetings are outlined
  const row = page.getByTestId('team-row').filter({ has: page.locator('[data-testid="match-x"][data-compare]') }).first();
  await row.getByTestId('match-x').click();
  await expect(page).toHaveURL(/vs=\d+/);
  await page.goto(page.url().replace('view=list', 'view=cal&span=month'));
  await expect(page.locator('.fk-cal-grid').first()).toBeVisible();
  await expect(page.locator('[data-vs]').first()).toBeVisible();
  const today = page.locator('.fk-cal-grid').first().locator('.fk-cal-cell[data-day="2026-12-01"]');
  await expect(today).toHaveClass(/fk-today/);
  await expect(today).toHaveCSS('outline-width', '3px');
  // the day number sits in a filled chip
  expect(await today.locator('.fk-daynum').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  const all = await outlines(page);
  const marked = all.filter((x) => !x.today);
  expect(marked.length).toBeGreaterThan(0);
  for (const x of marked) expect(x.w).toBeLessThan(3);
  expect(errors).toEqual([]);
});

test('FK-131: October 2026 starts on a Thursday: the three days before it show, greyed', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=364&span=month&on=2026-10-15');
  const cells = page.locator('.fk-cal-grid > .fk-cal-cell');
  const first = await cells.evaluateAll((cs) => cs.slice(0, 4).map((c) => ({ day: (c as HTMLElement).dataset.day, out: c.classList.contains('fk-out'), num: c.querySelector('.fk-daynum')?.textContent, op: Number(getComputedStyle(c).opacity) })));
  expect(first.map((c) => c.day)).toEqual(['2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01']);
  expect(first.map((c) => c.num)).toEqual(['28', '29', '30', '1']);
  for (const c of first.slice(0, 3)) { expect(c.out).toBe(true); expect(c.op).toBeLessThan(1); }
  expect(first[3]!.out).toBe(false);
  expect(errors).toEqual([]);
});

test('FK-131: the unset eyes are very faint until the card is hovered; the four watch marks all look different', async ({ page }) => {
  const errors = await open(page, '?view=slate', '2026-11-21T15:00:00Z');
  const card = (i: number) => page.getByTestId('slate-card').nth(i);
  const eyes = (i: number) => card(i).locator('[data-testid="marks-spot"] .fk-mark-eyes');
  // the marks' spot shows with the notes
  await page.getByTestId('notes-hide').click();
  await expect(page.getByTestId('notes-hide')).toHaveText('Hide all notes');
  await page.mouse.move(960, 5);
  await expect(eyes(0)).toHaveAttribute('data-state', 'none');
  await expect(eyes(0)).toHaveCSS('opacity', '0.08');
  await card(0).locator('.fk-card-team').first().hover();
  await expect(eyes(0)).toHaveCSS('opacity', '0.32');
  const looks: string[] = [];
  for (const [i, id] of (['will-live', 'will-rec', 'watched-live', 'watched-rec'] as const).entries()) {
    await card(i).getByTestId('marks-spot').click();
    await page.getByTestId('marks-menu').getByTestId(`mark-${id}`).click();
    await page.keyboard.press('Escape');
    await expect(eyes(i)).toHaveAttribute('data-state', id);
    looks.push(await eyes(i).evaluate((svg) => [...svg.children].map((c) => `${c.tagName}:${c.getAttribute('fill')}:${c.getAttribute('stroke')}`).join('|')));
  }
  expect(new Set(looks).size).toBe(4);
  // live is white, recorded is red
  expect(looks[0]).toContain('#e6e8ec');
  expect(looks[1]).toContain('#ff5a5a');
  await page.evaluate(() => localStorage.clear());
  expect(errors).toEqual([]);
});

test('FK-131: a copied table carries its day for the gauntlet; a copied Slate does not', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page, '?view=table&league=eng.1');
  const copy = async () => {
    const btn = page.getByTestId('copy').first();
    await expect(btn).not.toHaveText('✓');
    await btn.click();
    await expect(btn).toHaveText('✓');
    return page.evaluate(async () => {
      const item = (await navigator.clipboard.read())[0]!;
      const type = 'web application/x-gauntlet-day';
      return { types: item.types, day: item.types.includes(type) ? JSON.parse(await (await item.getType(type)).text()) : undefined };
    });
  };
  const table = await copy();
  expect(table.types).toContain('image/png');
  expect(table.day).toMatchObject({ gauntlet: 'day', v: 1, what: 'table' });
  // the day of the latest Premier League match played by "now" (1 Dec)
  expect(table.day.day).toMatch(/^2026-1[12]-\d\d$/);
  expect(table.day.day <= '2026-12-01').toBe(true);
  await page.goto('/football/?view=slate');
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  const slate = await copy();
  expect(slate.types).toContain('image/png');
  expect(slate.day).toBeUndefined();
  expect(errors).toEqual([]);
});
