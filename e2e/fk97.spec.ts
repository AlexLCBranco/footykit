// FK-97: "My Slate": a star on every Slate card picks the match; "My Slate" (beside "All matches") shows only the
// picked matches of the day, and its arrows jump between the days with a pick. Same setup as nav.spec.ts.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-11-21T15:00:00Z';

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
const how = (page: Page, name: string) => page.getByTestId('how').getByRole('tab', { name, exact: true }).click();
const card = (page: Page, id: string) => page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`);
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk:picks:v1') ?? '[]') as string[]);

test('FK-97: pick on one Slate, see it on "My Slate" and on the other Slates; unpick; the arrows skip days without picks; picks survive a reload', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  // every card has a star, off at first
  await expect(page.getByTestId('pick-star')).toHaveCount(20);
  await expect(page.locator('[data-testid="pick-star"][aria-pressed="true"]')).toHaveCount(0);
  // pick a Premier League match on "All matches"
  const first = page.locator('[data-testid="slate-card"][data-comp="eng.1"]').first();
  const a = (await first.getAttribute('data-match-id'))!;
  const size = await first.boundingBox();
  await first.getByTestId('pick-star').click();
  await expect(first.getByTestId('pick-star')).toHaveAttribute('aria-pressed', 'true');
  await expect(first.getByTestId('pick-star')).toHaveText('★');
  expect(await stored(page)).toEqual([a]);
  // the star does not change the card's size, and it sits inside the card
  const after = await first.boundingBox(), star = await first.getByTestId('pick-star').boundingBox();
  expect([Math.round(after!.width), Math.round(after!.height)]).toEqual([Math.round(size!.width), Math.round(size!.height)]);
  expect([Math.round(after!.width), Math.round(after!.height)]).toEqual([561, 96]);
  expect(star!.x >= after!.x && star!.x + star!.width <= after!.x + after!.width && star!.y >= after!.y && star!.y + star!.height <= after!.y + after!.height).toBe(true);

  // the same match on the Premier League's Slate: its star is lit; pick one more there, on Nov 27
  await page.goto('/football/?view=slate&comp=eng.1');
  await expect(card(page, a).getByTestId('pick-star')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-testid="pick-star"][aria-pressed="true"]')).toHaveCount(1);
  await page.getByLabel('Next').click(); await page.getByLabel('Next').click(); await page.getByLabel('Next').click();
  await expect(page.getByTestId('date-text')).toHaveText('Fri, Nov 27');
  const b = (await page.getByTestId('slate-card').first().getAttribute('data-match-id'))!;
  await page.getByTestId('slate-card').first().getByTestId('pick-star').click();
  expect((await stored(page)).sort()).toEqual([a, b].sort());

  // "My Slate", beside "All matches": only the picked match of the day
  await page.getByTestId('where-all').click();
  await expect(page.getByTestId('how').getByRole('tab')).toHaveText(['All matches', 'My Slate']);
  await how(page, 'My Slate');
  await expect(page).toHaveTitle('My Slate · Nov 27 — footykit');
  await expect(page.getByTestId('slate-card')).toHaveCount(1);
  await expect(card(page, b)).toBeVisible();
  await expect(page.getByTestId('slate-header')).toHaveText('SLATE · 27-11 · My Slate');
  // the cards are the Slate's own (the stadium line, the last / next games)
  await expect(card(page, b).getByTestId('card-venue')).toBeVisible();
  await expect(card(page, b).getByTestId('form').first()).toBeVisible();
  // its arrows jump between the days with a pick: Nov 27 → Nov 21 (nothing picked in between), and stop there
  await expect(page.getByLabel('Next')).toBeDisabled();
  await page.getByLabel('Previous').click();
  await expect(page.getByTestId('date-text')).toHaveText('Sat, Nov 21');
  await expect(card(page, a)).toBeVisible();
  await expect(page.getByTestId('slate-card')).toHaveCount(1);
  await expect(page.getByLabel('Previous')).toBeDisabled();
  await expect(page.getByLabel('Next')).toHaveAttribute('title', 'The next day with a picked match: Fri, Nov 27');

  // picks survive a reload (and so does the address)
  await page.reload();
  await expect(page).toHaveTitle('My Slate · Nov 21 — footykit');
  await expect(card(page, a).getByTestId('pick-star')).toHaveAttribute('aria-pressed', 'true');

  // unpick on "My Slate": the card goes, the day says how to pick, and offers the other day with a pick
  await card(page, a).getByTestId('pick-star').click();
  await expect(page.getByTestId('slate-card')).toHaveCount(0);
  await expect(page.getByTestId('no-matches')).toContainText('No matches picked for this day. Click the star on a card.');
  expect(await stored(page)).toEqual([b]);
  await page.getByTestId('slate-go-next').click();
  await expect(card(page, b)).toBeVisible();
  // and on "All matches" the first star is off again
  await how(page, 'All matches');
  await page.getByLabel('Pick a date').fill('2026-11-21');
  await expect(card(page, a).getByTestId('pick-star')).toHaveAttribute('aria-pressed', 'false');
  // unpick the last one from the league's Slate: nothing is kept
  await page.goto('/football/?view=slate&comp=eng.1');
  await page.getByLabel('Pick a date').fill('2026-11-27');
  await card(page, b).getByTestId('pick-star').click();
  expect(await page.evaluate(() => localStorage.getItem('fk:picks:v1'))).toBeNull();
  await page.goto('/football/?view=slate&mine=1');
  await expect(page.getByTestId('no-matches')).toContainText('No matches picked for this day.');
  await expect(page.getByLabel('Next')).toBeDisabled();
  await expect(page.getByLabel('Previous')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('FK-97: picking re-draws that card\'s star only (the Slate stays fast); the star is never in a copy', async ({ page }) => {
  const errors = await open(page, '?view=slate');
  const first = page.getByTestId('slate-card').first();
  const id = (await first.getAttribute('data-match-id'))!;
  // the pointer rests on the star first: moving it there is not the pick (hovering a card may open its own hover parts)
  await first.getByTestId('pick-star').hover();
  await page.waitForLoadState('networkidle');
  // watch every change on the page while the star is clicked
  await page.evaluate(() => {
    const w = window as unknown as { __touched: string[]; __obs: MutationObserver };
    w.__touched = [];
    w.__obs = new MutationObserver((list) => {
      for (const m of list) {
        const el = (m.target instanceof Element ? m.target : m.target.parentElement)!;
        w.__touched.push(`${el.closest('[data-testid="slate-card"]')?.getAttribute('data-match-id') ?? `outside a card: ${el.tagName}.${el.className}`}|${el.closest('[data-testid="pick-star"]') ? 'star' : 'elsewhere'}`);
      }
    });
    w.__obs.observe(document.querySelector('[data-testid="footy"]')!, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await first.getByTestId('pick-star').click();
  await expect(first.getByTestId('pick-star')).toHaveAttribute('aria-pressed', 'true');
  const touched = await page.evaluate(() => { const w = window as unknown as { __touched: string[]; __obs: MutationObserver }; w.__obs.disconnect(); return [...new Set(w.__touched)]; });
  expect(touched).toEqual([`${id}|star`]);
  // a copy leaves the star out (it is the person's mark, not part of the match)
  expect(await first.getByTestId('pick-star').getAttribute('data-capture-exclude')).toBe('true');
  await first.getByTestId('pick-star').click();
  expect(await page.evaluate(() => localStorage.getItem('fk:picks:v1'))).toBeNull();
  expect(errors).toEqual([]);
});
