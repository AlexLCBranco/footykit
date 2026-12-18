// FK-138: the Player page (Tools → Player) on the recorded player list (tests/fixtures/players.json: Flamengo, Arsenal,
// Manchester City from real ESPN rosters). The list file is fetched only by this page.
import { expect, test, type Page } from '@playwright/test';
import { part, section } from './menu';

const PLAYERS = /\/football\/data\/players\.json/;

async function open(page: Page, search = '') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`/football/${search}`);
  await expect(page.getByTestId('footy')).toBeVisible();
  return errors;
}

test('FK-138: Tools → Player, type, pick with the keyboard, see the line and the ESPN links; Back, reload', async ({ page }) => {
  const errors = await open(page);
  await section(page, 'tools');
  await part(page, 'player');
  await expect(page).toHaveTitle('Player — FootyKit');
  const box = page.getByTestId('player-search');
  await expect(box).toBeFocused();
  await expect(page.getByTestId('player-empty')).toHaveText("Type a player's name.");
  // one letter: no list yet
  await box.pressSequentially('a');
  await expect(page.getByTestId('player-matches')).toHaveCount(0);
  await box.fill('agustin');
  const first = page.getByTestId('player-match').first();
  await expect(first).toContainText('Agustín Rossi');
  await expect(first).toContainText('Flamengo');
  await expect(first).toContainText('Brasileirão');
  // arrow keys move, Enter picks
  await box.fill('rossi');
  await expect(page.getByTestId('player-match').first()).toContainText('Rossi');
  await box.press('Enter');
  await expect(page).toHaveURL(/view=player&id=215388/);
  await expect(page).toHaveTitle('Player · Agustín Rossi — FootyKit');
  const line = page.getByTestId('player-line');
  await expect(line).toHaveText('Flamengo·Goalkeeper·31 years old·Argentina·#1·1.93 m·this season: 37 games, 100 saves, 31 goals let in');
  await expect(line.locator('[data-part="age"]')).toHaveAttribute('title', 'Born 21 August 1995');
  await expect(page.getByTestId('player-source')).toContainText('These facts come from ESPN. Last updated');
  const links = page.getByTestId('espn-link');
  await expect(links).toHaveText(['Overview', 'Stats', 'Matches', 'Transfers', 'News']);
  await expect(links.nth(3)).toHaveAttribute('href', 'https://www.espn.com/soccer/player/transfers/_/id/215388/agustin-rossi');
  await expect(links.first()).toHaveAttribute('target', '_blank');

  // a second player with the arrow keys
  await box.fill('haaland');
  await expect(page.getByTestId('player-match')).toHaveCount(1);
  await box.fill('ma');
  await box.press('ArrowDown');
  const second = await page.getByTestId('player-match').nth(1).getAttribute('data-player');
  await box.press('Enter');
  await expect(page).toHaveURL(new RegExp(`id=${second}`));

  // Back goes to Rossi, a reload keeps him
  await page.goBack();
  await expect(page.getByTestId('player-card')).toHaveAttribute('data-player', '215388');
  await page.reload();
  await expect(page.getByTestId('player-card')).toHaveAttribute('data-player', '215388');
  await expect(page).toHaveTitle('Player · Agustín Rossi — FootyKit');
  // Recent: both, newest first
  await expect(page.getByTestId('recent-player').first()).toHaveAttribute('data-player', '215388');
  await expect(page.getByTestId('recent-player').nth(1)).toHaveAttribute('data-player', second!);
  expect(errors).toEqual([]);
});

test('FK-138: not found in plain words; an outfield player\'s line; the club opens footykit', async ({ page }) => {
  await open(page, '?view=player');
  await page.getByTestId('player-search').fill('xyzq');
  await expect(page.getByTestId('player-none')).toHaveText("No player called 'xyzq' in the leagues footykit follows. Only players of those leagues can be found.");
  await page.getByTestId('player-search').fill('saka');
  await page.getByTestId('player-search').press('Enter');
  await expect(page.getByTestId('player-line')).toHaveText('Arsenal·Forward·25 years old·England·#7·1.78 m·this season: 7 games, 3 goals, 0 assists');
  await expect(page.getByTestId('player-line')).not.toContainText('undefined');
  // Arsenal is followed: its calendar
  await page.getByTestId('player-club').click();
  await expect(page).toHaveURL(/view=cal&team=359/);
});

test('FK-138: Recent keeps the last 12', async ({ page }) => {
  await open(page, '?view=player');
  const ids = await page.evaluate(async () => ((await (await fetch('/football/data/players.json')).json()) as { players: { i: string }[] }).players.slice(0, 13).map((p) => p.i));
  await page.evaluate((list) => localStorage.setItem('fk:players:recent:v1', JSON.stringify(list)), ids.slice(1, 13));
  await page.goto(`/football/?view=player&id=${ids[0]}`);
  await expect(page.getByTestId('player-card')).toBeVisible();
  await expect(page.getByTestId('recent-player')).toHaveCount(12);
  await expect(page.getByTestId('recent-player').first()).toHaveAttribute('data-player', ids[0]!);
  await page.getByTestId('recent-player').nth(1).click();
  await expect(page).toHaveURL(new RegExp(`id=${ids[1]}`));
});

test('FK-138: a top scorer\'s name opens his Player page', async ({ page }) => {
  await open(page, '?view=table&league=eng.1');
  const name = page.locator('[data-testid="leaders-list"][data-kind="g"]').getByTestId('leader-player').first();
  await expect(name).toHaveText('Erling Haaland');
  await name.click();
  await expect(page).toHaveURL(/view=player&id=253989/);
  await expect(page.getByTestId('player-card').getByRole('heading')).toHaveText('Erling Haaland');
});

test('FK-138: the player list is not requested on any other page', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (PLAYERS.test(r.url())) asked.push(r.url()); });
  await open(page);
  await section(page, 'slate');
  await section(page, 'tables');
  await page.goto('/football/?view=table&league=eng.1');
  await expect(page.getByTestId('leaders')).toBeVisible();
  await section(page, 'tools');
  await expect(page.getByTestId('trailing-page')).toBeVisible();
  await page.waitForTimeout(300);
  expect(asked).toEqual([]);
  await part(page, 'player');
  await expect(page.getByTestId('player-search')).toBeVisible();
  await expect.poll(() => asked.length).toBe(1);
});
