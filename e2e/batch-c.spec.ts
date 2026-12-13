// Batch C (FK-84 big days, FK-86 cup border colours, FK-91 match links). Same setup as features.spec.ts: "now" fixed
// at 2026-11-21 12:00 Brazil time, the recorded snapshot, nothing from ESPN.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
const PALMEIRAS = '2029';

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

test('FK-84: a club calendar shows a final\'s label; a click opens that day\'s Slate; back returns; the label stays out of copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page, `?view=cal&team=${PALMEIRAS}&span=month`);
  const cal = page.getByTestId('team-calendar');
  await expect(cal).toBeVisible();
  const label = cal.locator('[data-testid="big-day"][data-day="2026-11-28"]');
  await expect(label).toHaveText('Libertadores final');
  await expect(label).toHaveAttribute('data-kind', 'final');
  // the hover says why in a plain sentence, and what a click does
  await expect(label).toHaveAttribute('title', /^Libertadores final: Palmeiras play Estudiantes de La Plata, the winner lifts the cup\.\nClick to open this day’s Slate/);
  // FK-126: a UCL matchday is not marked on a club that doesn't play the Champions League
  await expect(cal.locator('[data-testid="big-day"][data-day="2026-11-24"]')).toHaveCount(0);
  // never in a copied image: tagged for the capture to skip, and the copy still works
  await expect(label).toHaveAttribute('data-capture-exclude', 'true');
  await page.getByTestId('top-bar').getByTestId('copy').click();
  await expect(page.getByTestId('top-bar').getByTestId('copy')).toHaveText('✓');

  await label.click();
  await expect(page).toHaveURL(/view=slate&date=2026-11-28/);
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`view=cal&team=${PALMEIRAS}`));
  await expect(page.getByTestId('team-calendar')).toBeVisible();
  expect(errors).toEqual([]);
});

test('FK-84: the club List, the League view and the day strip show the labels too', async ({ page }) => {
  const errors = await open(page, `?view=list&team=${PALMEIRAS}`);
  await expect(page.locator('[data-testid="big-day"][data-day="2026-11-28"]').first()).toHaveText('Libertadores final');

  // (a fresh visit opens on today, Nov 21: the Sudamericana final's day)
  await page.goto('/football/?view=league&comp=conmebol.sudamericana&mode=cal');
  await expect(page.locator('[data-testid="league-cal-day"][data-day="2026-11-21"] [data-testid="big-day"]')).toHaveText('Sudamericana final');
  await page.goto('/football/?view=league&comp=conmebol.sudamericana');
  await expect(page.locator('[data-testid="league-day"] [data-testid="big-day"]')).toHaveText('Sudamericana final');

  await page.goto('/football/?view=slate');
  const strip = page.getByTestId('day-strip');
  await expect(strip.locator('[data-testid="big-day"][data-day="2026-11-28"]')).toHaveText('Libertadores final');
  // in the strip the label opens the Slate of its day (not the strip day's own click)
  await strip.locator('[data-testid="big-day"][data-day="2026-11-28"]').click();
  await expect(page).toHaveURL(/view=slate&date=2026-11-28/);
  expect(errors).toEqual([]);
});

test('FK-86: strip borders: two cups differ, two leagues share one grey (played and to come), card still 561 × 96, same in a copy, the ⓘ key lists the cups', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page, '?view=slate');
  const cards = page.getByTestId('slate-card');
  await expect(cards.first()).toBeVisible();
  const box = await cards.first().boundingBox();
  expect(Math.round(box!.width)).toBe(561);
  expect(Math.round(box!.height)).toBe(96);

  type Sq = { comp: string; border: string; played: boolean; shadow: string };
  const read = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="slate-card"] [data-testid="form-game"]:not([data-now])')].map((s) => {
    const el = s as HTMLElement;
    return { comp: el.dataset.comp!, border: el.dataset.border!, played: !!el.dataset.result, shadow: getComputedStyle(el).boxShadow };
  })) as Promise<Sq[]>;
  // league squares of two different leagues have the same border: to come on Sat Nov 21 (today), played on Sun Nov 8
  // (the fixture's results end on Nov 14, and Nov 13–16 was a FIFA window)
  const leagues = async (played: boolean) => {
    const lg = (await read()).filter((s) => s.border === 'league' && s.played === played);
    expect(new Set(lg.map((s) => s.comp)).size, `two leagues, played=${played}`).toBeGreaterThanOrEqual(2);
    expect(new Set(lg.map((s) => s.shadow)).size).toBe(1);
    return lg[0]!.shadow;
  };
  const leagueShadow = await leagues(false);
  await page.getByLabel('Pick a date').fill('2026-11-08');
  await expect(page.getByTestId('date-text')).toContainText('Nov 8');
  await expect(cards.first()).toBeVisible();
  expect(await leagues(true)).toBe(leagueShadow);

  // Sat Nov 28: Brazilian clubs with a state championship, Copa do Brasil and Libertadores games around it
  await page.getByLabel('Pick a date').fill('2026-11-28');
  await expect(page.getByTestId('date-text')).toContainText('Nov 28');
  await expect(cards.first()).toBeVisible();
  const strips = await page.locator('[data-testid="strip"]').evaluateAll((els) => els.map((e) => [...e.querySelectorAll<HTMLElement>('[data-testid="form-game"]:not([data-now])')]
    .filter((s) => s.dataset.border !== 'league').map((s) => ({ comp: s.dataset.comp!, shadow: getComputedStyle(s).boxShadow }))));
  const two = strips.find((l) => new Set(l.map((x) => x.comp)).size >= 2);
  expect(two, 'a strip with two different cups').toBeDefined();
  const [a, b] = [two![0]!, two!.find((x) => x.comp !== two![0]!.comp)!];
  expect(a.shadow).not.toBe(b.shadow);
  expect(a.shadow).not.toBe(leagueShadow);
  expect((await cards.first().boundingBox())!.height).toBeCloseTo(96, 0);

  // the copy draws the same borders (read while the capture is drawn)
  const sq = await read();
  await page.evaluate(() => {
    const w = window as unknown as { __fkBorders?: string[] };
    new MutationObserver(() => {
      const root = document.querySelector('.fk-capturing');
      if (!root || w.__fkBorders) return;
      w.__fkBorders = [...root.querySelectorAll<HTMLElement>('[data-testid="slate-card"] [data-testid="form-game"]:not([data-now])')].map((s) => getComputedStyle(s).boxShadow);
    }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
  });
  await page.getByTestId('top-bar').getByTestId('copy').click();
  await expect(page.getByTestId('top-bar').getByTestId('copy')).toHaveText('✓');
  const inCopy = await page.evaluate(() => (window as unknown as { __fkBorders?: string[] }).__fkBorders!);
  expect(inCopy).toEqual(sq.map((s) => s.shadow));

  // the hover names the competition
  await expect(page.locator('[data-testid="strip-slot"][data-count]').first()).toHaveAttribute('title', /\(\w{3} \d+, [^)]+\)/);
  // the ⓘ key lists each cup with its colour
  await page.getByTestId('bar-info').click();
  const key = page.getByTestId('comp-colors-key');
  await expect(key).toContainText('Libertadores');
  await expect(key.locator('[data-comp="conmebol.sudamericana"]')).toContainText('Sudamericana');
  expect(await key.locator('[data-comp]').count()).toBeGreaterThanOrEqual(25);
  expect(errors).toEqual([]);
});
