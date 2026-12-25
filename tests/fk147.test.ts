// FK-147: the lit rows of a league table: the matches between the picked teams, the gaps, a single team's next games,
// and the picks in the address.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { leaguePage } from '../src/components/nav';
import { LEAGUE_SLUGS, litOf, pageFromSearch, pageSearch } from '../src/components/page';
import { leagueMatches, leagueTable } from '../src/data/leagueTable';
import { buildModel, isPlayed } from '../src/data/model';
import { meetings, nextGames, pickedTable } from '../src/data/picked';
import type { Match, Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-21';

const m = (id: string, day: string, h: string, a: string, st: Match['st'] = 'pre', hs?: number, as?: number): Match => ({ id, t: `${day}T15:00Z`, c: 'eng.1', st, h, a, hs, as });
const list = [
  m('later', '2027-03-01', 'B', 'A'),
  m('off', '2026-10-01', 'C', 'B', 'ppd'),
  m('second', '2026-10-10', 'C', 'A', 'post', 0, 0),
  m('first', '2026-09-01', 'A', 'B', 'post', 2, 1),
  m('soon', '2027-01-05', 'A', 'C'),
  m('gone', '2027-01-06', 'B', 'C', 'can'),
  m('other', '2026-12-01', 'A', 'D'),
];
const ids = (x: Match[]) => x.map((y) => y.id);

describe('the matches between the picked teams', () => {
  it('three teams: the played ones and the ones to come by date, a called-off one last, no cancelled one, nobody else', () => {
    const r = meetings(list, ['A', 'B', 'C']);
    expect(ids(r.played)).toEqual(['first', 'second']);
    expect(ids(r.toCome)).toEqual(['soon', 'later', 'off']);
  });
  it('two teams: only theirs', () => {
    const r = meetings(list, ['B', 'A']);
    expect([ids(r.played), ids(r.toCome)]).toEqual([['first'], ['later']]);
  });
  it.each(LEAGUE_SLUGS)('%s: the first three of the table meet six times in all, played and to come', (league) => {
    const { matches } = leagueMatches(snap, league);
    const teams = leagueTable(snap, league).rows.slice(0, 3).map((r) => r.team);
    const r = meetings(matches, teams);
    expect(r.played.every(isPlayed)).toBe(true);
    expect(r.toCome.some(isPlayed)).toBe(false);
    expect(new Set([...r.played, ...r.toCome].map((x) => `${x.h}-${x.a}`)).size).toBe(6);
  });
});

describe('the gaps', () => {
  it('in the table\'s order, whatever the order of the clicks; each pair both ways', () => {
    const rows = [{ team: 'A', rank: 1, pts: 30 }, { team: 'D', rank: 2, pts: 28 }, { team: 'B', rank: 3, pts: 25 }, { team: 'C', rank: 3, pts: 25 }];
    expect(pickedTable(rows, ['C', 'A', 'B'])).toEqual([
      { team: 'A', rank: 1, pts: 30, gaps: [0, 5, 5] },
      { team: 'B', rank: 3, pts: 25, gaps: [-5, 0, 0] },
      { team: 'C', rank: 3, pts: 25, gaps: [-5, 0, 0] },
    ]);
  });
});

describe('one team alone', () => {
  it('its next games, at most five, the called-off one last', () => {
    expect(ids(nextGames(list, 'A'))).toEqual(['other', 'soon', 'later']);
    expect(ids(nextGames(list, 'B'))).toEqual(['later', 'off']);
    expect(nextGames(leagueMatches(snap, 'eng.1').matches, '359')).toHaveLength(5);
  });
});

describe('the address', () => {
  it.each(['table', 'relegation'])('view %s keeps every lit team', (view) => {
    const p = pageFromSearch(`?view=${view}&league=eng.1&team=359-360-382`, today, model);
    expect(litOf(p)).toEqual(['359', '360', '382']);
    expect(pageSearch(p)).toBe(`?view=${view}&league=eng.1&team=359-360-382`);
  });
  it('a league\'s calendar keeps them too', () => {
    const p = pageFromSearch('?view=league&comp=eng.1&team=359-360', today, model);
    expect(litOf(p)).toEqual(['359', '360']);
    expect(pageSearch(p)).toContain('team=359-360');
  });
  it('the table and the relegation page of a league light the same rows; another league none', () => {
    const p = pageFromSearch('?view=table&league=eng.1&team=359-360', today, model);
    expect(litOf(leaguePage(p, 'eng.1', 'race', today))).toEqual(['359', '360']);
    const other = leaguePage(p, 'esp.1', 'table', today);
    expect(litOf(other)).toEqual([]);
    expect(pageSearch(other)).toBe('?view=table&league=esp.1');
  });
  it('nonsense lights nothing', () => {
    expect(litOf(pageFromSearch('?view=table&league=eng.1&team=ars', today, model))).toEqual([]);
  });
});
