// FK-164: the pages the small-window walk opens (fk164.spec.ts). A new page or tab goes on this list.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';

const OPEN_METEO = JSON.parse(readFileSync(join(import.meta.dirname, '../tests/fixtures/open-meteo.json'), 'utf8')) as unknown[];

type Snap = { matches: { id: string; c: string; t: string; st: string; hs?: number; as?: number }[] };
const snapshot = JSON.parse(readFileSync(join(import.meta.dirname, '../tests/fixtures/snapshot.json'), 'utf8')) as Snap;
/** The Champions League played up to a day: late in the league phase its table has more columns ("Can finish", then "Stakes"). */
const playedTo = (day: string): Snap => ({ ...snapshot, matches: snapshot.matches.map((m, i) => (m.c === 'uefa.champions' && m.st !== 'post' && m.t < day ? { ...m, st: 'post', hs: i % 3, as: i % 2 } : m)) });

const NOTES = {
  401879233: { pre: 'Watch who marks the left winger, and how high the back line stands when the press starts', live: '', post: '', shown: 'pre' },
  401878754: { pre: '', live: 'They lost the midfield', post: 'Easy home win', shown: 'post' },
};

/** Every page: its address and, where one is needed, what to press on it first. */
export const PAGES: Record<string, { at: string; press?: string[]; /** the league phase played up to this day */ playedTo?: string }> = {
  Today: { at: '' },
  Clubs: { at: '?view=clubs' },
  Spots: { at: '?view=spots' },
  'Spots, by club': { at: '?view=spots', press: ['spots-sort-team'] },
  Notes: { at: '?view=notes' },
  Slate: { at: '?view=slate' },
  'Slate with notes': { at: '?view=slate', press: ['notes-hide'] },
  'Slate of a league': { at: '?view=slate&comp=eng.1' },
  'My Slate': { at: '?view=slate&mine=1' },
  'a club, month': { at: '?view=cal&span=month&team=359' },
  'a club, 1 week': { at: '?view=cal&span=1&team=359' },
  'a club, 2 weeks': { at: '?view=cal&span=2&team=359' },
  'a club, list': { at: '?view=list&team=359' },
  'a club, zoomed days': { at: '?view=cal&team=359&zoom=2026-11-16..2026-11-25' },
  'two clubs, calendar': { at: '?view=cal&span=month&team=359&vs=382' },
  'two clubs, list': { at: '?view=list&team=359&vs=382' },
  'Leagues, list': { at: '?view=rounds&league=eng.1' },
  'Leagues, calendar day': { at: '?view=league&comp=eng.1' },
  'Leagues, calendar week': { at: '?view=league&comp=eng.1&mode=cal' },
  'Leagues, grid': { at: '?view=grid&league=eng.1' },
  Table: { at: '?view=table&league=eng.1' },
  'Table, Brasileirão': { at: '?view=table&league=bra.1' },
  'Table, home and away': { at: '?view=table&league=bra.1', press: ['lt-set@homeAway'] },
  Relegation: { at: '?view=relegation&league=eng.1' },
  'League simulator': { at: '?view=whatif&league=eng.1' },
  History: { at: '?view=history&comp=eng.1' },
  'History, a season': { at: '?view=history&comp=eng.1&season=2024' },
  'History, a cup season': { at: '?view=history&comp=uefa.champions&season=2024' },
  'Champions League': { at: '?view=ucl' },
  'Champions League, pots': { at: '?view=ucl&tab=pots' },
  'Champions League simulator': { at: '?view=whatif' },
  'Champions League, after matchday 5': { at: '?view=ucl', playedTo: '2026-12-01' },
  'Champions League, before its last matchday': { at: '?view=ucl', playedTo: '2027-01-25' },
  'Champions League simulator, knockouts': { at: '?view=whatif', press: ['wi-ko-start'] },
  'Europa League': { at: '?view=ucl&cup=uefa.europa' },
  Libertadores: { at: '?view=cups&cup=conmebol.libertadores' },
  'Libertadores simulator': { at: '?view=cups&cup=conmebol.libertadores&sim=1' },
  'a domestic cup': { at: '?view=cups&cup=eng.fa' },
  'Copa do Brasil': { at: '?view=cups&cup=bra.copa_do_brazil' },
  'a cup, calendar week': { at: '?view=league&comp=uefa.champions&mode=cal' },
  'World Cup': { at: '?view=wc&year=2026' },
  'World Cup, groups': { at: '?view=wc&year=2026&how=groups' },
  'World Cup, bracket': { at: '?view=wc&year=2026&how=bracket' },
  'World Cup, poster': { at: '?view=wc&year=2026&how=bracket', press: ['wc-poster-switch'] },
  'World Cup, thirds race': { at: '?view=wc&year=2026&at=2' },
  'World Cup simulator': { at: '?view=wc&year=2026&sim=1' },
  'World Cup, a team': { at: '?view=wc&year=2022&team=BRA' },
  'World Cup, old': { at: '?view=wc&year=1950' },
  Trailing: { at: '?view=trailing' },
  Player: { at: '?view=player' },
  'Player, one': { at: '?view=player&id=215388' },
};

export async function start(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => { (window as { __FK_NOW__?: string }).__FK_NOW__ = '2026-11-21T15:00:00Z'; });
  // the Notes page with something on it
  await page.addInitScript((v) => localStorage.setItem('fk:notes:v1', v), JSON.stringify(NOTES));
  await page.route(/api.open-meteo.com/, (route) => {
    const n = new URL(route.request().url()).searchParams.get('latitude')!.split(',').length;
    return route.fulfill({ json: n === 1 ? OPEN_METEO[0] : Array.from({ length: n }, () => OPEN_METEO[0]) });
  });
}

/** Opens one page of the list and presses what it says ("id" or "id@value"). */
export async function openPage(page: Page, { at, press = [], playedTo: day }: (typeof PAGES)[string]) {
  if (day) await page.route(/\/data\/snapshot\.json/, (r) => r.fulfill({ json: playedTo(day) }));
  else await page.unroute(/\/data\/snapshot\.json/);
  await page.goto(`/football/${at}`);
  await page.getByTestId('footy').waitFor();
  await page.waitForFunction(() => !document.body.innerText.includes('Loading…'));
  for (const p of press) {
    const [id, value] = p.split('@');
    await page.locator(`[data-testid="${id}"]${value ? `[data-value="${value}"]` : ''}`).first().click();
  }
  await page.evaluate(() => document.fonts.ready);
}
