// FK-81: the league tables' column sets (src/data/leagueSplits.ts) on the recorded snapshot: home + away and
// top half + bottom half add up to the Main record for every team, now and after an earlier round, and the games
// behind a record are the right ones.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEAGUES } from '../config/leagues';
import type { LeagueSlug } from '../config/season';
import { countedMatches, recordOf, setRecords, splitGames, topHalf, type Rec } from '../src/data/leagueSplits';
import { leagueTable } from '../src/data/leagueTable';
import { leagueMatchdays, tableAfter } from '../src/data/matchdays';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const SLUGS = Object.keys(LEAGUES) as LeagueSlug[];
const sum = (a: Rec, b: Rec): Rec => ({ p: a.p + b.p, w: a.w + b.w, d: a.d + b.d, l: a.l + b.l, gf: a.gf + b.gf, ga: a.ga + b.ga, pts: a.pts + b.pts });
const main = (r: Rec) => [r.p, r.w, r.d, r.l, r.gf, r.ga, r.pts];

describe.each(SLUGS)('%s', (league) => {
  const { days } = leagueMatchdays(snap, league);
  const latest = days.latest;
  const cases = [{ n: latest, rows: leagueTable(snap, league).rows }, { n: Math.max(1, latest - 3), rows: tableAfter(snap, league, Math.max(1, latest - 3)).rows }];
  it.each(cases.map((c) => [c.n, c] as const))('after round %i: home + away and top + bottom half add up to the Main record', (_, { n, rows }) => {
    const played = countedMatches(snap, league, n, latest);
    const order = rows.map((r) => r.team);
    const ha = setRecords(order, played, 'homeAway');
    const tb = setRecords(order, played, 'halves');
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      const want = [r.p, r.w, r.d, r.l, r.gf, r.ga, r.pts];
      expect(main(sum(...ha.get(r.team)!)), snap.teams[r.team]!.abbr).toEqual(want);
      expect(main(sum(...tb.get(r.team)!)), snap.teams[r.team]!.abbr).toEqual(want);
    }
  });
  it('a home record\'s games are the team\'s home games, and its wins are the ones it won', () => {
    const played = countedMatches(snap, league, latest, latest);
    const order = cases[0]!.rows.map((r) => r.team);
    const top = topHalf(order);
    for (const t of order) {
      const home = splitGames(t, played, 'home', top);
      expect(home.every((m) => m.h === t)).toBe(true);
      expect(recordOf(t, home)).toEqual(setRecords(order, played, 'homeAway').get(t)![0]);
      expect(splitGames(t, played, 'home', top, 'w').every((m) => m.hs! > m.as!)).toBe(true);
      expect(splitGames(t, played, 'top', top).every((m) => top.has(m.h === t ? m.a : m.h))).toBe(true);
    }
  });
});

it('the top half is the first half of the table, the middle team with the top on an odd count', () => {
  expect([...topHalf(['a', 'b', 'c', 'd'])]).toEqual(['a', 'b']);
  expect([...topHalf(['a', 'b', 'c', 'd', 'e'])]).toEqual(['a', 'b', 'c']);
});
