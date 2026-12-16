// FK-128: the Rules box. Opened from the competition page's "Rules" button on a league, a two-match cup and a one-match
// cup: it shows, fits the owner's window without a scroll bar, leaves the page where it was, and closes. A Slate card's
// competition pop-up opens it with R. An edition with nothing written says so. "Now" 2026-12-01, the recorded snapshot.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-12-01T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** The box fits inside the window and has no scroll bar of its own. */
const fits = (page: Page) => page.getByTestId('rules-box').evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { inWindow: r.top >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth, noScroll: el.scrollHeight <= el.clientHeight + 1 };
});

for (const [what, search, comp, words] of [
  ['a league', '?view=table&league=eng.1', 'eng.1', /Each team plays every other team twice/],
  ['a two-match cup', '?view=cups&cup=bra.copa_do_brazil', 'bra.copa_do_brazil', /2 games, one at each club's ground/],
  ['a one-match cup', '?view=cups&cup=eng.fa', 'eng.fa', /Final: 1 game\. At Wembley/],
] as const) {
  test(`FK-128: Rules on ${what} shows, fits, keeps the page still, closes`, async ({ page }) => {
    const errors = await open(page, search);
    const btn = page.getByTestId('rules-btn');
    await expect(btn).toBeVisible();
    // the page has drawn its table or bracket
    await expect(page.locator('.fk-capture')).not.toContainText('Loading');
    const where = () => page.locator('.fk-capture').evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, scrollY: window.scrollY }; });
    const before = await where();
    await btn.click();
    const box = page.getByTestId('rules-box');
    await expect(box).toBeVisible();
    await expect(box).toHaveAttribute('data-comp', comp);
    await expect(box).toContainText(words);
    await expect(page.getByTestId('rules-source')).toContainText(/Checked on 16 December 2026/);
    // the same questions in the same order: "How it works" first
    await expect(page.getByTestId('rules-q').first()).toHaveAttribute('data-q', 'shape');
    expect(await fits(page)).toEqual({ inWindow: true, noScroll: true });
    // opening it moved nothing on the page
    expect(await where()).toEqual(before);
    await page.getByTestId('rules-close').click();
    await expect(box).toHaveCount(0);
    // Escape closes it too
    await btn.click();
    await expect(box).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(box).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('FK-128: the Champions League and the Libertadores fit too (the longest boxes)', async ({ page }) => {
  for (const search of ['?view=ucl', '?view=cups&cup=conmebol.libertadores', '?view=table&league=ita.1', '?view=wc&year=2026']) {
    await open(page, search);
    await page.getByTestId('rules-btn').click();
    await expect(page.getByTestId('rules-box')).toBeVisible();
    expect(await fits(page), search).toEqual({ inWindow: true, noScroll: true });
  }
});

test('FK-128: an edition with nothing written says so; a page about no one competition has no Rules button', async ({ page }) => {
  await open(page, '?view=wc&year=1930');
  await page.getByTestId('rules-btn').click();
  await expect(page.getByTestId('rules-none')).toContainText('not written here yet');
  await open(page, '?view=day');
  await expect(page.getByTestId('rules-btn')).toHaveCount(0);
});

test('FK-128: a Slate card\'s competition pop-up opens the rules with R', async ({ page }) => {
  await open(page, '?view=slate&comp=eng.1&date=2026-12-03');
  const mark = page.getByTestId('comp-link').first();
  await expect(mark).toBeVisible();
  await mark.hover();
  await expect(page.getByTestId('comp-popup')).toContainText('Press R: how the Premier League works');
  await page.keyboard.press('r');
  const box = page.getByTestId('rules-box');
  await expect(box).toBeVisible();
  await expect(box).toHaveAttribute('data-comp', 'eng.1');
  await expect(box).toHaveAttribute('data-edition', '2026-27');
});
