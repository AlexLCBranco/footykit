// FK-75: every control above the header line. Checked at the owner's window (1912 × 913) on a club's month (Palmeiras),
// then on every page of every section. FK-106: the controls sit at the right of the second row, after the section's
// parts; the leagues and cups are parts of Tables (no box), "Clubs" and the open club's × replace "All clubs".
// Same setup as nav.spec.ts.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { litPart, part, section } from './menu';

const NOW = '2026-11-21T15:00:00Z';
const PALMEIRAS = '2029';

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.setViewportSize({ width: 1912, height: 913 });
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** Where the header and its controls are, and what (if anything) sits between the header line and the page's content. */
const layout = (page: Page) => page.evaluate(() => {
  const r = (e: Element) => e.getBoundingClientRect();
  const header = document.querySelector('[data-testid="top-bar"]')!, h = r(header);
  const rows = document.querySelector('[data-testid="page-rows"]')!;
  const tabs = r(document.querySelector('[data-testid="sub-nav"]')!);
  const kids = [...rows.children].map(r);
  return {
    height: h.height,
    inHeader: header.contains(rows),
    labels: document.querySelectorAll('.fk-prow-label').length,
    // every control inside the header's box, on the parts' line after them, left to right without touching, none squeezed
    inside: kids.every((k) => k.top >= tabs.top - 1 && k.bottom <= h.bottom && k.left >= tabs.right && k.right <= h.right - 16),
    inOrder: kids.every((k, i) => i === 0 || k.left >= kids[i - 1]!.right),
    cut: [...rows.querySelectorAll('button, .fk-date-text, label, input.fk-club-input')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
    spare: Math.round(h.right - 16 - Math.max(...kids.map((k) => k.right))),
    headerOverflows: header.scrollWidth > header.clientWidth,
    // the first thing under the header is the page's content
    next: (header.nextElementSibling as HTMLElement).className,
    scrolls: document.documentElement.scrollHeight > innerHeight,
  };
});

test("FK-75: a club's month at 1912 × 913: header 92 px, no control row under the line, the club's × leaves it, no page scroll", async ({ page }) => {
  const errors = await open(page, `?view=cal&team=${PALMEIRAS}&span=month`);
  await expect(page.getByTestId('cal-match').first()).toBeVisible();
  const l = await layout(page);
  expect(l).toMatchObject({ height: 92, inHeader: true, labels: 0, inside: true, inOrder: true, cut: 0, headerOverflows: false, scrolls: false });
  expect(l.next).toContain('fk-capture');
  // the order on the second row: club box · Calendar / List · 1 week / 2 weeks / Month · the dates
  const order = await page.getByTestId('page-rows').evaluate((el) => ['scope-picker', 'team-views', 'span', 'date-text', 'today'].map((t) => el.querySelector(`[data-testid="${t}"]`)!.getBoundingClientRect().left));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await expect(page.getByTestId('club-clear')).toHaveCount(0);
  // the freed height went to the calendar: it starts right under the header's row of weekday names
  expect((await page.locator('.fk-capture').boundingBox())!.y).toBeLessThan(120);

  await expect(litPart(page)).toHaveAttribute('data-value', PALMEIRAS);
  await page.getByTestId('sub-close').click();
  await expect(page).toHaveTitle('Clubs — FootyKit');
  await expect(page.getByTestId('clubs-page')).toBeVisible();
  await expect(litPart(page)).toHaveAttribute('data-value', 'clubs'); // "Clubs" lit, still on screen
  expect((await layout(page)).inside).toBe(true);
  // a club picked from there: lit in its place
  await page.getByTestId('club-chip').filter({ hasText: /^Palmeiras$/ }).click();
  await expect(litPart(page)).toHaveAttribute('data-value', PALMEIRAS);
  expect(errors).toEqual([]);
});

test('FK-75: on every page of every section the controls sit in the second row; the header stays 92 px and nothing is cut', async ({ page }) => {
  const errors = await open(page);
  mkdirSync('test-output/fk75', { recursive: true });
  const pages: [string, string][] = [
    ['today-list', ''], ['all-matches', '?view=slate'], ['my-slate', '?view=slate&mine=1'], ['league-slate', '?view=slate&comp=eng.1'], ['cup-slate', '?view=slate&comp=uefa.champions'], ['clubs', '?view=clubs'],
    ['club-month', `?view=cal&team=${PALMEIRAS}&span=month`], ['club-2-weeks', `?view=cal&team=${PALMEIRAS}&span=2`], ['club-list', `?view=list&team=${PALMEIRAS}`],
    ['league-table', '?view=table&league=eng.1'], ['league-relegation', '?view=relegation&league=bra.1'], ['league-list', '?view=rounds&league=bra.1'], ['league-grid', '?view=grid&league=eng.1'], ['league-calendar', '?view=league&comp=eng.1'], ['league-calendar-week', '?view=league&comp=bra.1&mode=cal'],
    ['league-simulator', '?view=whatif&league=eng.1'], ['league-history', '?view=history&comp=eng.1'],
    ['ucl', '?view=ucl'], ['ucl-simulator', '?view=whatif'], ['cup', '?view=cups&cup=conmebol.sudamericana'], ['cup-calendar', '?view=league&comp=eng.league_cup'], ['cup-history', '?view=history&comp=uefa.champions'],
    ['world-cup', '?view=wc&year=2026'], ['world-cup-simulator', '?view=wc&year=2022&sim=1'], ['tools', '?view=trailing&comp=conmebol.sudamericana'],
  ];
  const out: string[] = [];
  for (const [name, search] of pages) {
    await page.goto(`/football/${search}`);
    // FK-111: on Today, All matches and My Slate the only control was the day picker, now under the menu: no controls there
    if (['today-list', 'all-matches', 'my-slate'].includes(name)) { await expect(page.getByTestId('day-picker')).toBeVisible(); await expect(page.locator('.fk-head-controls > *')).toHaveCount(0); continue; }
    await expect(page.getByTestId('page-rows'), name).toBeVisible();
    const l = await layout(page);
    expect(l, name).toMatchObject({ height: 92, inHeader: true, headerOverflows: false, labels: 0, inside: true, inOrder: true, cut: 0 });
    expect(l.spare, name).toBeGreaterThanOrEqual(0);
    out.push(`${name} ${l.spare}`);
    await page.screenshot({ path: `test-output/fk75/${name}.png` });
  }
  console.log(`FK-75 px spare in the second row at 1912: ${out.join(' · ')}`);
  expect(errors).toEqual([]);
});

test('FK-75: the controls work from the header (dates, span, List, the Slate); FK-98: the notes switch is on the bar under it', async ({ page }) => {
  const errors = await open(page, `?view=cal&team=${PALMEIRAS}&span=month`);
  const header = page.getByTestId('top-bar');
  await header.getByLabel('Next').click();
  await expect(header.getByTestId('date-text')).toHaveText('December 2026');
  await header.getByTestId('today').click();
  await expect(header.getByTestId('date-text')).toHaveText('November 2026');
  await header.getByTestId('span').getByRole('tab', { name: '1 week' }).click();
  await expect(page).toHaveTitle(/^PAL schedule · Nov 16 – 22/);
  await header.getByTestId('team-views').getByRole('tab', { name: 'List' }).click();
  await expect(page).toHaveTitle(/^PAL list/);
  await expect(header.getByTestId('show-rest')).toBeVisible();
  await section(page, 'slate');
  await expect(page).toHaveTitle(/^All matches · /);
  // FK-98: showing / hiding the notes moved to the notes bar above the cards: nothing of it is in the header
  await expect(header.getByTestId('notes-hide')).toHaveCount(0);
  await expect(page.getByTestId('notes-tools').getByTestId('notes-hide')).toBeVisible();
  expect(Math.round((await header.boundingBox())!.height)).toBe(92);
  expect(errors).toEqual([]);
});

test('FK-75: a window too narrow for the second row keeps the controls under the header instead of cutting them off', async ({ page }) => {
  const errors = await open(page, `?view=cal&team=${PALMEIRAS}&span=month`);
  await page.setViewportSize({ width: 1200, height: 913 });
  await expect.poll(async () => (await layout(page)).inHeader).toBe(false);
  const l = await layout(page);
  expect(l).toMatchObject({ height: 92, headerOverflows: false });
  await expect(page.locator('[data-testid="sub-nav"] > [data-value="clubs"]')).toBeVisible();
  expect(errors).toEqual([]);
});

/** The entries of an open competition box, as [value, name] (the name alone: the logo beside it is a picture, or a 🏆 where there is none). */
const listed = (page: Page, row: string) => page.getByTestId(row).getByRole('option').evaluateAll((els) => els.map((e) => [e.getAttribute('data-value'), e.lastElementChild!.textContent] as const));
const CUPS = ['uefa.champions', 'conmebol.libertadores', 'conmebol.sudamericana', 'bra.copa_do_brazil', 'eng.fa', 'eng.league_cup', 'esp.copa_del_rey', 'ita.coppa_italia', 'ger.dfb_pokal', 'fra.coupe_de_france', 'fifa.world'];

/** Leagues' ways of looking (FK-144) */
const HOWS = ['List', 'Calendar', 'Grid'];
test('FK-75: a league on its Calendar: header 92 px, nothing under the line, another league picked on the row keeps the view', async ({ page }) => {
  const errors = await open(page, '?view=league&comp=eng.1');
  await expect(page.getByTestId('league-view')).toBeVisible();
  const l = await layout(page);
  expect(l).toMatchObject({ height: 92, inHeader: true, labels: 0, inside: true, inOrder: true, cut: 0, headerOverflows: false });
  expect(l.next).toContain('fk-capture');
  // the order on the second row: List / Calendar / Grid · Day / Week · the dates (FK-144: the league's Calendar is in Leagues)
  const order = await page.getByTestId('page-rows').evaluate((el) => ['how', 'league-modes', 'date-text', 'today'].map((t) => el.querySelector(`[data-testid="${t}"]`)!.getBoundingClientRect().left));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await expect(page.getByTestId('how').getByRole('tab')).toHaveText(HOWS);
  await expect(litPart(page)).toHaveAttribute('data-value', 'eng.1');
  await expect(page.locator('.fk-chips')).toHaveCount(0);
  await part(page, 'bra.1');
  await expect(page).toHaveTitle(/^Brasileirão/);
  await expect(litPart(page)).toHaveAttribute('data-value', 'bra.1');
  await expect(page.getByTestId('how').locator('[aria-selected="true"]')).toHaveText('Calendar'); // the view is kept
  // the controls stay in the second row on every view (no jumping under the line)
  for (const h of [...HOWS, 'Calendar']) {
    await page.getByTestId('how').getByRole('tab', { name: h, exact: true }).click();
    await expect(page.getByTestId('how').locator('[aria-selected="true"]')).toHaveText(h);
    expect(await layout(page), h).toMatchObject({ height: 92, inHeader: true, inside: true, cut: 0 });
  }
  expect(errors).toEqual([]);
});

test('FK-75: the World Cup open: header 92 px, nothing under the line, every competition opens from the row', async ({ page }) => {
  const errors = await open(page, '?view=wc&year=2022');
  await expect(page.locator('[data-testid="wc-page"][data-year="2022"][data-ready]')).toBeVisible();
  const l = await layout(page);
  expect(l).toMatchObject({ height: 92, inHeader: true, labels: 0, inside: true, inOrder: true, cut: 0, headerOverflows: false });
  expect(l.next).toContain('fk-capture');
  // the World Cup's year box · the views
  const order = await page.getByTestId('page-rows').evaluate((el) => ['what-edition', 'how'].map((t) => el.querySelector(`[data-testid="${t}"]`)!.getBoundingClientRect().left));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await expect(litPart(page)).toHaveAttribute('data-value', 'fifa.world');
  await expect(page.getByTestId('what-edition').getByTestId('edition-now')).toHaveText('2022');
  await part(page, 'eng.fa');
  await expect(page).toHaveTitle('FA Cup — FootyKit');
  await expect(page.getByTestId('what-edition')).toHaveCount(0); // the year box is the World Cup's only
  expect(await layout(page)).toMatchObject({ height: 92, inHeader: true, inside: true, cut: 0 });
  for (const c of CUPS) {
    await part(page, c);
    await expect(litPart(page), c).toHaveAttribute('data-value', c);
    expect((await layout(page)).inHeader, c).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('FK-75: Tools: header 92 px, nothing under the line, the competition box lists every competition and picking one opens it', async ({ page }) => {
  const errors = await open(page, '?view=trailing');
  await expect(page.getByTestId('trailing-page')).toBeVisible();
  const l = await layout(page);
  expect(l).toMatchObject({ height: 92, inHeader: true, labels: 0, inside: true, inOrder: true, cut: 0, headerOverflows: false });
  expect(l.next).toContain('fk-capture');
  // "Trailing" is the lit part; the competition box is the page's control
  await expect(page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]')).toHaveText(['Trailing', 'Player']);
  await expect(litPart(page)).toHaveAttribute('data-value', 'trailing');
  const box = page.getByTestId('what-comp');
  await expect(box.getByTestId('comp-picker')).toHaveValue('Premier League');
  await box.getByTestId('comp-picker').click();
  expect((await listed(page, 'what-comp')).map(([, n]) => n)).toEqual(['Premier League', 'LaLiga', 'Serie A', 'Bundesliga', 'Ligue 1', 'Brasileirão', 'Champions League', 'Europa League', 'Conference League', 'Libertadores', 'Sudamericana', 'FA Cup', 'EFL Cup', 'DFB-Pokal', 'Coppa Italia']);
  await box.locator('[data-value="conmebol.libertadores"]').click();
  await expect(page.getByTestId('trailing-page')).toHaveAttribute('data-comp', 'conmebol.libertadores');
  await expect(box.getByTestId('comp-picker')).toHaveValue('Libertadores');
  expect(errors).toEqual([]);
});
