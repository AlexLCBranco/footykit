// FK-94 on the Slate: the place beside a team's name is its place in the match's own competition (a small icon of
// that competition in front), or in its home league, by the "Place" switch on the Slate's header line. The hover says
// both; a click opens the table the number is from. "Now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot.
import { expect, test, type Page } from '@playwright/test';
import { CARD_SIZE } from './cardSize';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, day: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate');
  await page.getByLabel('Pick a date').fill(day);
  await expect(page.getByTestId('slate-header')).toContainText(day.slice(8));
  return errors;
}

test.describe('FK-94: the place in the competition being played', () => {
  test('a Champions League match: the Champions League place with its icon; the switch turns it into the home league place', async ({ page }) => {
    const errors = await open(page, '2026-11-24');
    const card = page.locator('[data-testid="slate-card"][data-match-id="401915295"]'); // Arsenal v Borussia Dortmund
    const arsenal = card.locator('[data-side="home"]').getByTestId('league-pos');
    // a first visit: "this competition"
    await expect(page.getByTestId('place-mode-comp')).toHaveAttribute('aria-pressed', 'true');
    await expect(arsenal).toHaveText('3rd');
    await expect(arsenal).toHaveAttribute('data-from', 'comp');
    await expect(arsenal.getByTestId('pos-icon')).toBeVisible();
    await expect(arsenal.getByTestId('pos-icon')).toHaveAttribute('alt', 'Champions League');
    // the hover: both places in plain words, which one the number is, and what a click does
    await expect(arsenal).toHaveAttribute('title', 'Arsenal: 1st in the Premier League · 3rd in the Champions League\nThe number here is its place in the Champions League.\nClick to open that table.');
    const size = async () => { const b = (await card.boundingBox())!; return `${b.width}x${b.height}`; };
    expect(await size()).toBe(CARD_SIZE);

    await page.getByTestId('place-mode-home').click();
    await expect(arsenal).toHaveText('1st');
    await expect(arsenal).toHaveAttribute('data-from', 'home');
    await expect(arsenal.getByTestId('pos-icon')).toHaveCount(0);
    await expect(arsenal).toHaveAttribute('title', /^Arsenal: 1st in the Premier League · 3rd in the Champions League\nThe number here is its place in the Premier League\./);
    expect(await size()).toBe(CARD_SIZE);
    // remembered once picked
    expect(await page.evaluate(() => localStorage.getItem('fk:place:v1'))).toBe('home');
    await page.reload();
    await expect(page.getByTestId('place-mode-home')).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => localStorage.removeItem('fk:place:v1'));
    // the switch explains itself and stays out of a copy
    await expect(page.getByTestId('place-mode-comp')).toHaveAttribute('title', /A knockout match has no table, so it shows the home league place/);
    await expect(page.getByTestId('place-mode')).toHaveAttribute('data-capture-exclude', 'true');
    expect(errors).toEqual([]);
  });

  test('a click on the place opens the table it is from, with the team\'s row outlined', async ({ page }) => {
    const errors = await open(page, '2026-11-24');
    const card = page.locator('[data-testid="slate-card"][data-match-id="401915295"]');
    await card.locator('[data-side="home"]').getByTestId('league-pos').click();
    await expect(page).toHaveURL(/view=league&comp=uefa\.champions/);
    await expect(page.getByTestId('league-standings')).toBeVisible();
    await expect(page.getByTestId('league-standings').locator('[data-outline]')).toHaveCount(1);
    await page.goBack();
    await page.getByTestId('place-mode-home').click();
    await page.locator('[data-testid="slate-card"][data-match-id="401915295"] [data-side="home"]').getByTestId('league-pos').click();
    await expect(page).toHaveURL(/view=league&comp=eng\.1/);
    await page.evaluate(() => localStorage.removeItem('fk:place:v1'));
    expect(errors).toEqual([]);
  });

  test('a league match and a knockout match show the home league place, with no icon', async ({ page }) => {
    const errors = await open(page, '2026-11-21'); // Premier League, LaLiga ... and the Sudamericana final
    const places = await page.getByTestId('league-pos').evaluateAll((els) => els.map((e) => ({ from: e.getAttribute('data-from'), icon: !!e.querySelector('[data-testid="pos-icon"]'), comp: e.getAttribute('data-comp'), card: e.closest('[data-testid="slate-card"]')!.querySelector('[data-testid="comp-link"], [data-comp]')?.getAttribute('data-comp') })));
    expect(places.length).toBeGreaterThan(10);
    for (const p of places) expect(p.icon).toBe(p.from === 'comp');
    const final = page.locator('[data-testid="slate-card"]', { has: page.locator('[data-testid="league-pos"][title*="knockout match"]') }).first();
    await expect(final).toBeVisible();
    await expect(final.locator('[data-testid="league-pos"][title*="knockout match"]').first()).toHaveAttribute('data-from', 'home');
    expect(errors).toEqual([]);
  });
});
