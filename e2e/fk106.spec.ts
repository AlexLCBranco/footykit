// FK-106: the two-row menu. The header stays 92 px (36 + 38) on every page; the four main sections are always on screen;
// one click on "Slate" opens a Slate from anywhere; every place of the old header is at most two clicks away; the
// parts that don't fit are in "More" (the lit one never is); the page's controls never overlap the parts.
import { expect, test, type Page } from '@playwright/test';
import { litPart, part, section } from './menu';

const NOW = '2026-11-21T15:00:00Z';
const LEAGUES = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const PAGES = ['', '?view=slate', '?view=slate&mine=1', '?view=slate&comp=eng.1', '?view=slate&comp=uefa.champions', '?view=clubs', '?view=cal&team=359&span=month', '?view=list&team=2029',
  '?view=table&league=eng.1', '?view=relegation&league=bra.1', '?view=league&comp=eng.1&mode=cal', '?view=rounds&league=bra.1', '?view=grid&league=bra.1', '?view=whatif&league=eng.1', '?view=history&comp=eng.1', '?view=ucl', '?view=whatif',
  '?view=league&comp=uefa.champions&mode=cal', '?view=cups&cup=eng.fa', '?view=wc&year=2022', '?view=wc&year=2026&sim=1', '?view=trailing'];

const measure = (page: Page) => page.evaluate(() => {
  const head = document.querySelector('[data-testid="top-bar"]')!;
  const [top, second] = [...head.children].map((c) => c.getBoundingClientRect().height);
  const line = document.querySelector('[data-testid="sub-nav"]')!.getBoundingClientRect();
  const ctl = document.querySelector('.fk-head-controls')?.getBoundingClientRect();
  return { h: head.getBoundingClientRect().height, top, second, partsRight: line.right, controlsLeft: ctl?.left, controlsRight: ctl?.right, wide: document.documentElement.scrollWidth > window.innerWidth };
});

test('the header is 92 px (36 + 38) on every page, the main sections always on screen, the controls clear of the parts', async ({ page }) => {
  test.setTimeout(90_000); // one full load per page of the list
  const errors = await open(page);
  for (const q of PAGES) {
    await page.goto(`/football/${q}`);
    await expect(page.getByTestId('footy')).toBeVisible();
    await expect(page.getByTestId('sections').getByRole('button'), q).toHaveText(['Slate', 'Matches', 'Leagues', 'Tables', 'Tools']);
    await expect(page.getByTestId('sections').locator('[aria-current="page"]'), q).toHaveCount(1);
    await expect(litPart(page), q).toHaveCount(1);
    const m = await measure(page);
    expect([m.h, m.top, m.second], q).toEqual([92, 36, 38]);
    expect(m.controlsLeft, q).toBeDefined(); // a full-size window: every page's controls sit in the header
    expect(m.partsRight, q).toBeLessThanOrEqual(m.controlsLeft!);
    expect(m.wide, q).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('each section at the narrowest window that keeps its controls in the header: nothing overlaps, no sideways scroll', async ({ page }) => {
  await open(page);
  const cases: [string, number][] = [['?view=slate&comp=uefa.champions', 1200], ['?view=cal&team=359&span=2', 1320], ['?view=list&team=359', 1320], ['?view=league&comp=uefa.champions&mode=cal', 1300], ['?view=league&comp=bra.1&mode=cal', 1300], ['?view=rounds&league=bra.1', 1300], ['?view=grid&league=eng.1', 1300], ['?view=league&comp=bra.copa_do_brazil&mode=cal', 1300], ['?view=trailing', 700]];
  for (const [q, w] of cases) {
    await page.setViewportSize({ width: w + 80, height: 900 }); // the widget is the window less the page's side room
    await page.goto(`/football/${q}`);
    await expect(page.getByTestId('footy')).toBeVisible();
    const m = await measure(page);
    expect(m.controlsLeft, q).toBeDefined();
    expect(m.partsRight, q).toBeLessThanOrEqual(m.controlsLeft!);
    expect(m.wide, q).toBe(false);
    expect(m.h, q).toBe(92);
  }
});

test('one click on "Slate" opens a Slate from a club page, a league table and Tools', async ({ page }) => {
  await open(page);
  for (const q of ['?view=cal&team=359&span=month', '?view=table&league=eng.1', '?view=trailing']) {
    await page.goto(`/football/${q}`);
    await section(page, 'slate');
    await expect(page.getByTestId('slate-card').first(), q).toBeVisible();
    await expect(page).toHaveTitle(/^All matches/);
    await expect(litPart(page)).toHaveAttribute('data-value', 'all');
  }
});

test('every place of the old header is at most two clicks away, from any page', async ({ page }) => {
  await open(page);
  for (const q of ['?view=trailing', '?view=cal&team=359&span=month', '?view=wc&year=2022', '?view=slate&comp=eng.1']) {
    const from = async () => { await page.goto(`/football/${q}`); await expect(page.getByTestId('footy')).toBeVisible(); };
    await from(); await section(page, 'matches'); await expect(page, q).toHaveTitle(/^Day/); // Today: one click
    await from(); await section(page, 'slate'); await expect(page, q).toHaveTitle(/^All matches/);
    await from(); await section(page, 'matches'); await part(page, 'clubs'); await expect(page.getByTestId('clubs-page'), q).toBeVisible();
    await from(); await section(page, 'tables'); await expect(page, q).toHaveTitle(/table|League phase|Bracket|World Cup|Champions League/);
    await from(); await section(page, 'tables'); await part(page, 'uefa.champions'); await expect(page, q).toHaveTitle(/^Champions League/);
    await from(); await section(page, 'tools'); await expect(page, q).toHaveTitle(/goals while trailing/);
  }
  // on Tables every league is on the row (one click) and every How is one click
  await page.goto('/football/?view=table&league=eng.1');
  for (const l of LEAGUES) await expect(page.locator(`[data-testid="sub-nav"] > [data-value="${l}"]`)).toBeVisible();
  for (const h of ['Relegation', 'Simulator', 'History', 'Table']) {
    await page.getByTestId('how').getByRole('tab', { name: h, exact: true }).click();
    await expect(page.getByTestId('how').getByRole('tab', { name: h, exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(litPart(page)).toHaveAttribute('data-value', 'eng.1');
  }
  // a competition's Slate: its table is one click away
  await page.goto('/football/?view=slate&comp=ita.1');
  await page.getByTestId('how').getByRole('tab', { name: 'Table', exact: true }).click();
  await expect(page).toHaveTitle(/^Serie A table/);
  await expect(page.getByTestId('section-tables')).toHaveAttribute('aria-current', 'page');
});

test('"More" holds the parts that do not fit; the lit one stays on the row; a club is lit with its logo and an ×', async ({ page }) => {
  await open(page, '?view=table&league=eng.1');
  await page.getByTestId('sub-more').click();
  const inMore = await page.getByTestId('sub-more-menu').locator('[data-value]').evaluateAll((els) => els.map((e) => e.getAttribute('data-value')));
  expect(inMore.length).toBeGreaterThan(0);
  expect(inMore).toContain('fifa.world');
  await page.getByTestId('sub-more-menu').locator('[data-value="fifa.world"]').click();
  await expect(page).toHaveTitle(/^World Cup/);
  await expect(litPart(page)).toHaveAttribute('data-value', 'fifa.world'); // out of "More" now that it is open
  await page.getByTestId('sub-more').click();
  await expect(page.getByTestId('sub-more-menu').locator('[data-value="fifa.world"]')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto('/football/?view=cal&team=359&span=month');
  const club = litPart(page);
  await expect(club).toHaveAttribute('data-value', '359');
  await expect(club.locator('img')).toHaveCount(1);
  await club.getByTestId('sub-close').click();
  await expect(page.getByTestId('clubs-page')).toBeVisible();
  await expect(litPart(page)).toHaveAttribute('data-value', 'clubs');
});

test('old addresses, back / forward and Go anywhere keep working', async ({ page }) => {
  await open(page, '?view=ucl&tab=pots');
  await expect(page.getByTestId('section-tables')).toHaveAttribute('aria-current', 'page');
  await expect(litPart(page)).toHaveAttribute('data-value', 'uefa.champions');
  await section(page, 'slate');
  await expect(page).toHaveTitle(/^All matches/);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/view=ucl&tab=pots/);
  await page.getByRole('button', { name: 'Forward', exact: true }).click();
  await expect(page).toHaveTitle(/^All matches/);
  await page.keyboard.press('Control+k');
  await page.getByTestId('go-input').fill('bundesliga');
  await page.keyboard.press('Enter');
  await expect(page).toHaveTitle(/^Bundesliga table/);
  await expect(litPart(page)).toHaveAttribute('data-value', 'ger.1');
});
