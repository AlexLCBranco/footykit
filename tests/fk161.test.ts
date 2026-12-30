// FK-161: Spots: each rule from a small schedule, the examples in words, the page's address and its cards' order.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayChangePage } from '../src/components/nav';
import { defaultPage, isPage, pageFromSearch, pageSearch, pageTitle, shareSearch, spotsPage, stepPage } from '../src/components/page';
import { buildModel, type Model } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { exampleText, SPOT_FLAGS, SPOT_KM, sortSpots, spotCounts, spotExample, spotMatches, spotRow, spotRows } from '../src/data/spots';

const LONDON = { v: 'Emirates Stadium', city: 'London', ctry: 'England' };
const MADRID = { v: 'Santiago Bernabéu', city: 'Madrid', ctry: 'Spain' };
const team = (id: string, name = `${id} FC`) => ({ id, abbr: id, name, short: id });
/** Clubs A and B are followed; C, D and the open slot T are not. Every match is in London unless it says so. */
function world(list: (Partial<Match> & { on: string })[]): { model: Model; at: (id: string) => Match } {
  const matches = list.map(({ on, ...x }, i): Match => ({ id: String(i), t: `${on}T18:00Z`, c: 'eng.1', h: 'A', a: 'C', st: 'pre', ...LONDON, ...x }));
  const snap = { v: 1, generatedAt: '', season: '', clubs: ['A', 'B'].map((x) => ({ ...team(x), league: 'eng.1', region: 'europe' })), teams: { A: team('A'), B: team('B'), C: team('C'), D: team('D'), T: team('T', 'TBD Home') }, comps: { 'uefa.champions': { slug: 'uefa.champions', code: 'UCL', name: 'Champions League', kind: 'continental' } }, tables: {}, matches } as unknown as Snapshot;
  return { model: buildModel(snap, 'UTC'), at: (id) => matches.find((m) => m.id === id)! };
}
const flags = (list: Parameters<typeof world>[0], id: string, who = 'A') => {
  const { model, at } = world(list);
  return [...spotRow(model, at(id), who).flags].sort();
};
// Nov 14 is a Saturday, Nov 17 a Tuesday, Nov 21 a Saturday

describe('2nd match this week', () => {
  it('a match in the midweek or weekend just before, however many days ago', () => {
    expect(flags([{ on: '2026-11-17' }, { on: '2026-11-23' }], '1')).toEqual(['second']); // Tuesday, then the Monday after
    expect(flags([{ on: '2026-11-13' }, { on: '2026-11-19' }], '1')).toEqual(['second']); // Friday, then the Thursday after
  });
  it('an earlier match of the same weekend counts too; a later one does not', () => {
    const list = [{ on: '2026-11-07' }, { on: '2026-11-20' }, { on: '2026-11-23' }];
    expect(flags(list, '2')).toEqual(['second']);
    expect(flags(list, '1')).toEqual(['rested']);
  });
  it('a match that is off was not played', () => {
    expect(flags([{ on: '2026-11-14' }, { on: '2026-11-17', st: 'ppd' }, { on: '2026-11-21' }], '2')).toEqual(['rested']);
  });
});

describe('rested', () => {
  it('nothing in the window just before', () => expect(flags([{ on: '2026-11-14' }, { on: '2026-11-21' }], '1')).toEqual(['rested']));
  it('not at the season\'s start, and never said of a club whose matches are not all known', () => {
    expect(flags([{ on: '2026-11-21' }], '0')).toEqual([]);
    expect(flags([{ on: '2026-11-14' }, { on: '2026-11-21' }], '1', 'C')).toEqual([]);
  });
  it('says when the free days are national teams\' days', () => {
    const { model, at } = world([{ on: '2026-11-07' }, { on: '2026-11-14', h: 'B' }, { on: '2026-11-21' }]);
    expect(spotRow(model, at('2'), 'A').fifa).toBeDefined();
    const later = world([{ on: '2026-11-28' }, { on: '2026-12-05' }]);
    expect(spotRow(later.model, later.at('1'), 'A').fifa).toBeUndefined();
  });
});

describe('cup match next', () => {
  it('a cup in the next window, not a league match, not a window later', () => {
    expect(flags([{ on: '2026-11-21' }, { on: '2026-11-25', c: 'uefa.champions' }], '0')).toEqual(['cup']);
    expect(flags([{ on: '2026-11-21' }, { on: '2026-11-25' }], '0')).toEqual([]);
    expect(flags([{ on: '2026-11-21' }, { on: '2026-11-28', c: 'uefa.champions' }], '0')).toEqual([]);
  });
});

describe('long trip', () => {
  it('from the last match\'s stadium, counted from the limit', () => {
    const { model, at } = world([{ on: '2026-11-17' }, { on: '2026-11-21', h: 'C', a: 'A', ...MADRID }]);
    const r = spotRow(model, at('1'), 'A');
    expect(r.trip!.km).toBeGreaterThan(SPOT_KM);
    expect([...r.flags]).toEqual(['second', 'trip']);
    expect(spotRow(model, at('1'), 'C').trip).toBeUndefined(); // not followed: where it was before is not known
  });
  it('back home after a midweek match far away: a trip; after a rest: none, it was home already', () => {
    expect(flags([{ on: '2026-11-17', h: 'C', a: 'A', ...MADRID }, { on: '2026-11-21' }], '1')).toEqual(['second', 'trip']);
    const { model, at } = world([{ on: '2026-11-14', h: 'C', a: 'A', ...MADRID }, { on: '2026-11-21' }]);
    const r = spotRow(model, at('1'), 'A');
    expect([[...r.flags], r.stayedHome, r.trip]).toEqual([['rested'], true, undefined]);
  });
  it('a stadium not known: no trip', () => {
    expect(flags([{ on: '2026-11-17' }, { on: '2026-11-21', h: 'C', a: 'A', v: undefined, city: undefined }], '1')).toEqual(['second']);
  });
});

it('a team not known yet has no spots, though its stand-in is in many matches', () => {
  expect(flags([{ on: '2026-11-17', h: 'T', a: 'B' }, { on: '2026-11-21', h: 'T', a: 'A' }, { on: '2026-11-25', h: 'T', a: 'B', c: 'uefa.champions' }], '1', 'T')).toEqual([]);
});

it('the examples say it with the club, in short sentences', () => {
  const { model, at } = world([{ on: '2026-11-17' }, { on: '2026-11-21', h: 'C', a: 'A', ...MADRID }, { on: '2026-11-25', h: 'D', a: 'A', c: 'uefa.champions' }, { on: '2026-12-05' }]);
  const r = spotRow(model, at('1'), 'A');
  expect(exampleText(model, r, 'second')).toBe('A plays C on Sat, Nov 21. Its match before is on Tue, Nov 17, against C.');
  expect(exampleText(model, r, 'cup')).toBe('A plays C on Sat, Nov 21. Then it plays D in the Champions League on Wed, Nov 25.');
  expect(exampleText(model, r, 'trip')).toMatch(/^A plays C on Sat, Nov 21\. That match is in Madrid\. Its match before is in London, 1,\d{3} km away\.$/);
  expect(exampleText(model, spotRow(model, at('3'), 'A'), 'rested')).toBe('A plays C on Sat, Dec 5. It has no match from Tue, Dec 1 to Thu, Dec 3.');
});

describe('the recorded season', () => {
  const model = buildModel(JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as Snapshot, 'America/Sao_Paulo');
  const day = '2026-11-21';
  const rows = spotRows(model, spotMatches(model, day));
  it('two rows a match, home first; no club is both rested and on its 2nd match', () => {
    expect(rows.length).toBe(2 * spotMatches(model, day).length);
    expect(rows.every((r, i) => r.team === (i % 2 ? r.m.a : r.m.h))).toBe(true);
    expect(rows.some((r) => r.flags.has('second') && r.flags.has('rested'))).toBe(false);
    for (const f of SPOT_FLAGS) expect(spotCounts(rows)[f]).toBe(rows.filter((r) => r.flags.has(f)).length);
  });
  it('every rule has a real club as its example, on a day without one too, on each side of the focus', () => {
    for (const d of [day, '2026-11-17', '2026-12-25']) for (const focus of [undefined, 'europe', 'south-america'] as const) for (const f of SPOT_FLAGS) {
      const r = spotExample(model, d, f, focus);
      expect(r?.flags.has(f), `${d} ${focus} ${f}`).toBe(true);
      expect(exampleText(model, r!, f)).not.toMatch(/undefined|Unknown/);
    }
  });
  it('by time a card has a match\'s two clubs; else each club its own, the longest trip first', () => {
    expect(sortSpots(model, rows, 'time', false, true).every((c) => c.length === 2 && c[0]!.m === c[1]!.m)).toBe(true);
    const km = sortSpots(model, rows, 'trip', true, false).map((c) => c[0]!.trip?.km ?? -1);
    expect(km).toHaveLength(rows.length);
    expect(km).toEqual([...km].sort((a, b) => b - a));
  });
  it('the address keeps the spot, a link its day; another day shows every club again', () => {
    const p = spotsPage(defaultPage(day), day, 'cup');
    expect(pageSearch(p)).toBe('?view=spots&spot=cup&date=2026-11-21');
    expect(pageFromSearch(shareSearch(p), '2026-12-30', model)).toMatchObject({ view: 'spots', spot: 'cup', day });
    expect(pageFromSearch('?view=spots&spot=nonsense', day, model).spot).toBeUndefined();
    expect(isPage(p)).toBe(true);
    expect(pageTitle(p, model)).toContain('Spots · Nov 21');
    expect(dayChangePage(p, stepPage(p, 1, model), model)).toMatchObject({ view: 'spots', day: '2026-11-22', spot: undefined });
    expect(dayChangePage(p, p, model).spot).toBe('cup');
  });
});
