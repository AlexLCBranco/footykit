// FK-154: "Options" and "Key" in words, the bottom line, and the notes saved to a file and brought back.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';
async function open(page: Page, search: string, now = NOW) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((n) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = n; }, now);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('the two buttons say Options and Key at the owner\'s size and smaller, nothing pushed out; each page has its own key', async ({ page }) => {
  for (const width of [1920, 1500, 1280]) {
    await page.setViewportSize({ width, height: 870 });
    const errors = await open(page, '?view=slate');
    await expect(page.getByTestId('options-button')).toHaveText('Options');
    await expect(page.getByTestId('options-button').locator('.fk-head-text')).toBeVisible();
    await expect(page.getByTestId('key-button')).toHaveText('Key');
    expect(await page.getByTestId('top-bar').evaluate((e) => [...e.querySelectorAll('button')].filter((b) => b.checkVisibility() && !b.closest('.fk-subs-ruler') && b.getBoundingClientRect().right > document.documentElement.clientWidth).length), String(width)).toBe(0);
    for (const b of ['options-button', 'key-button']) {
      await page.getByTestId(b).click();
      const box = (await page.getByTestId(`${b}-pop`).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      // the sample squares are drawn as squares, side by side
      if (b === 'key-button') for (const s of await page.locator('.fk-key-row .fk-grid-sample').all()) expect(await s.boundingBox()).toMatchObject({ width: 20, height: 16 });
      expect(box.y + box.height).toBeLessThanOrEqual(870);
      await page.screenshot({ path: `test-output/fk154/${b}-${width}.png` });
      await page.keyboard.press('Escape');
      await expect(page.getByTestId(`${b}-pop`)).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  }
  await open(page, '?view=table&league=eng.1');
  await page.getByTestId('key-button').click();
  await expect(page.getByTestId('key-button-pop')).toContainText('its place in this table');
  await expect(page.getByTestId('comp-colors-key')).toHaveCount(0);
  await open(page, '?view=clubs');
  await expect(page.getByTestId('options-button')).toBeVisible();
  await expect(page.getByTestId('key-button')).toHaveCount(0);
});

test('the bottom line: the time zone, the data\'s time (orange when old) and the version, under the page\'s end', async ({ page }) => {
  await open(page, '?view=list&team=359');
  const foot = page.getByTestId('site-footer');
  await expect(foot.getByTestId('tz-note')).toHaveText('Times in your time zone (America/Sao_Paulo)');
  await expect(foot.getByTestId('data-updated')).toHaveText(/^Data updated [A-Z][a-z]{2} \d+, \d\d:\d\d$/);
  await expect(foot.getByTestId('site-version')).toHaveText(/^v\d/);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const top = (await foot.boundingBox())!.y;
  expect(await page.getByTestId('footy').evaluate((e) => e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(top + 0.5);
  await open(page, '?view=slate', '2027-03-01T15:00:00Z');
  await expect(foot.getByTestId('data-updated')).toHaveCSS('color', 'rgb(224, 138, 60)');
});

test('Export notes, then Import in a browser without them, brings the note back; a wrong file changes nothing', async ({ page, browser }) => {
  const errors = await open(page, '?view=slate');
  const box = (p: Page) => p.getByTestId('slate-card').first().locator('[contenteditable], textarea').first();
  await page.getByTestId('notes-hide').click();
  await box(page).click();
  await page.keyboard.type('Watch the left back');
  await page.getByTestId('options-button').click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('notes-export').click()]);
  expect(file.suggestedFilename()).toMatch(/^footykit-notes-\d{4}-\d\d-\d\d\.json$/);
  await expect(page.getByTestId('notes-message')).toHaveText('Saved the notes of 1 match in a file.');
  const buffer = readFileSync((await file.path())!);
  expect(Object.keys(JSON.parse(buffer.toString()))).toEqual(['format', 'exported', 'notes']);

  const context = await browser.newContext({ viewport: { width: 1920, height: 911 } });
  const other = await context.newPage();
  await open(other, '?view=slate');
  await other.getByTestId('options-button').click();
  await other.getByTestId('notes-export').click();
  await expect(other.getByTestId('notes-message')).toContainText('no notes yet');
  await other.getByTestId('notes-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"ck:notes:v1","notes":{}}') });
  await expect(other.getByTestId('notes-message')).toContainText('Nothing was changed');
  await other.getByTestId('notes-file').setInputFiles({ name: 'n.json', mimeType: 'application/json', buffer });
  await expect(other.getByTestId('notes-message')).toHaveText('Added the notes of 1 match.');
  await other.keyboard.press('Escape');
  await other.getByTestId('notes-hide').click();
  await expect(box(other)).toContainText('Watch the left back');
  await other.reload();
  await other.getByTestId('notes-hide').click();
  await expect(box(other)).toContainText('Watch the left back');
  await context.close();
  expect(errors).toEqual([]);
});
