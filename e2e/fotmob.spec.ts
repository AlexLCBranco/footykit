// FK-167: the links to FotMob. The site itself is never opened here (tests/fotmob.test.ts checks the addresses).
import { expect, test } from '@playwright/test';
import { misfits } from './fit';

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

test('FK-168: a club\'s page links to its FotMob page, in its Calendar and its List; a club without a number has no link', async ({ page }) => {
  for (const view of ['cal', 'list']) {
    await page.goto(`/football/?view=${view}&team=819`);
    const l = page.getByTestId('team-fotmob');
    await expect(l).toHaveText('FotMob ↗');
    await expect(l).toHaveAttribute('href', 'https://www.fotmob.com/teams/9770');
    await expect(l).toHaveAttribute('target', '_blank');
    await expect(l).toHaveAttribute('title', "FotMob: this club's squad, form and next match, with the predicted lineup.");
  }
  await page.goto('/football/?view=cal&team=6086'); // Botafogo
  await expect(page.getByTestId('team-header-name')).toHaveText('Botafogo');
  await expect(page.getByTestId('team-fotmob')).toHaveCount(0);
});

test('FK-168: a Slate card\'s "⋯" has each club\'s FotMob matches after its injuries; a club without a number has none', async ({ page }) => {
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  await page.route(/api.open-meteo.com/, (r) => r.fulfill({ json: {} }));
  await page.goto('/football/?view=slate');
  const open = async (id: string) => { await page.locator(`[data-testid="slate-card"][data-match-id="${id}"]`).getByTestId('game-menu').hover(); return page.getByTestId('game-links-popup'); };
  const pop = await open('401879233'); // Man City v Fulham
  await expect(pop.getByTestId('fotmob-link')).toHaveText(['Man City: FotMob ↗', 'Fulham: FotMob ↗']);
  await expect(pop.getByTestId('fotmob-link').first()).toHaveAttribute('href', 'https://www.fotmob.com/teams/8456/fixtures');
  await expect(pop.getByTestId('fotmob-link').first()).toHaveAttribute('target', '_blank');
  await page.mouse.move(5, 5);
  await expect(pop).toHaveCount(0);
  await open('401841325'); // Chapecoense (no number) v Cruzeiro
  await expect(pop.getByTestId('injury-link')).toHaveCount(2);
  await expect(pop.getByTestId('fotmob-link')).toHaveText(['Cruzeiro: FotMob ↗']);
});

test('FK-168: the longest club names still fit their header in half of the big screen', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 870 });
  for (const team of ['331', '6079']) { // Brighton & Hove Albion, Red Bull Bragantino
    await page.goto(`/football/?view=cal&span=2&team=${team}`);
    await expect(page.getByTestId('team-fotmob')).toBeVisible();
    await expect.poll(() => misfits(page)).toEqual([]);
    await page.screenshot({ path: `test-output/fotmob-${team}.png` });
  }
});
