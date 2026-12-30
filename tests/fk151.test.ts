// FK-151: the opponent's place in a league table's squares: its place in the table on show, for played and coming matches,
// now and after an earlier round.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEAGUE_SLUGS } from '../src/components/page';
import { leagueTable } from '../src/data/leagueTable';
import { leagueMatchdays, tableAfter } from '../src/data/matchdays';
import { opponentPlaces } from '../src/data/position';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;

it('the other team\'s place, at home and away; a shared place is shared', () => {
  const at = opponentPlaces([{ team: 'A', rank: 1, p: 3 }, { team: 'B', rank: 2, p: 3 }, { team: 'C', rank: 2, p: 2 }]);
  expect([at('A', { h: 'A', a: 'B' }), at('B', { h: 'A', a: 'B' }), at('A', { h: 'C', a: 'A' })]).toEqual([2, 1, 2]);
});

it('no place before the first game', () => {
  expect(opponentPlaces([{ team: 'A', rank: 1, p: 0 }, { team: 'B', rank: 1, p: 0 }])('A', { h: 'A', a: 'B' })).toBeUndefined();
});

describe.each(LEAGUE_SLUGS)('%s', (league) => {
  const { days } = leagueMatchdays(snap, league);
  const now = leagueTable(snap, league).rows;
  const back = tableAfter(snap, league, days.latest - 4).rows;
  it.each([['now', now], ['four rounds back', back]] as const)('%s: every square, played or not, has its opponent\'s place in that table', (_, rows) => {
    const at = opponentPlaces(rows);
    for (const r of rows) {
      expect(r.last.length).toBeGreaterThan(0);
      for (const m of [...r.last, ...r.next]) expect(at(r.team, m)).toBe(rows.find((x) => x.team === (m.h === r.team ? m.a : m.h))!.rank);
    }
  });
  it('the places follow the round shown', () => {
    expect(back.map((r) => `${r.team} ${r.rank}`)).not.toEqual(now.map((r) => `${r.team} ${r.rank}`));
  });
});
