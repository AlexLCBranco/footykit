// FK-160: the Grid's fixes: the drag's days, a played match's words, the sort by matches, the two weeks in the date box.
import { describe, expect, it } from 'vitest';
import { dragDays } from '../src/components/gridDrag';
import { gridMarks, gridResult, gridTip } from '../src/components/LeagueGrid';
import { gridRange } from '../src/components/PageRows';
import { buildModel } from '../src/data/model';
import { nextGridSort, sortGridRows, type GridRow } from '../src/data/schedule';
import type { Match, Snapshot } from '../src/data/snapshot';

const m = (x: Partial<Match>): Match => ({ id: '1', t: '2026-11-21T18:00Z', c: 'eng.1', h: 'A', a: 'B', st: 'post', ...x });

describe('dragDays', () => {
  it('the nearest whole day; right is earlier; the ends stop it', () => {
    expect(dragDays(130, 100, [-9, 9])).toEqual({ shift: -1, offset: 30 });
    expect(dragDays(-60, 100, [-9, 9])).toEqual({ shift: 1, offset: 40 });
    expect(dragDays(30, 100, [-9, 9])).toEqual({ shift: 0, offset: 30 });
    expect(dragDays(5000, 100, [-2, 9])).toEqual({ shift: -2, offset: 0 });
    expect(dragDays(-5000, 100, [-2, 0])).toEqual({ shift: 0, offset: 0 });
  });
});

describe('a cell', () => {
  it('played: W, D or L and the row\'s club\'s goals first; live: the score alone; to come: nothing', () => {
    expect([gridResult(m({ hs: 2, as: 1 }), 'A')?.text, gridResult(m({ hs: 2, as: 1 }), 'B')?.text, gridResult(m({ hs: 0, as: 0 }), 'B')?.text]).toEqual(['W 2-1', 'L 1-2', 'D 0-0']);
    expect(gridResult(m({ st: 'in', hs: 0, as: 1 }), 'B')).toEqual({ r: undefined, text: '1-0' });
    expect(gridResult(m({ st: 'pre' }), 'A')).toBeUndefined();
  });
  it('the Slate\'s rest and in-a-row marks are in the hover, in words, for the row\'s club only', () => {
    const team = (id: string) => ({ id, abbr: id, name: `${id} FC`, short: id });
    const list = [m({ id: '0', t: '2026-11-10T18:00Z', a: 'C', st: 'pre' }), m({ id: '1', t: '2026-11-14T18:00Z', a: 'C', st: 'pre' }), m({ id: '2', t: '2026-11-14T18:00Z', h: 'B', a: 'C', st: 'pre' }), m({ id: '3', t: '2026-11-17T18:00Z', a: 'C', st: 'pre' }), m({ id: '4', st: 'pre' })];
    const model = buildModel({ v: 1, generatedAt: '', season: '', clubs: ['A', 'B'].map((x) => ({ ...team(x), league: 'eng.1', region: 'europe' })), teams: { A: team('A'), B: team('B'), C: team('C') }, comps: {}, tables: {}, matches: list } as unknown as Snapshot, 'UTC');
    expect(gridMarks(list[4]!, 'A', model)).toEqual(['A: the 4th midweek or weekend in a row with a match']);
    expect(gridMarks(list[4]!, 'B', model)).toEqual(['B had a rest just before this match. The other club played.']);
    expect(gridTip(list[4]!, model, 'UTC', 'B')).toContain('B had a rest');
    expect(gridTip(list[4]!, model, 'UTC')).not.toContain('rest');
  });
});

it('sort: most first, fewest first, back to A to Z; equal ones stay A to Z', () => {
  const rows = [['A', 3], ['B', 5], ['C', 3]].map(([team, n]) => ({ team, n }) as GridRow);
  const at = (s: Parameters<typeof sortGridRows>[1]) => sortGridRows(rows, s).map((r) => r.team).join('');
  expect([at('most'), at('fewest'), at(undefined)]).toEqual(['BAC', 'ACB', 'ABC']);
  expect([nextGridSort(undefined), nextGridSort('most'), nextGridSort('fewest')]).toEqual(['most', 'fewest', undefined]);
});

it('the date box: the year only when the two weeks go into another one', () => {
  expect([gridRange('2026-11-21'), gridRange('2026-12-28')]).toEqual(['Nov 21 – Dec 4', 'Dec 28 – Jan 10, 2027']);
});
