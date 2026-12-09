// Batch A (2026-12-09): FK-100 logos without the light disc, FK-101 home × away, FK-102 streak and last 5 for every
// team. Same setup as nav.spec.ts (recorded snapshot, frozen clock, no weather).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SNAP = JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as { teams: Record<string, { abbr: string }>; matches: { id: string; h: string; a: string; hs?: number; as?: number; st: string }[] };

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search = '', now = NOW) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

/** Every team logo on the page, with the lightest background found on it or its three nearest ancestors, and how much
 * of its box the image fills. */
const TEAM_LOGO = 'img[src*="/logos/"]:not([src*="/logos/c-"])';
const logos = (page: Page) => page.locator(TEAM_LOGO).evaluateAll((imgs) => imgs.map((img) => {
  let light = 0;
  let el: Element | null = img;
  for (let i = 0; i < 4 && el; i++, el = el.parentElement) {
    const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
    const [r = 0, g = 0, b = 0, a = 1] = m;
    if (m.length >= 3 && a > 0.2) light = Math.max(light, (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255);
  }
  const box = img.parentElement!.getBoundingClientRect(), own = img.getBoundingClientRect();
  return { src: (img as HTMLImageElement).src, light, fill: own.width / box.width, inLogoBox: img.parentElement!.classList.contains('fk-logo') };
}));

for (const [name, search] of [['Today list', ''], ['a Slate', '?view=slate'], ['Champions League table', '?view=ucl'], ['a league table', '?view=table&league=eng.1'], ['a club calendar', '?view=cal&team=359']] as const) {
  test(`FK-100: no team logo has a light background, and logos fill their box (${name})`, async ({ page }) => {
    const errors = await open(page, search);
    await expect(page.locator(TEAM_LOGO).first()).toBeVisible();
    const all = await logos(page);
    expect(all.length).toBeGreaterThan(0);
    for (const l of all) {
      expect(l.light, l.src).toBeLessThan(0.5);
      if (l.inLogoBox) expect(l.fill, l.src).toBeCloseTo(1, 1);
    }
    await page.screenshot({ path: `test-output/fk100/${name.replace(/\W+/g, '-').toLowerCase()}.png` });
    expect(errors).toEqual([]);
  });
}

/** Each one-line match row: its match id, the team names on the left and right, and the scores in order. */
const rows = (page: Page) => page.locator('.fk-line').evaluateAll((ls) => ls.map((l) => ({
  id: (l as HTMLElement).dataset.match!,
  left: l.querySelector('.fk-left .fk-team-name')?.textContent ?? '',
  right: l.querySelector('.fk-right .fk-team-name')?.textContent ?? '',
  scores: [...l.querySelectorAll('.fk-at .fk-score')].map((x) => Number(x.textContent)),
  sign: l.querySelector('.fk-at-sign')?.textContent,
})));

test('FK-101: on a day list the home club is always on the left, "×" between, the home score on the left', async ({ page }) => {
  // Sun 8 Nov, night (São Paulo): the day's league matches already played
  const errors = await open(page, '', '2026-11-09T01:30:00Z');
  await expect(page.getByTestId('match-row').first()).toBeVisible();
  const all = await rows(page);
  expect(all.length).toBeGreaterThan(5);
  let played = 0;
  for (const r of all) {
    const m = SNAP.matches.find((x) => x.id === r.id)!;
    expect(r.left, r.id).toBe(SNAP.teams[m.h]!.abbr);
    expect(r.right, r.id).toBe(SNAP.teams[m.a]!.abbr);
    expect(r.sign).toBe('×');
    if (r.scores.length) { played++; expect(r.scores, r.id).toEqual([m.hs, m.as]); }
  }
  expect(played).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('FK-101: on the Slate the home club is the first line; a league calendar cell reads HOME × AWAY', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  const cards = page.getByTestId('slate-card');
  await expect(cards.first()).toBeVisible();
  for (const c of await cards.all()) {
    const rowsOf = c.locator('.fk-card-row');
    await expect(rowsOf.first()).toHaveAttribute('data-side', 'home');
    await expect(rowsOf.last()).toHaveAttribute('data-side', 'away');
  }
  await page.goto('/football/?view=league&comp=eng.1&mode=cal');
  const cell = page.getByTestId('league-cal-game').first();
  await expect(cell).toBeVisible();
  const id = await cell.getAttribute('data-game-id');
  const m = SNAP.matches.find((x) => x.id === id)!;
  await expect(cell.locator('.fk-lv-teams')).toHaveText(new RegExp(`^${SNAP.teams[m.h]!.abbr} .*×.* ${SNAP.teams[m.a]!.abbr}$`));
  expect(errors).toEqual([]);
});

test('FK-102: a followed club against one that is not followed: both sides have the streak slot and five squares, the same width; the "×" is one straight column', async ({ page }) => {
  const errors = await open(page); // Sat Nov 21: Union Berlin (not followed) × RB Leipzig (followed), and more
  await expect(page.getByTestId('match-row').first()).toBeVisible();
  const rows = await page.locator('.fk-line').evaluateAll((ls) => ls.map((l) => {
    const side = (s: string) => {
      const el = l.querySelector(s)!;
      return { squares: el.querySelectorAll('.fk-form-sq').length, streak: el.querySelectorAll('.fk-streak').length, form: el.querySelector('[data-testid="form"]')?.getBoundingClientRect().width ?? 0, streakW: el.querySelector('.fk-streak')?.getBoundingClientRect().width ?? 0 };
    };
    const at = l.querySelector('.fk-at-sign')!.getBoundingClientRect();
    return { id: (l as HTMLElement).dataset.match!, left: side('.fk-left'), right: side('.fk-right'), x: at.left + at.width / 2 };
  }));
  expect(rows.length).toBeGreaterThan(5);
  const fol = new Set((JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as { clubs: { id: string }[] }).clubs.map((c) => c.id));
  const mixed = rows.filter((r) => { const m = SNAP.matches.find((x) => x.id === r.id)!; return fol.has(m.h) !== fol.has(m.a); });
  expect(mixed.length).toBeGreaterThan(0);
  for (const r of rows) {
    expect(r.left.squares, r.id).toBe(5);
    expect(r.right.squares, r.id).toBe(5);
    expect(r.left.streak, r.id).toBe(1);
    expect(r.right.streak, r.id).toBe(1);
    expect(r.left.form, r.id).toBeCloseTo(r.right.form, 0);
    expect(r.left.streakW, r.id).toBeCloseTo(r.right.streakW, 0);
    expect(Math.abs(r.x - rows[0]!.x), r.id).toBeLessThan(1.5);
  }
  // nothing is squeezed out: no team name in a row is cut short
  const cut = await page.locator('.fk-line .fk-team-name').evaluateAll((ns) => ns.filter((n) => n.scrollWidth > n.clientWidth + 0.5).map((n) => n.textContent));
  expect(cut).toEqual([]);
  // the club that is not followed has real results: Union Berlin's streak chip is filled
  const union = page.locator('.fk-line', { has: page.locator('.fk-team-name', { hasText: /^FCU$/ }) });
  await expect(union.locator('[data-testid="streak"]')).toHaveCount(2);
  await page.screenshot({ path: 'test-output/fk102/today-list.png' });

  // the Slate: both rows of every card have the streak slot and five game squares, in the same room
  await page.goto('/football/?view=slate');
  const cards = page.getByTestId('slate-card');
  await expect(cards.first()).toBeVisible();
  const shapes = await cards.evaluateAll((cs) => cs.map((c) => [...c.querySelectorAll('.fk-card-row')].map((r) => ({
    slots: r.querySelectorAll('[data-testid="strip-slot"]').length,
    strip: r.querySelector('[data-testid="strip"]')!.getBoundingClientRect().width,
    stripX: r.querySelector('[data-testid="strip"]')!.getBoundingClientRect().left,
    streak: r.querySelectorAll('.fk-card-streak').length,
  }))));
  for (const [h, a] of shapes) {
    expect(h!.slots).toBe(5);
    expect(a!.slots).toBe(5);
    expect(h!.streak).toBe(1);
    expect(a!.streak).toBe(1);
    expect(Math.abs(h!.strip - a!.strip)).toBeLessThan(1);
    expect(Math.abs(h!.stripX - a!.stripX)).toBeLessThan(1);
  }
  await page.screenshot({ path: 'test-output/fk102/slate.png' });
  expect(errors).toEqual([]);
});
