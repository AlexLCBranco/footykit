// FK-106: the header's two rows, as the e2e specs drive them: a main section on the top row, a part on the second row
// (from "More" when it isn't on the row), and the page's own boxes (the World Cup's edition, the Tools competition).
import { expect, type Page } from '@playwright/test';

/** FK-152: the header's Share menu → "Copy picture": resolves once the picture is on the clipboard. */
export async function copyView(page: Page) {
  const button = page.getByTestId('share-button');
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
  const line = page.getByTestId('copy-view');
  await expect(line).toHaveText('Copy picture');
  await line.click();
  await expect(line).toHaveText('Copied ✓', { timeout: 20_000 });
}

export type SectionId = 'slate' | 'matches' | 'leagues' | 'tables' | 'tools';
export const section = (page: Page, s: SectionId) => page.getByTestId(`section-${s}`).click();

/** A part of the open section by its value (a competition's slug, "all", "mine", "today", "clubs", "trailing"). */
export async function part(page: Page, value: string) {
  // the row is empty until the header has measured its parts: wait for it, or a part that fits looks like one in "More"
  await page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"]').first().waitFor();
  const onRow = page.locator(`[data-testid="sub-nav"] > [data-testid="sub-item"][data-value="${value}"]`);
  if (await onRow.count()) return onRow.click();
  await page.getByTestId('sub-more').click();
  await page.getByTestId('sub-more-menu').locator(`[data-value="${value}"]`).click();
}

/** The places of the old header (FK-65), on the two rows: Today and Clubs are parts of Matches, All matches is Slate,
 * Leagues and Cups are Tables (Cups opens the Champions League, the first cup). */
export async function where(page: Page, w: 'today' | 'all' | 'clubs' | 'leagues' | 'cups' | 'tools') {
  if (w === 'all') return section(page, 'slate');
  if (w === 'tools') return section(page, 'tools');
  if (w === 'today' || w === 'clubs') { await section(page, 'matches'); if (w === 'clubs') await part(page, 'clubs'); return; }
  await section(page, 'tables');
  if (w === 'cups') await part(page, 'uefa.champions');
}

/** A competition (the old league / cup boxes: now a part of Tables or Slate), or one of the page's own boxes. */
export async function what(page: Page, row: string, v: string | number) {
  if (row === 'what-league' || row === 'what-cup') return part(page, String(v));
  if (row === 'what-edition') await page.getByTestId(row).getByTestId('edition-btn').click();
  else await page.getByTestId(row).getByTestId('comp-picker').click();
  await page.getByTestId(row).locator(`[data-value="${v}"]`).click();
}

/** The lit part's value (the competition open, "all", "today"…). */
export const litPart = (page: Page) => page.locator('[data-testid="sub-nav"] > [data-testid="sub-item"][aria-current="page"]');
