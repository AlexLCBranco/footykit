// FK-125 on the Champions League table: a match box shows the other team's three letters again, not its logo (the
// owner, 2026-12-13: undoes FK-96). Everything added since stays: the result colours, the home / away mark in the
// corner (FK-103), the click to the game and the hover with the full name, pot and place. The boxes keep FK-92's size.
// Same setup as fk92.spec.ts: "now" fixed at 2026-11-21 12:00 Brazil time, the recorded snapshot (after matchday 4).
import { expect, test } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

test.use({ viewport: { width: 1920, height: 900 } });

test('FK-125: every box shows the abbreviation and no logo; colour, H/A mark, link and hover stay', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=ucl');
  await expect(page.getByTestId('ucl-row')).toHaveCount(36);
  const boxes = await page.getByTestId('ucl-square').evaluateAll((els) => els.map((e) => {
    const b = e.getBoundingClientRect();
    return { opp: e.querySelector('[data-testid="ucl-square-opp"]')?.textContent ?? '', imgs: e.querySelectorAll('img').length, code: e.getAttribute('data-opp')!, title: e.getAttribute('title')!, href: e.getAttribute('href')!, cls: e.className, ha: !!e.querySelector('[data-testid="ha-mark"], .fk-ha'), w: b.width, h: b.height };
  }));
  expect(boxes).toHaveLength(288);
  for (const b of boxes) {
    expect(b.opp).toBe(b.code);
    expect(b.opp).toMatch(/^[A-Z0-9]{2,4}$/);
    expect(b.imgs).toBe(0);
    expect(b.title).toMatch(/pot [1-4]\b/);
    expect(b.href).toMatch(/^https:\/\/www\.google\.com\/search\?q=/);
    expect(b.cls).toMatch(/fk-usq-(W|D|L|next)/);
    expect(b.ha, b.code).toBe(true);
    expect(b.w).toBe(78);
    expect(b.h).toBe(30);
  }
  expect(errors).toEqual([]);
});
