// FK-93: what a played square on the Slate's last / next games strip says: won / drew / lost and the score, the
// team's own goals first whether it played at home or away; a shootout keeps the level score and says who won it.
import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { stripGame } from '../src/data/strip';
import { DEFAULT_STRIP_LOOK, STRIP_LOOKS, squareResult } from '../src/data/stripLook';

const m = (id: string, h: string, a: string, extra: Partial<Match> = {}): Match => ({ id, t: '2026-11-07T15:00Z', c: 'eng.1', st: 'post', h, a, ...extra });
function model(matches: Match[]) {
  const teams = Object.fromEntries(['1', '2'].map((id) => [id, { id, abbr: `T${id}`, name: `Team ${id}`, short: `T${id}` }]));
  const snap: Snapshot = { v: 1, generatedAt: '2026-11-01T00:00:00Z', season: 'x', clubs: [{ ...teams['1']!, league: 'eng.1', region: 'europe' }], teams, comps: {}, matches, tables: {} };
  return buildModel(snap, 'UTC');
}
const say = (x: Match, team = '1') => squareResult(stripGame(model([x]), team, x));

describe('squareResult (FK-93)', () => {
  it('at home: the team\'s goals first', () => {
    expect(say(m('a', '1', '2', { hs: 2, as: 1 }))).toEqual({ r: 'W', score: '2-1', words: 'won 2-1' });
    expect(say(m('a', '1', '2', { hs: 0, as: 3 }))).toEqual({ r: 'L', score: '0-3', words: 'lost 0-3' });
    expect(say(m('a', '1', '2', { hs: 1, as: 1 }))).toEqual({ r: 'D', score: '1-1', words: 'drew 1-1' });
  });
  it('away: still the team\'s own goals first (a 1-2 away win reads "won 2-1")', () => {
    expect(say(m('a', '2', '1', { hs: 1, as: 2 }))).toEqual({ r: 'W', score: '2-1', words: 'won 2-1' });
    expect(say(m('a', '2', '1', { hs: 4, as: 0 }))).toEqual({ r: 'L', score: '0-4', words: 'lost 0-4' });
    // the other side of the same match reads the other way round
    expect(say(m('a', '2', '1', { hs: 4, as: 0 }), '2')).toEqual({ r: 'W', score: '4-0', words: 'won 4-0' });
  });
  it('penalties: the match ended level, the words say who won the shootout (home and away)', () => {
    const x = m('a', '1', '2', { hs: 1, as: 1, hp: 4, ap: 3 });
    expect(say(x)).toEqual({ r: 'D', score: '1-1', words: 'drew 1-1, then won 4-3 on penalties' });
    expect(say(x, '2')).toEqual({ r: 'D', score: '1-1', words: 'drew 1-1, then lost 4-3 on penalties' });
    expect(stripGame(model([x]), '2', x).pens).toEqual([3, 4]);
  });
  it('two looks to compare, each with plain words that name all three colours; the first is what a first visit sees', () => {
    expect(STRIP_LOOKS.map(([k]) => k)).toEqual(['pill', 'score']);
    expect(DEFAULT_STRIP_LOOK).toBe('pill');
    for (const [, , tip] of STRIP_LOOKS) expect(tip).toMatch(/Green is a win, grey is a draw, red is a defeat/);
  });
  it('a match still to play has no result', () => {
    expect(say(m('a', '1', '2', { st: 'pre' }))).toBeUndefined();
    expect(stripGame(model([m('a', '1', '2', { st: 'pre' })]), '1', m('a', '1', '2', { st: 'pre' })).pens).toBeUndefined();
  });
});
