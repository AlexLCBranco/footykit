// FK-109: game squares of clubs footykit has no logo file for (Toluca's opponents in the owner's screenshot): ESPN's
// picture, else the short name drawn to fit; never letters spilling out of the square or over the score.
// The e2e build points ESPN's image server at the preview server's /football/test-cdn (playwright.config.ts), which
// answers "no picture"; a test that wants one routes it. Same setup as batch-a.spec.ts.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
/** a played game's square (this match's own square holds the competition's icon) */
const SQ = '.fk-fgstrip [data-testid="form-game"][data-result]:not([data-now])';
const OWN_LOGO = /\/football\/logos\/\d+\.png$/;

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  // every team is a club footykit has no logo file for
  await page.route(OWN_LOGO, (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** Each played game square: its box, its badge's (picture or words) box, and its score tab's box. */
const squares = (page: Page) => page.locator(SQ).evaluateAll((els) => els.map((e) => {
  const r = (x: Element | null) => (x ? x.getBoundingClientRect().toJSON() as DOMRect : null);
  const badge = e.querySelector('img, [data-testid="crest-text"]');
  return { sq: r(e)!, badge: r(badge), kind: badge?.tagName.toLowerCase(), src: badge?.getAttribute('src') ?? '', score: r(e.querySelector('[data-testid="form-score"]')), wider: [...e.children].some((c) => c.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.5) };
}));

for (const [name, search] of [['all-matches Slate', '?view=slate']] as const) {
  test(`FK-109: no picture anywhere: every square holds the club's short name, inside the square and above the score (${name})`, async ({ page }) => {
    const errors = await open(page, search);
    await page.locator(SQ).first().scrollIntoViewIfNeeded();
    await expect(page.getByTestId('crest-text').first()).toBeVisible();
    // lazy pictures below the fold: bring every row in so each square has tried both sources
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await squares(page)).filter((s) => s.kind === 'img').length).toBe(0);
    const all = await squares(page);
    expect(all.length).toBeGreaterThan(10);
    for (const s of all) {
      expect(s.kind).toBe('svg');
      expect(s.wider).toBe(false);
      expect(s.badge!.left).toBeGreaterThanOrEqual(s.sq.left - 0.5);
      expect(s.badge!.right).toBeLessThanOrEqual(s.sq.right + 0.5);
      expect(s.badge!.top).toBeGreaterThanOrEqual(s.sq.top - 0.5);
      expect(s.badge!.bottom).toBeLessThanOrEqual(s.score!.top + 0.5);
    }
    // the words really fit: the drawn text is no wider than its box
    const fit = await page.getByTestId('crest-text').evaluateAll((svgs) => svgs.map((svg) => {
      const t = svg.querySelector('text')!.getBoundingClientRect(), b = svg.getBoundingClientRect();
      return t.width <= b.width + 0.5 && t.left >= b.left - 0.5;
    }));
    expect(fit.every(Boolean)).toBe(true);
    // the hover still says the full name, the score and the competition
    const tip = await page.locator(SQ).first().evaluate((e) => e.closest('[title]')!.getAttribute('title'));
    expect(tip).toMatch(/(Won|Lost|Drew|won|lost|drew) .*\d+-\d+/);
    expect(tip).toMatch(/\(.+\)/);
    await page.screenshot({ path: `test-output/fk109/${name.replace(/\W+/g, '-').toLowerCase()}-names.png` });
    expect(errors).toEqual([]);
  });
}

test('FK-109: a club footykit has no file for gets ESPN\'s picture of its badge in the square', async ({ page }) => {
  const png = readFileSync('public/logos/359.png');
  await page.route(/\/football\/test-cdn\/combiner\/i/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: png }));
  const errors = await open(page, '?view=slate');
  await expect(page.locator(`${SQ} img`).first()).toBeVisible();
  const all = await squares(page);
  const pics = all.filter((s) => s.kind === 'img');
  expect(pics.length).toBeGreaterThan(10);
  for (const s of pics) {
    expect(s.src).toContain('/football/test-cdn/combiner/i?img=%2Fi%2Fteamlogos%2Fsoccer%2F500%2F');
    expect(s.wider).toBe(false);
    expect(s.badge!.bottom).toBeLessThanOrEqual(s.score!.top + 0.5);
  }
  expect(errors).toEqual([]);
});
