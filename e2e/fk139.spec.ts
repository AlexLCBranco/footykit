// FK-139: under a player's ESPN links, the other sites grouped by what you want to see, each opening in a new tab with
// a hover saying what you get there. The sites themselves are never called here (tests/fk139.test.ts checks the
// addresses; `npm run check-sites` opens them by hand).
import { expect, test } from '@playwright/test';

test('FK-139: a Premier League player gets every group with its sites; a Brasileirão one no five-league site', async ({ page }) => {
  await page.goto('/football/?view=player&id=280555');
  await expect(page.getByTestId('player-card').getByRole('heading')).toHaveText('Bukayo Saka');
  const groups = page.getByTestId('site-group');
  await expect(groups.locator('.fk-pl-links-head')).toHaveText(['Career and transfers:', 'Ratings and games:', 'Stats:', 'Watch:', 'Read:']);
  const tm = page.locator('[data-testid="site-link"][data-site="transfermarkt"]');
  await expect(tm).toHaveText('Transfermarkt');
  await expect(tm).toHaveAttribute('href', 'https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=Bukayo+Saka');
  await expect(tm).toHaveAttribute('target', '_blank');
  await expect(tm).toHaveAttribute('title', 'Transfermarkt: every club he played for, his contract, his value.\nOpens a search for Bukayo Saka.');
  await expect(page.locator('[data-site="statmuse"]')).toHaveCount(1);

  await page.goto('/football/?view=player&id=215388');
  await expect(page.getByTestId('player-card').getByRole('heading')).toHaveText('Agustín Rossi');
  await expect(page.locator('[data-site="statmuse"]')).toHaveCount(0);
  await expect(page.locator('[data-testid="site-link"]')).toHaveText(['Transfermarkt', 'FotMob', 'YouTube', 'Wikipedia']);
  // FK-166: the first result of a search limited to fotmob.com, in a new tab
  const fm = page.locator('[data-testid="site-link"][data-site="fotmob"]');
  await expect(fm).toHaveAttribute('href', 'https://duckduckgo.com/?q=!ducky+site%3Afotmob.com+Agust%C3%ADn+Rossi+Flamengo');
  await expect(fm).toHaveAttribute('target', '_blank');

  await page.goto('/football/?view=player&id=278802');
  await expect(page.getByTestId('player-card').getByRole('heading')).toHaveText('Andrew');
  await expect(page.locator('[data-testid="site-link"]')).toHaveText(['FotMob', 'YouTube']);
});
