// FK-111: the day picker (‹ day ›, the calendar box, Today) leaves the far right of the menu (owner's pick, option B):
// on a Slate it sits at the left end of the "Notes · Switch all" row (right above the Slate's top line), the notes
// controls after it on the same row; on Today, with no notes row, at the left of the first row under the menu (the day
// strip's). The header keeps its 92 px. Same setup as batch-a.spec.ts.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;

for (const [name, search] of [['all-matches Slate', '?view=slate'], ['LaLiga Slate', '?view=slate&comp=esp.1'], ['My Slate', '?view=slate&mine=1']] as const) {
  test(`FK-111: on the ${name} the day picker leads the notes row, above the Slate's top line; not in the menu`, async ({ page }) => {
    const errors = await open(page, search);
    const picker = page.getByTestId('day-picker');
    await expect(picker).toHaveCount(1);
    await expect(page.locator('header [data-testid="date-text"], .fk-head-controls [data-testid="date-text"]')).toHaveCount(0);
    // in the notes row, first, on the same line as "Notes"
    await expect(page.getByTestId('notes-tools').getByTestId('day-picker')).toBeVisible();
    const p = await box(page, '[data-testid="day-picker"]'), notes = await box(page, '.fk-slate-tools-label'), row = await box(page, '[data-testid="notes-tools"]');
    expect(p.x).toBeLessThan(notes.x);
    expect(p.x - row.x).toBeLessThan(2);
    expect(Math.abs((p.y + p.height / 2) - (notes.y + notes.height / 2))).toBeLessThan(4);
    // under the menu, which keeps its 92 px
    const head = await box(page, 'header');
    expect(head.height).toBe(92);
    expect(p.y).toBeGreaterThanOrEqual(head.y + head.height);
    const top = page.getByTestId('slate-header');
    if (await top.count()) expect(p.y + p.height).toBeLessThanOrEqual((await box(page, '[data-testid="slate-header"]')).y);
    await page.screenshot({ path: `test-output/fk111/${name.replace(/\W+/g, '-').toLowerCase()}.png`, clip: { x: 0, y: 0, width: 1920, height: 300 } });
    expect(errors).toEqual([]);
  });
}

test('FK-111: the day picker still changes the day (arrows, the date box, Today)', async ({ page }) => {
  const errors = await open(page, '?view=slate&comp=esp.1');
  const picker = page.getByTestId('day-picker');
  const before = await picker.getByTestId('date-text').textContent();
  await picker.getByRole('button', { name: 'Next' }).click();
  await expect(picker.getByTestId('date-text')).not.toHaveText(before!);
  await picker.getByTestId('today').click();
  await expect(picker.getByTestId('date-text')).toHaveText(before!);
  await picker.getByLabel('Pick a date').fill('2026-11-29');
  await expect(page.getByTestId('day-picker').getByTestId('date-text')).toHaveText(/Nov 29/);
  expect(errors).toEqual([]);
});

test('FK-111: on Today the day picker sits at the left of the first row under the menu, the day strip beside it', async ({ page }) => {
  const errors = await open(page, '');
  const picker = page.getByTestId('day-picker');
  await expect(picker).toBeVisible();
  await expect(page.locator('header [data-testid="date-text"]')).toHaveCount(0);
  const p = await box(page, '[data-testid="day-picker"]'), strip = await box(page, '[data-testid="day-strip"]'), head = await box(page, 'header');
  expect(head.height).toBe(92);
  expect(p.x + p.width).toBeLessThanOrEqual(strip.x);
  expect(Math.abs((p.y + p.height / 2) - (strip.y + strip.height / 2))).toBeLessThan(4);
  expect(p.y).toBeGreaterThanOrEqual(head.y + head.height);
  // every day of the strip still fits
  const days = await page.locator('[data-testid="day-strip"] .fk-strip-day').evaluateAll((els) => els.map((e) => e.scrollWidth <= e.clientWidth + 1));
  expect(days.length).toBe(21);
  expect(days.every(Boolean)).toBe(true);
  await page.screenshot({ path: 'test-output/fk111/today.png', clip: { x: 0, y: 0, width: 1920, height: 300 } });
  expect(errors).toEqual([]);
});
