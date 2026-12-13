// FK-126: a team's Calendar and List show a special-event tag only when the event is about a competition the team
// plays in: Liverpool's December has no Brasileirão tag, Palmeiras's has it, and the day strip (league-wide) keeps
// it. A tag's text is never cut with "…". "Now" 2026-12-01, the recorded snapshot.
import { expect, test, type Page } from '@playwright/test';

const NOW = '2026-12-01T15:00:00Z';

async function open(page: Page, search: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((now) => { (window as { __FK_NOW__?: string }).__FK_NOW__ = now; }, NOW);
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

const tags = (page: Page) => page.getByTestId('big-day').evaluateAll((els) => els.map((e) => ({ text: e.textContent!, day: e.getAttribute('data-day')!, cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 })));

test('FK-126: Liverpool\'s December has no Brasileirão tag; Palmeiras\'s has it; nothing is cut', async ({ page }) => {
  const errors = await open(page, '?view=cal&team=364&span=month');
  await expect(page.getByTestId('team-header-name')).toHaveText('Liverpool');
  await expect(page.locator('.fk-cal-cell').first()).toBeVisible();
  const liv = await tags(page);
  expect(liv.some((t) => /Brasileirão|Copa do Brasil|Libertadores/.test(t.text))).toBe(false);
  expect(liv.some((t) => /UCL matchday/.test(t.text))).toBe(true); // Liverpool plays the Champions League
  // the List says the same
  await page.goto('/football/?view=list&team=364');
  await expect(page.getByTestId('team-row').first()).toBeVisible();
  expect((await tags(page)).some((t) => /Brasileirão/.test(t.text))).toBe(false);

  await page.goto('/football/?view=cal&team=2029&span=month');
  await expect(page.getByTestId('team-header-name')).toHaveText('Palmeiras');
  const pal = await tags(page);
  const last = pal.find((t) => /^Brasileirão last round/.test(t.text));
  expect(last).toBeTruthy();
  expect(pal.some((t) => /UCL matchday/.test(t.text))).toBe(false);
  for (const t of [...liv, ...pal]) expect(t.cut, t.text).toBe(false);

  // the day strip is league-wide: it keeps the Brasileirão's last round
  await page.goto('/football/');
  await expect(page.getByTestId('day-strip').locator(`[data-testid="big-day"][data-day="${last!.day}"]`)).toBeVisible();
  const strip = await tags(page);
  expect(strip.some((t) => t.day === last!.day && /Brasileirão last round/.test(t.text))).toBe(true);
  for (const t of strip) expect(t.cut, t.text).toBe(false);
  expect(errors).toEqual([]);
});
