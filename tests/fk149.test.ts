// FK-149: a cup's knockout bracket as plain data for the gauntlet (src/data/cupBracket.ts), on the recorded snapshots
// (2026-11-14 and 2026-12-24), the recorded 2025-26 Champions League and the World Cup files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cupBracket, cupBracketComps, type BracketTie, type CupBracket } from '../src/data/cupBracket';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot, Team } from '../src/data/snapshot';
import type { WcEdition } from '../src/data/worldcup';

const read = <T,>(f: string) => JSON.parse(readFileSync(join(import.meta.dirname, f), 'utf8')) as T;
const snap = read<Snapshot>('fixtures/snapshot.json');
const TZ = 'America/Sao_Paulo';
const data = buildModel(snap, TZ);
const shape = (b?: CupBracket) => b?.rounds.map((r) => [r.name, r.legs, r.ties.length, r.ties.filter((t) => t.a).length]);
const show = (t: BracketTie) => `${t.a?.abbr ?? '?'} ${t.score?.join('-') ?? 'v'} ${t.b?.abbr ?? '?'}${t.pens ? ` p${t.pens.join('-')}` : ''}`;
/** Every known `next` points at a tie with one of this tie's teams, at the place the guide promises. */
const checkNext = (b: CupBracket) => b.rounds.forEach((r, i) => r.ties.forEach((t, j) => {
  if (t.next === undefined) return;
  const after = b.rounds[i + 1]!, n = after.ties[t.next]!;
  expect([t.a?.id, t.b?.id].some((x) => x && (x === n.a?.id || x === n.b?.id))).toBe(true);
  expect(t.next).toBe(after.ties.length === r.ties.length ? j : Math.floor(j / 2));
}));
const withMatches = (change: (ms: Match[]) => Match[], teams: Record<string, Team> = {}) => buildModel({ ...snap, matches: change(snap.matches), teams: { ...snap.teams, ...teams } }, TZ);

describe('a cup over two legs: the 2026 Libertadores', () => {
  const b = cupBracket(data, 'conmebol.libertadores')!;
  it('has its rounds in order, every tie in its place', () => {
    expect([b.name, b.season]).toEqual(['Libertadores', '2026']);
    expect(shape(b)).toEqual([['Round of 16', 2, 8, 8], ['Quarter-finals', 2, 4, 4], ['Semi-finals', 2, 2, 2], ['Final', 1, 1, 1]]);
    checkNext(b);
    expect(b.rounds.slice(0, 3).every((r) => r.ties.every((t) => t.winner && t.next !== undefined))).toBe(true);
  });
  it('gives the legs, the aggregate, the shootout and who went through (Wikipedia)', () => {
    expect(b.rounds[0]!.ties.map(show).sort()).toEqual(['CDUC 1-4 EST', 'COQ 1-1 PLA p6-7', 'COR 1-0 ROS', 'CPT 1-2 PAL', 'FLA 3-2 CRU', 'IDV 4-1 TOL', 'LDU 1-1 MIR p5-4', 'RIV 1-1 FLU p4-5']);
    const t = b.rounds[0]!.ties.find((x) => x.a!.abbr === 'COQ')!;
    expect(t.winner).toBe(t.b!.id);
    expect(t.legs).toHaveLength(2);
    expect(t.legs.map((l) => l.home)).toEqual([t.b!.id, t.a!.id]);
    expect(t.legs[1]!.pens).toEqual([6, 7]);
    expect(t.legs[0]!.pens).toBeUndefined();
  });
  it('a final still to play has its day and no score', () => {
    const f = b.rounds[3]!.ties[0]!;
    expect([f.score, f.winner, f.next]).toEqual([undefined, undefined, undefined]);
    expect(f.legs).toEqual([expect.objectContaining({ day: '2026-11-28' })]);
    expect(f.legs[0]!.score).toBeUndefined();
  });
  it('the first leg alone: its score, nobody through', () => {
    const last = b.rounds[2]!.ties[0]!.legs[1]!.id;
    const t = cupBracket(withMatches((ms) => ms.filter((m) => m.id !== last && !(m.c === 'conmebol.libertadores' && m.r === 'Final'))), 'conmebol.libertadores')!.rounds[2]!.ties.find((x) => x.legs.length === 1)!;
    expect(t.score).toBeDefined();
    expect([t.winner, t.next]).toEqual([undefined, undefined]);
  });
});

describe('rounds not drawn yet', () => {
  const CDL = 'conmebol.libertadores';
  it('are empty places, and the ties before them don\'t say where they lead', () => {
    const b = cupBracket(withMatches((ms) => ms.filter((m) => !(m.c === CDL && ['Quarterfinals', 'Semifinals', 'Final'].includes(m.r!)))), CDL)!;
    expect(shape(b)).toEqual([['Round of 16', 2, 8, 8], ['Quarter-finals', 2, 4, 0], ['Semi-finals', 2, 2, 0], ['Final', 1, 1, 0]]);
    expect(b.rounds[1]!.ties[0]).toEqual({ legs: [] });
    expect(b.rounds[0]!.ties.every((t) => t.winner && t.next === undefined)).toBe(true);
  });
  it('half drawn: the drawn tie sits over its own two, the others stay clear of it', () => {
    const full = cupBracket(data, CDL)!;
    const keep = new Set(full.rounds[1]!.ties[2]!.legs.map((l) => l.id));
    const b = cupBracket(withMatches((ms) => ms.filter((m) => !(m.c === CDL && (['Semifinals', 'Final'].includes(m.r!) || (m.r === 'Quarterfinals' && !keep.has(m.id)))))), CDL)!;
    checkNext(b);
    expect(b.rounds[1]!.ties.filter((t) => t.a)).toHaveLength(1);
    expect(b.rounds[0]!.ties.filter((t) => t.next !== undefined)).toHaveLength(2);
    expect(b.rounds[0]!.ties.filter((t) => t.a)).toHaveLength(8);
  });
  it('one team known, the other not (ESPN\'s "TBD"): the known one is there', () => {
    const h = snap.matches.find((m) => m.c === CDL && m.r === 'Semifinals')!.h;
    const tbd = { id: 'tbd1', name: 'TBD Away', short: 'TBD', abbr: 'TBD' };
    const b = cupBracket(withMatches((ms) => [...ms.filter((m) => !(m.c === CDL && m.r === 'Final')), { ...snap.matches.find((m) => m.c === CDL && m.r === 'Final')!, h, a: 'tbd1' }], { tbd1: tbd }), CDL)!;
    expect(b.rounds[3]!.ties).toEqual([{ a: expect.objectContaining({ id: h }), legs: [] }]);
    checkNext(b);
    expect(b.rounds[2]!.ties.filter((t) => t.next === 0)).toHaveLength(1);
  });
  it('a new season with only its first rounds, and a league phase still going: all places empty', () => {
    const next = buildModel(read<Snapshot>('fixtures/snapshot-2027.json'), TZ);
    const b = cupBracket(next, CDL)!;
    expect(b.season).toBe('2027');
    expect(shape(b)!.map((r) => r.slice(2))).toEqual([[8, 0], [4, 0], [2, 0], [1, 0]]);
    expect(shape(cupBracket(data, 'uefa.champions'))).toEqual([['Play-offs', 2, 8, 0], ['Round of 16', 2, 8, 0], ['Quarter-finals', 2, 4, 0], ['Semi-finals', 2, 2, 0], ['Final', 1, 1, 0]]);
  });
});

describe('domestic cups', () => {
  it('one game a tie: the EFL Cup from its first round of 16 ties, the semi-finals over two', () => {
    const b = cupBracket(data, 'eng.league_cup')!;
    expect(shape(b)).toEqual([['Third Round', 1, 16, 16], ['Fourth Round', 1, 8, 8], ['Quarter-finals', 1, 4, 4], ['Semi-finals', 2, 2, 0], ['Final', 1, 1, 0]]);
    checkNext(b);
    const t = b.rounds[1]!.ties[0]!;
    expect(t.legs).toHaveLength(1);
    const l = t.legs[0]!;
    expect(t.score).toEqual(l.home === t.a!.id ? l.score : [...l.score!].reverse());
    expect([t.a!.id, t.b!.id]).toContain(t.winner);
  });
  it('the Coppa Italia starts at the round of 16, where the seeded clubs come in', () => {
    expect(shape(cupBracket(data, 'ita.coppa_italia'))!.map((r) => [r[0], r[2]])).toEqual([['Round of 16', 8], ['Quarter-finals', 4], ['Semi-finals', 2], ['Final', 1]]);
    const early = withMatches((ms) => ms.filter((m) => !(m.c === 'ita.coppa_italia' && !/First|Second|Preliminary/.test(m.r!))));
    expect(shape(cupBracket(early, 'ita.coppa_italia'))!.map((r) => [r[0], r[3]])).toEqual([['Round of 16', 0], ['Quarter-finals', 0], ['Semi-finals', 0], ['Final', 0]]);
  });
  it('a cup still in its early rounds: the round of 16 on, empty', () => {
    expect(shape(cupBracket(data, 'eng.fa'))!.map((r) => r.slice(2))).toEqual([[8, 0], [4, 0], [2, 0], [1, 0]]);
  });
});

describe('the Champions League of 2025-26, played to the end', () => {
  const fx = read<{ teams: Record<string, Team>; matches: Match[] }>('fixtures/ucl-2025-26.json');
  const b = cupBracket(buildModel({ ...snap, teams: fx.teams, matches: fx.matches }, TZ), 'uefa.champions')!;
  it('each play-off leads to the round-of-16 tie at the same place, then two by two', () => {
    expect(shape(b)!.map((r) => r.slice(2))).toEqual([[8, 8], [8, 8], [4, 4], [2, 2], [1, 1]]);
    checkNext(b);
    expect(b.rounds.slice(0, 4).every((r) => r.ties.every((t) => t.next !== undefined && t.winner))).toBe(true);
    expect(b.rounds[4]!.ties[0]!.winner).toBeDefined();
  });
});

describe('the World Cup, and competitions without a knockout', () => {
  const wc = (y: number) => read<WcEdition>(`../public/worldcup/${y}.json`);
  it('comes from its edition', () => {
    const b = cupBracket(data, 'fifa.world', wc(2022))!;
    expect(shape(b)!.map((r) => r.slice(2))).toEqual([[8, 8], [4, 4], [2, 2], [1, 1]]);
    checkNext(b);
    const f = b.rounds[3]!.ties[0]!;
    expect([f.a!.name, f.score, f.pens, f.b!.name, f.winner]).toEqual(['Argentina', [3, 3], [4, 2], 'France', f.a!.id]);
    expect(cupBracket(data, 'fifa.world', wc(2026))!.rounds[0]!.ties).toHaveLength(16);
  });
  it('1938: the walkover is an empty place, a replay counts by its own score', () => {
    const b = cupBracket(data, 'fifa.world', wc(1938))!;
    checkNext(b);
    expect(b.rounds[0]!.ties.filter((t) => !t.a)).toHaveLength(1);
    const t = b.rounds[0]!.ties.find((x) => x.legs.length === 2)!;
    expect(t.winner).toBe(t.score![0] > t.score![1] ? t.a!.id : t.b!.id);
  });
  it('none for 1950 (no final), a league, or an unknown competition', () => {
    expect(cupBracket(data, 'fifa.world', wc(1950))).toBeUndefined();
    expect(cupBracket(data, 'fifa.world')).toBeUndefined();
    expect(cupBracket(data, 'eng.1')).toBeUndefined();
    expect(cupBracket(data, 'nope')).toBeUndefined();
  });
  it('lists the cups it answers for', () => {
    const cs = cupBracketComps(data);
    expect(cs.map((c) => c.comp).sort()).toEqual(['bra.copa_do_brazil', 'conmebol.libertadores', 'conmebol.sudamericana', 'eng.fa', 'eng.league_cup', 'esp.copa_del_rey', 'fra.coupe_de_france', 'ger.dfb_pokal', 'ita.coppa_italia', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf']);
    for (const c of cs) { const b = cupBracket(data, c.comp)!; checkNext(b); expect(b.rounds.at(-1)!.ties, c.comp).toHaveLength(1); }
  });
});
