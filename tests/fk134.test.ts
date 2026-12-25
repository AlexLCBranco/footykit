// FK-134: the round after a match's competition name: a league's "R17", a cup's stage and game, a league phase's or a
// group's matchday, each with a short form; nothing when the data has none.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Match, Snapshot } from '../src/data/snapshot';
import { compLabel, phaseRound, roundText } from '../src/data/compLabel';
import { leagueMatchdays, matchdays } from '../src/data/matchdays';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const cup = (r: string | undefined, leg?: number): Match => ({ id: 'x', t: '2026-09-10T22:00Z', c: 'bra.copa_do_brazil', st: 'pre', h: '1', a: '2', r, leg });

describe('FK-134 roundText', () => {
  it('a league round: "R17", the same round the hover names', () => {
    const m = snap.matches.find((x) => x.id === '401879233')!; // Man City v Fulham
    const n = leagueMatchdays(snap, 'eng.1').days.roundOf.get(m.id)!;
    expect(roundText(snap, m)).toEqual({ full: `R${n}`, short: `R${n}` });
  });
  it('a best-guess league round keeps its "~"', () => {
    const m = snap.matches.find((x) => x.c === 'bra.1')!;
    expect(roundText(snap, m)!.full).toMatch(/^~R\d+$/);
  });
  it('a cup stage with one game: the stage alone', () => {
    expect(roundText(snap, cup('Round of 32'))).toEqual({ full: 'Round of 32', short: 'R32' });
    expect(roundText(snap, cup('Final'))).toEqual({ full: 'Final', short: 'Final' });
    expect(roundText(snap, { ...cup('Seventh Round'), c: 'fra.coupe_de_france' })).toEqual({ full: 'Seventh round', short: 'Rd 7' });
  });
  it('a two-game tie: which game', () => {
    expect(roundText(snap, cup('Semifinals', 1))).toEqual({ full: 'Semi-final, game 1', short: 'SF 1' });
    expect(roundText(snap, cup('Semifinals', 2))).toEqual({ full: 'Semi-final, game 2', short: 'SF 2' });
    expect(roundText(snap, cup('Finals', 2))).toEqual({ full: 'Final, game 2', short: 'Final 2' });
    expect(roundText(snap, { ...cup('Taça Guanabara - Semifinals', 1), c: 'bra.camp.carioca' })).toEqual({ full: 'Taça Guanabara – Semi-final, game 1', short: 'TG SF 1' });
  });
  it('a group stage: the group and its matchday', () => {
    const m = snap.matches.find((x) => x.c === 'conmebol.libertadores' && x.r === 'Group Stage')!;
    const t = snap.tables[m.c]!.find((g) => g.rows.some((r) => r.team === m.h))!;
    const set = new Set(t.rows.map((r) => r.team));
    const n = matchdays([...set], snap.matches.filter((x) => x.c === m.c && x.r === 'Group Stage' && set.has(x.h) && set.has(x.a))).roundOf.get(m.id)!;
    const letter = t.name.replace('Group ', '');
    expect(roundText(snap, m)).toEqual({ full: `${t.name} R${n}`, short: `Gr ${letter} R${n}` });
    expect(compLabel(snap, m, 'Libertadores')).toBe(`Libertadores · ${t.name}, round ${n}`);
  });
  it('a group has six matchdays of two games each', () => {
    const t = snap.tables['conmebol.libertadores']![0]!;
    const set = new Set(t.rows.map((r) => r.team));
    const ms = snap.matches.filter((x) => x.c === 'conmebol.libertadores' && x.r === 'Group Stage' && set.has(x.h) && set.has(x.a));
    const counts = new Map<number, number>();
    for (const m of ms) { const n = phaseRound(snap, m)!.n; counts.set(n, (counts.get(n) ?? 0) + 1); }
    expect([...counts.entries()].sort()).toEqual([[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2]]);
  });
  it('the league phase: its matchday, 18 games each', () => {
    const ms = snap.matches.filter((x) => x.c === 'uefa.champions' && x.r === 'League Phase');
    const m = ms[0]!;
    const n = phaseRound(snap, m)!.n;
    expect(roundText(snap, m)).toEqual({ full: `League phase R${n}`, short: `LP R${n}` });
    expect(compLabel(snap, m, 'Champions League')).toBe(`Champions League · League phase, round ${n}`);
    const per = new Map<number, number>();
    for (const x of ms) { const r = phaseRound(snap, x)?.n; if (r) per.set(r, (per.get(r) ?? 0) + 1); }
    for (const [, c] of per) expect(c).toBeLessThanOrEqual(18);
    expect(Math.max(...per.keys())).toBeLessThanOrEqual(8);
  });
  it('no round in the data: nothing, never a guess', () => {
    expect(roundText(snap, cup(undefined))).toBeUndefined();
    // a group game whose group is not in the data: the stage only, no made-up matchday
    expect(roundText(snap, { ...cup('Group Stage'), c: 'conmebol.libertadores', h: 'nobody', a: 'none' })).toEqual({ full: 'Group stage', short: 'GS' });
  });
});
