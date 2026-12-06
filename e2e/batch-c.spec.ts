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
  // a UCL matchday and FIFA windows are marked too (FIFA as before)
  await expect(cal.locator('[data-testid="big-day"][data-day="2026-11-24"]')).toHaveText('UCL matchday 5');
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
