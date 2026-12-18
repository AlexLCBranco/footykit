// FK-140: the Slate has no "Pop out live scores" button (and no live scores window) and no "⏱ Countdown" button, on
// any Slate; nothing is left in their place (the Place switch sits at the header's right edge), and the cards still
// show their scores.
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  // the day's live data: Man City–Fulham finished 2–1
  await page.route(/\/api\/day\?/, (route) => route.fulfill({ json: { date: new URL(route.request().url()).searchParams.get('date'), fetchedAt: '2026-11-21T15:00:00Z', odds: {}, matches: [
    { id: '401879233', t: '2026-11-21T12:30Z', c: 'eng.1', st: 'post', h: '382', a: '370', hs: 2, as: 1 },
  ] } }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  return errors;
}

async function noButtons(page: Page) {
  const header = page.locator('.fk-slate-header');
  await expect(header).toBeVisible();
  await expect(page.getByTestId('popout-button')).toHaveCount(0);
  await expect(page.getByTestId('countdown-button')).toHaveCount(0);
  await expect(page.getByText(/live scores/i)).toHaveCount(0);
  await expect(page.getByText(/Countdown/)).toHaveCount(0);
  // the header holds only its label and the two switches
  expect(await header.locator(':scope > *').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(['slate-header', 'place-mode', 'ha-look']);
  // no gap: the Place switch sits at the header's right edge (inside its padding)
  const h = (await header.boundingBox())!, sw = (await page.getByTestId('place-mode').boundingBox())!;
  const pad = await header.evaluate((e) => parseFloat(getComputedStyle(e).paddingRight) + parseFloat(getComputedStyle(e).borderRightWidth));
  expect(Math.abs(h.x + h.width - pad - (sw.x + sw.width))).toBeLessThan(1.5);
}

test('no live scores button, no Countdown button, no gap, on every Slate; the cards still show their scores', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  await noButtons(page);
  const card = page.locator('[data-testid="slate-card"][data-match-id="401879233"]');
  await expect(card.getByTestId('card-score')).toHaveText(['2', '1']);
  // a competition's Slate
  await page.goto('/football/?view=slate&comp=eng.1');
  await expect(page.getByTestId('slate-card').first()).toBeVisible();
  await noButtons(page);
  // "My Slate", with one picked match
  await page.locator('[data-testid="slate-card"][data-match-id="401879233"]').getByTestId('pick-star').click();
  await page.goto('/football/?view=slate&mine=1');
  await expect(page.getByTestId('slate-card')).toHaveCount(1);
  await noButtons(page);
  expect(errors).toEqual([]);
});
