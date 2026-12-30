// FK-158: a club's matches around one of them, by weekend and midweek, across competitions.
import { describe, expect, it } from 'vitest';
import { clubAround } from '../src/data/clubAround';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';

const team = (id: string) => ({ id, abbr: id, name: `${id} FC`, short: id });
const m = (id: string, day: string, c: string, x: Partial<Match> = {}): Match => ({ id, t: `${day}T18:00Z`, c, h: 'A', a: 'B', st: 'pre', ...x });
const model = buildModel({
  v: 1, generatedAt: '', season: '', clubs: [{ ...team('A'), league: 'eng.1', region: 'europe' }], teams: { A: team('A'), B: team('B') }, comps: {}, tables: {}, leaders: {},
  matches: [
    m('0', '2026-10-31', 'eng.1'),
    m('1', '2026-11-07', 'eng.1'), // Saturday
    m('2', '2026-11-10', 'uefa.champions'), // Tuesday
    m('off', '2026-11-14', 'eng.1', { st: 'ppd' }),
    m('3', '2026-11-20', 'eng.1'), // Friday
    m('4', '2026-11-23', 'eng.1'), // Monday: the same weekend
    m('5', '2026-11-25', 'uefa.champions'), // Wednesday
    m('6', '2026-12-12', 'eng.1'),
    m('7', '2026-12-19', 'eng.1'),
  ],
} as unknown as Snapshot, 'America/Sao_Paulo');
const seen = (id: string) => clubAround(model, 'A', id).map((w) => [w.kind, w.matches.map((x) => x.id).join('+'), w.free.length, w.now]);

describe('clubAround', () => {
  it('three before and three after, in both competitions, under their windows; the windows without a match are counted', () => {
    expect(seen('3')).toEqual([
      ['wkd', '0', 0, false], ['wkd', '1', 1, false], ['mid', '2', 0, false],
      // the postponed match of the 14th is not played: that weekend and the midweek after it are free
      ['wkd', '3+4', 2, true], ['mid', '5', 0, false], ['wkd', '6', 4, false],
    ]);
    expect(clubAround(model, 'A', '3')[3]!.free.map((f) => f.start)).toEqual(['2026-11-13', '2026-11-17']);
  });
  it('fewer at the ends of the season', () => {
    expect(seen('0').map((w) => w[1])).toEqual(['0', '1', '2', '3']);
    expect(seen('7').map((w) => w[1])).toEqual(['4', '5', '6', '7']);
  });
  it('a postponed match itself is in its own window; a club or a match that is not known gives nothing', () => {
    expect(seen('off').find((w) => w[3])![1]).toBe('off');
    expect(clubAround(model, 'B', '3')).toEqual([]);
    expect(clubAround(model, 'A', 'x')).toEqual([]);
  });
});
