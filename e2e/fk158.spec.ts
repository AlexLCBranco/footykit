// FK-158: the dots after a club's name on a match open its matches around that one; a square opens that match's day.
// FK-165: the dots, never the name, and clear of the whole card (fk165.spec.ts has the rule).
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1900, height: 870 } });
async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('a Slate card\'s club: seven matches, this one marked, never over the other club; a square opens its day', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  const pop = page.getByTestId('around-popup');
  // Man City × Fulham, Nov 21; City also plays in the Champions League
  const card = page.locator('[data-testid="slate-card"][data-game-id="401879233"]');
  const name = (side: string) => card.locator(`[data-side="${side}"] .fk-card-team`);
  const dots = (side: string) => name(side).getByTestId('around-dots');
  for (const side of ['home', 'away']) {
    await dots(side).hover();
    await expect(pop).toBeVisible();
    await expect(pop.locator('[data-testid="around-match"][aria-current="true"]')).toHaveAttribute('data-match', '401879233');
    const [p, other] = [(await pop.boundingBox())!, (await name(side === 'home' ? 'away' : 'home').boundingBox())!];
    expect(p.y >= other.y + other.height || p.y + p.height <= other.y, `${side}: the other club is in sight`).toBe(true);
    expect(p.x >= 0 && p.x + p.width <= 1900).toBe(true);
    await page.screenshot({ path: `test-output/fk158/${side}.png` });
    await page.mouse.move(5, 860);
    await expect(pop).toHaveCount(0);
  }
  await dots('home').hover();
  await expect(pop.getByTestId('around-match')).toHaveCount(7);
  expect(await pop.locator('[data-comp="uefa.champions"]').count()).toBeGreaterThan(0);
  // into the window and on a square: it stays, and the click opens that day with the match outlined
  const next = pop.getByTestId('around-match').nth(4);
  const id = (await next.getAttribute('data-match'))!;
  await next.hover();
  await page.waitForTimeout(300);
  await next.click();
  await expect(pop).toHaveCount(0);
  await expect(page).toHaveURL(/view=slate/);
  await expect(page.locator(`[data-testid="slate-card"][data-game-id="${id}"]`)).toBeInViewport();
  await expect(page.getByTestId('selection-bar')).toBeVisible();
  await page.goBack();
  await expect(card).toBeVisible();
  // Esc closes; the name's own click is still the club's calendar
  await dots('home').hover();
  await expect(pop).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await name('home').click();
  await expect(page).toHaveURL(/view=cal&team=/);
  await page.mouse.move(5, 860);
  await expect(pop).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('also in the lists and the club\'s calendar; a pointer that only passes by opens nothing', async ({ page }) => {
  const errors = await open(page, '?view=day');
  const pop = page.getByTestId('around-popup');
  await page.locator('[data-around$="|401879233"]').first().hover();
  await expect(pop).toBeVisible();
  await page.screenshot({ path: 'test-output/fk158/list.png' });
  await page.mouse.move(5, 860);
  await expect(pop).toHaveCount(0);
  const box = (await page.locator('[data-around]').first().boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.move(5, 860);
  await page.waitForTimeout(400);
  await expect(pop).toHaveCount(0);
  await page.goto('/football/?view=cal&team=359&span=month');
  await page.getByTestId('cal-match').first().locator('[data-around]').last().hover();
  await expect(pop).toBeVisible();
  await page.screenshot({ path: 'test-output/fk158/calendar.png' });
  expect(errors).toEqual([]);
});
