// FK-133: the Team Calendar's opponent line shows the same result box and last-5 squares as the club's own line:
// the opponent's results as they stood at that match, for a followed club and for one read from ESPN (FK-102).
import { describe, expect, it } from 'vitest';
import { opponentLine } from '../src/data/form';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';

const day = (n: number) => `2026-0${1 + Math.floor(n / 28)}-${String(1 + (n % 28)).padStart(2, '0')}T18:00Z`;
const M = (id: string, n: number, h: string, a: string, hs?: number, as?: number, c = 'eng.1'): Match =>
  ({ id, t: day(n), c, st: hs === undefined ? 'pre' : 'post', h, a, ...(hs === undefined ? {} : { hs, as }) });
const club = (id: string, name: string) => ({ id, abbr: name.slice(0, 3).toUpperCase(), name, short: name, league: 'eng.1', region: 'europe' }) as const;
const snapOf = (matches: Match[], more: Match[] = []): Snapshot => ({
  v: 1, generatedAt: '', season: '', clubs: [club('ars', 'Arsenal'), club('che', 'Chelsea')], teams: {}, comps: {}, matches, tables: {}, more, noForm: [],
});

describe('FK-133: the opponent line', () => {
  // Chelsea (followed): six games before, then Arsenal 2-1 Chelsea, then Arsenal v Chelsea to come
  const che = [M('c1', 1, 'che', 'x', 1, 0), M('c2', 2, 'y', 'che', 0, 0), M('c3', 3, 'che', 'z', 0, 2), M('c4', 4, 'w', 'che', 1, 3), M('c5', 5, 'che', 'v', 2, 2), M('c6', 6, 'u', 'che', 0, 1)];
  const played = M('p', 10, 'ars', 'che', 2, 1);
  const toCome = M('n', 20, 'che', 'ars');
  const model = buildModel(snapOf([...che, played, toCome]));

  it('a followed opponent, a played match: its result and last 5 through this match', () => {
    const o = opponentLine(model, played, 'ars');
    expect(o.opp).toBe('che');
    expect(o.r).toBe('L');
    expect(o.line.last5).toEqual(['L', 'W', 'D', 'W', 'L']);
  });
  it('a match to come: no result box, the last 5 going into it', () => {
    const o = opponentLine(model, toCome, 'ars');
    expect(o.opp).toBe('che');
    expect(o.r).toBeUndefined();
    expect(o.line.last5).toEqual(['L', 'W', 'D', 'W', 'L']);
  });
  it('an opponent that is not followed: its results read from ESPN (snap.more), as they stood at the match', () => {
    const more = [M('x1', 1, 'sab', 'q', 0, 1, 'aze.1'), M('x2', 2, 'r', 'sab', 0, 2, 'aze.1'), M('x3', 3, 'sab', 's', 3, 3, 'aze.1'),
      M('x4', 4, 't', 'sab', 1, 0, 'aze.1'), M('x5', 5, 'sab', 'u', 2, 1, 'aze.1'), M('x6', 30, 'sab', 'q', 5, 0, 'aze.1')];
    const m = M('e', 10, 'sab', 'ars', 1, 1, 'uefa.europa');
    const o = opponentLine(buildModel(snapOf([m], more)), m, 'ars');
    expect(o.opp).toBe('sab');
    expect(o.r).toBe('D');
    // x6 comes after the match: not counted
    expect(o.line.last5).toEqual(['W', 'D', 'L', 'W', 'D']);
  });
  it('fewer than five known games: fewer results, never a guess', () => {
    const m = M('e', 10, 'ars', 'sab', 3, 0, 'uefa.europa');
    const o = opponentLine(buildModel(snapOf([m], [M('x1', 1, 'sab', 'q', 0, 1, 'aze.1')])), m, 'ars');
    expect(o.r).toBe('L');
    expect(o.line.last5).toEqual(['L', 'L']);
  });
});
