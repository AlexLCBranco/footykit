// FK-150: a league table ranked by the home, away, top-half or bottom-half record: points, then the league's own
// tie-breakers on that record's games, and how far each place is from the real table's.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LeagueSlug } from '../config/season';
import { LEAGUE_SLUGS, pageFromSearch, pageSearch, rankOf } from '../src/components/page';
import { leaguePage } from '../src/components/nav';
import { countedMatches, rankedBy, recordOf, splitGames, topHalf, type RankBy } from '../src/data/leagueSplits';
import { leagueTable } from '../src/data/leagueTable';
import { leagueMatchdays, tableAfter } from '../src/data/matchdays';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';

const BYS: RankBy[] = ['home', 'away', 'top', 'bottom'];
const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;

/** A four-team league from "home hs-as away" lines, a day apart, in order; "home - away" = still to play. */
function mini(league: LeagueSlug, lines: string[]) {
  const matches = lines.map((l, i): Match => {
    const [h, s, a] = l.split(' ') as [string, string, string];
    const t = `2026-09-${String(i + 1).padStart(2, '0')}T15:00Z`;
    return s === '-' ? { id: `m${i}`, t, c: league, st: 'pre', h, a } : { id: `m${i}`, t, c: league, st: 'post', h, a, hs: Number(s.split('-')[0]), as: Number(s.split('-')[1]) };
  });
  const names = ['A', 'B', 'C', 'D'];
  return { matches, tables: { [league]: [{ rows: names.map((team) => ({ team })) }] }, teams: Object.fromEntries(names.map((x) => [x, { name: x }])) } as unknown as Snapshot;
}
const rank = (s: Snapshot, league: LeagueSlug, by: RankBy) => {
  const { days } = leagueMatchdays(s, league);
  return rankedBy(s, league, leagueTable(s, league).rows, days.latest, days.latest, by);
};
const show = (x: ReturnType<typeof rankedBy>) => x.rows.map((r) => `${r.rank}${r.level ? '=' : ''}${r.team} ${r.pts} ${x.moves.get(r.team)!.delta}`);

// The real order: A 10 points, then B (+2), D (-1) and C (-5) with 4 each
const LINES = [
  'A 1-0 B', 'C 2-0 D', // A home 3; C home 3
  'B 3-0 C', 'D 0-1 A', // B home 3; A away 3
  'A 2-0 C', 'B 1-1 D', // A home 6; B home 4, D away 1
  'D - B', 'C 0-0 A',
  'C - B', 'D 2-0 C',
];

describe('a small league, by hand', () => {
  const s = mini('eng.1', LINES);
  it('the real order', () => expect(leagueTable(s, 'eng.1').rows.map((r) => `${r.team} ${r.pts}`)).toEqual(['A 10', 'B 4', 'D 4', 'C 4']));
  it('home: points first, then goal difference between teams level on points', () => {
    // C won 2-0 and drew 0-0 (4, +2), B won 3-0 and drew 1-1 (4, +3)
    expect(show(rank(s, 'eng.1', 'home'))).toEqual(['1A 6 0', '2B 4 0', '3C 4 1', '4D 3 -1']);
  });
  it('away: the ▲▼ say how far from the real table', () => {
    // away: A 4, D 1, B 0 (0-1), C 0 (0-3, 0-2, 0-2)
    expect(show(rank(s, 'eng.1', 'away'))).toEqual(['1A 4 0', '2D 1 1', '3B 0 -1', '4C 0 0']);
  });
  it('each half counts only the games against it; the halves are the real table\'s (A and B on top)', () => {
    // against A and B: A 3 (1-0), B 0 (0-1), C 1 (0-3, 0-2, 0-0), D 1 (0-1, 1-1)
    expect(show(rank(s, 'eng.1', 'top'))).toEqual(['1A 3 0', '2D 1 1', '3C 1 1', '4B 0 -2']);
    // against C and D: A 7, B 4, C 3 and D 3 (level on goals too: 2-2 each, so they share 3rd)
    expect(show(rank(s, 'eng.1', 'bottom'))).toEqual(['1A 7 0', '2B 4 0', '3=C 3 1', '3=D 3 0']);
  });
});

describe('the league\'s own tie-breakers', () => {
  it('the Brasileirão puts wins before goal difference, the Premier League does not', () => {
    // home: A one win 1-0 and two defeats 0-3 (3 points, 1 win); B three draws (3 points, 0 wins, difference 0)
    const lines = ['A 1-0 B', 'A 0-3 C', 'A 0-3 D', 'B 0-0 A', 'B 0-0 C', 'B 0-0 D'];
    const order = (l: LeagueSlug) => rank(mini(l, lines), l, 'home').rows.filter((r) => r.team === 'A' || r.team === 'B').map((r) => r.team);
    expect(order('bra.1')).toEqual(['A', 'B']);
    expect(order('eng.1')).toEqual(['B', 'A']);
  });
  it('LaLiga\'s head-to-head compares the two home games between the two, once both are played', () => {
    // home: A beat B 1-0; B beat A 2-0 (3 points each, B better at home against A); A's other home win is bigger
    const lines = ['A 1-0 B', 'B 2-0 A', 'A 5-0 C', 'B 1-0 C'];
    expect(rank(mini('esp.1', lines), 'esp.1', 'home').rows.slice(0, 2).map((r) => r.team)).toEqual(['B', 'A']);
    expect(rank(mini('eng.1', lines), 'eng.1', 'home').rows.slice(0, 2).map((r) => r.team)).toEqual(['A', 'B']);
  });
});

describe.each(LEAGUE_SLUGS)('%s, the recorded season', (league) => {
  const { days } = leagueMatchdays(snap, league);
  it.each(BYS)('ranked by %s: every team once, in the order of the points its columns show, now and three rounds back', (by) => {
    for (const n of [days.latest, Math.max(1, days.latest - 3)]) {
      const rows = n < days.latest ? tableAfter(snap, league, n).rows : leagueTable(snap, league).rows;
      const r = rankedBy(snap, league, rows, n, days.latest, by);
      const played = countedMatches(snap, league, n, days.latest);
      const top = topHalf(rows.map((x) => x.team));
      expect(r.rows.map((x) => x.team).sort()).toEqual(rows.map((x) => x.team).sort());
      for (const x of r.rows) {
        const rec = recordOf(x.team, splitGames(x.team, played, by, top));
        expect({ p: x.p, w: x.w, d: x.d, l: x.l, gf: x.gf, ga: x.ga, pts: x.pts }).toEqual(rec);
        expect(x.rank + r.moves.get(x.team)!.delta).toBe(rows.find((y) => y.team === x.team)!.rank);
      }
      expect(r.rows.every((x, i) => i === 0 || r.rows[i - 1]!.pts >= x.pts)).toBe(true);
    }
  });
});

describe('the address', () => {
  const model = buildModel(snap, 'America/Sao_Paulo');
  const open = (q: string) => pageFromSearch(q, '2026-11-21', model);
  it.each(['?view=table&league=eng.1&by=away', '?view=table&league=bra.1&team=819-2026&by=top'])('%s is read back and written the same', (q) => expect(pageSearch(open(q))).toBe(q));
  it('a league\'s calendar page keeps it too; another league and nonsense are the real table', () => {
    expect(pageSearch(open('?view=league&comp=eng.1&by=home'))).toContain('by=home');
    const other = leaguePage(open('?view=table&league=eng.1&by=away'), 'esp.1', 'table', '2026-11-21');
    expect(rankOf(other)).toBeUndefined();
    expect(pageSearch(other)).toBe('?view=table&league=esp.1');
    expect(rankOf(open('?view=table&league=eng.1&by=shoes'))).toBeUndefined();
  });
});
