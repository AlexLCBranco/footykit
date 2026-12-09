// FK-96 on the Champions League table: a match box shows the other team's logo, not its three letters. The full name
// is the logo's alt text and is in the box's hover; the boxes are as wide and as tall as before (FK-92's width).
// Same setup as fk92.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot (after matchday 4).
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=ucl');
  await expect(page.getByTestId('ucl-page')).toBeVisible();
  await expect(page.getByTestId('ucl-row')).toHaveCount(36);
  return errors;
}

test.describe('FK-96: logos in the match boxes', () => {
  test.use({ viewport: { width: 1920, height: 900 } });

  test('every box: a logo named after the team, the score or the date; no three-letter code', async ({ page }) => {
    const errors = await open(page);
    const boxes = await page.getByTestId('ucl-square').evaluateAll((els) => els.map((e) => {
      const img = e.querySelector('img');
      const b = e.getBoundingClientRect();
      return { text: (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim(), alt: img?.getAttribute('alt') ?? null, src: img?.getAttribute('src') ?? null, code: e.getAttribute('data-opp')!, title: e.getAttribute('title')!, w: b.width, h: b.height, played: !e.classList.contains('fk-usq-next') };
    }));
    expect(boxes).toHaveLength(288);
    for (const b of boxes) {
      expect(b.alt, b.code).toBeTruthy();
      expect(b.src).toMatch(/logos\/\d+\.png$/);
      // the visible words: the score (played) or the day (to come); never the code (FK-103: home / away is a mark
      // drawn in the corner, no longer "vs" / "@")
      expect(b.text).toMatch(b.played ? /^\d+-\d+$/ : /^[A-Z][a-z]{2} \d{1,2}$/);
      expect(b.text).not.toContain(b.code);
      // the full name is in the hover, with the pot and place that were there
      expect(b.title).toContain(b.alt!);
      expect(b.title).toMatch(/pot [1-4]\b/);
      // as wide and as tall as before: FK-92's width with 4 games left, 30 px high
      expect(b.w).toBe(78);
      expect(b.h).toBe(30);
    }
    // 36 different teams are on show, each named in full (the hover check above), never by its code
    expect(new Set(boxes.map((b) => b.alt)).size).toBe(36);
    expect(errors).toEqual([]);
  });

  test('the logos on screen are drawn (the file every team row already uses), inside their box', async ({ page }) => {
    const errors = await open(page);
    const first = page.getByTestId('ucl-row').first();
    const rowLogo = await first.locator('img').first().getAttribute('src');
    expect(rowLogo).toMatch(/logos\/\d+\.png$/);
    const imgs = first.getByTestId('ucl-square').locator('img');
    await expect(imgs).toHaveCount(8);
    await expect.poll(() => imgs.evaluateAll((els) => els.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
    const inside = await first.getByTestId('ucl-square').evaluateAll((els) => els.every((e) => { const b = e.getBoundingClientRect(); const i = e.querySelector('img')!.getBoundingClientRect(); return i.top >= b.top && i.bottom <= b.bottom && i.left >= b.left && i.right <= b.right && i.width === 16; })); // FK-100: the logo fills its 16 px box (no disc)
    expect(inside).toBe(true);
    // the same folder and naming as the row's own logo: no new kind of file is fetched
    expect((await imgs.first().getAttribute('src'))!.replace(/\d+\.png$/, '')).toBe(rowLogo!.replace(/\d+\.png$/, ''));
    expect(errors).toEqual([]);
  });
});
