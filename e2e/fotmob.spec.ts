// FK-167: the links to FotMob. The site itself is never opened here (tests/fotmob.test.ts checks the addresses).
import { expect, test } from '@playwright/test';

test('FK-167: every kind of competition page has its FotMob link, right under its Source line', async ({ page }) => {
  for (const [at, n] of [
    ['view=table&league=bra.1', 268], ['view=relegation&league=eng.1', 47], ['view=cups&cup=eng.fa', 132], ['view=cups&cup=conmebol.libertadores', 45],
    ['view=ucl', 42], ['view=ucl&tab=pots', 42], ['view=ucl&cup=uefa.europa', 73],
  ] as const) {
    await page.goto(`/football/?${at}`);
    const l = page.getByTestId('fotmob-comp');
    await expect(l, at).toHaveText('FotMob ↗');
    await expect(l, at).toHaveAttribute('href', `https://www.fotmob.com/leagues/${n}/stats`);
    await expect(l).toHaveAttribute('target', '_blank');
    await expect(l).toHaveAttribute('title', "FotMob: this competition's leaders in goals, expected goals, ratings and more.");
    await expect(page.locator('.fk-ucl-src:has(+ .fk-ucl-src [data-testid="fotmob-comp"])'), at).toContainText('Source');
  }
});
