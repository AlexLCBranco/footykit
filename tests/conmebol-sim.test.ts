// FK-112: the Libertadores / Sudamericana simulator (qualifying rounds + groups) on the real 2026 edition.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CUPS } from '../config/conmebol';
import { clearAll, clickLeg, h2hExample, isSlot, qgComp, qgInput, resetLeg, setLeg, simulateQg, tieExample, type QgView } from '../src/data/conmebolSim';
import type { Snapshot } from '../src/data/snapshot';
import { EMPTY, readStore, setWinner, writeStore, type Sim } from '../src/data/whatif';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const LIB = CUPS.find((c) => c.slug === 'conmebol.libertadores')!;
const SULA = CUPS.find((c) => c.slug === 'conmebol.sudamericana')!;
const lib = qgInput(snap, LIB);
const sula = qgInput(snap, SULA);
const id = (name: string) => Object.values(snap.teams).find((t) => t.name === name || t.short === name)!.id;
const nm = (t: string) => snap.teams[t]?.name ?? t;
const sulaOf = (libView: QgView, sim: Sim = EMPTY) => simulateQg(sula, sim, { drop: libView.drop, label: libView.label });
const legOf = (v: QgView, round: string, home: string, away: string) =>
  v.rounds.find((r) => r.round === round)!.ties.flatMap((t) => t.legs).find((l) => l.m.h === id(home) && l.m.a === id(away))!;
const groupOf = (v: QgView, team: string) => v.groups.find((g) => g.rows.some((r) => r.team === id(team)))?.name;

describe('the real 2026 edition', () => {
  const lv = simulateQg(lib, EMPTY);
  const sv = sulaOf(lv);

  it('every match is filled in', () => {
    expect(lv.filled).toBe(lv.total);
    expect(lv.total).toBe(6 + 16 + 8 + 96);
    expect(sv.filled).toBe(16 + 96);
  });

  it('the group tables equal the real final tables, place by place', () => {
    for (const [v, slug] of [[lv, LIB.slug], [sv, SULA.slug]] as const) {
      for (const g of v.groups) {
        const real = snap.tables[slug]!.find((t) => t.name === g.name)!;
        expect(g.rows.map((r) => nm(r.team)), g.name).toEqual(real.rows.map((r) => nm(r.team)));
        expect(g.rows.map((r) => r.pts)).toEqual(real.rows.map((r) => r.pts));
        expect(g.complete).toBe(true);
      }
    }
  });

  it('the qualifying winners are the real ones, shootouts included', () => {
    const r1 = lv.rounds[0]!.ties.map((t) => nm(t.winner!)).sort();
    expect(r1).toEqual(['2 de Mayo', 'Deportivo Táchira', 'Juventud']);
    const r3 = lv.rounds[2]!.ties;
    expect(r3.map((t) => nm(t.winner!)).sort()).toEqual(['Barcelona SC', 'Deportes Tolima', 'Independiente Medellín', 'Sporting Cristal']);
    expect(r3.find((t) => nm(t.winner!) === 'Sporting Cristal')!.pens).toBe('real');
    expect(sv.rounds[0]!.ties).toHaveLength(16);
    expect(sv.rounds[0]!.ties.filter((t) => t.pens === 'real')).toHaveLength(6);
  });

  it('the knockout places follow the tables', () => {
    expect(lv.places.map((p) => [p.label, p.teams.length])).toEqual([['Round of 16', 16], ['Sudamericana play-offs', 8]]);
    expect(sv.places.map((p) => [p.label, p.teams.length])).toEqual([['Round of 16', 8], ['Play-offs v a Libertadores 3rd', 8]]);
    expect(lv.places[1]!.teams.map((t) => nm(t.team))).toContain('Boca Juniors');
  });

  it('the round 3 losers are in the Sudamericana groups', () => {
    expect([...lv.drop.keys()].map(nm).sort()).toEqual(['Botafogo', 'Carabobo', "O'Higgins", 'Juventud'].sort());
    expect(groupOf(sv, 'Botafogo')).toBe('Group E');
  });

  it('the worked examples come from real results', () => {
    const short = (t: string) => snap.teams[t]!.short;
    expect(tieExample(lib, short)!.join(' ')).toMatch(/penalties: Táchira won 5-3/);
    expect(tieExample(sula, short)!.join(' ')).toMatch(/a draw\. .*won 3-2/);
    const ex = h2hExample(lv, short);
    expect(ex![0]).toMatch(/both finished on \d+ points/);
  });
});

describe('changing results', () => {
  it('a click changes a group match and the table moves', () => {
    const v0 = simulateQg(lib, EMPTY);
    const g = v0.groups[0]!;
    const bottom = g.rows[3]!.team, top = g.rows[0]!.team;
    // the bottom team wins every one of its games 9-0
    let sim: Sim = EMPTY;
    for (const l of g.legs.filter((x) => x.h === bottom || x.a === bottom)) sim = setLeg(sim, l, l.h === bottom ? { h: 9, a: 0 } : { h: 0, a: 9 });
    const v1 = simulateQg(lib, sim);
    expect(v1.groups[0]!.rows[0]!.team).toBe(bottom);
    expect(v1.groups[0]!.rows[0]!.pts).toBe(18);
    expect(v1.groups[0]!.rows.map((r) => r.team)).toContain(top);
    expect(v1.places[0]!.teams.map((t) => t.team)).toContain(bottom);
  });

  it('the click cycle ends empty, and a reset brings the real result back', () => {
    const v = simulateQg(lib, EMPTY);
    const leg = v.groups[0]!.legs[0]!;
    let sim: Sim = EMPTY;
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const l = simulateQg(lib, sim).groups[0]!.legs[0]!;
      sim = clickLeg(sim, l);
      const s = simulateQg(lib, sim).groups[0]!.legs[0]!.score;
      seen.push(s ? `${s.h}-${s.a}` : '');
    }
    expect(seen.at(-1) === '' || seen.includes('')).toBe(true);
    const emptied = simulateQg(lib, sim).groups[0]!.legs[0]!;
    if (!emptied.score) expect(sim.none?.[leg.m.id]).toBe(true);
    const back = simulateQg(lib, resetLeg(sim, emptied)).groups[0]!.legs[0]!;
    expect(back.score).toEqual(leg.score);
    expect(back.touched).toBe(false);
  });

  it('a changed round 3 tie sends the other team into the group with empty results, and drops the real winner', () => {
    // Barcelona SC v Botafogo: 1-1, then Botafogo 0-1 Barcelona SC. Make the second leg 2-0 to Botafogo.
    const v0 = simulateQg(lib, EMPTY);
    const sim = setLeg(EMPTY, legOf(v0, 'Third Stage', 'Botafogo', 'Barcelona SC'), { h: 2, a: 0 });
    const v = simulateQg(lib, sim);
    const tie = v.rounds[2]!.ties.find((t) => t.legs.some((l) => l.m.h === id('Botafogo')))!;
    expect(nm(tie.winner!)).toBe('Botafogo');
    expect(groupOf(v, 'Botafogo')).toBe('Group D');
    expect(groupOf(v, 'Barcelona SC')).toBeUndefined();
    const d = v.groups.find((g) => g.name === 'Group D')!;
    const bota = d.legs.filter((l) => l.h === id('Botafogo') || l.a === id('Botafogo'));
    expect(bota).toHaveLength(6);
    expect(bota.every((l) => !l.score)).toBe(true); // never credited with Barcelona's results
    expect(d.legs.filter((l) => l.score)).toHaveLength(6); // the other three teams' games between them stay
    expect(d.complete).toBe(false);
    expect(d.rows.find((r) => r.team === id('Botafogo'))!.p).toBe(0);
    // the Sudamericana: Barcelona takes Botafogo's place in Group E, its matches empty
    const sv = sulaOf(v);
    expect(groupOf(sv, 'Barcelona SC')).toBe('Group E');
    expect(groupOf(sv, 'Botafogo')).toBeUndefined();
    const e = sv.groups.find((g) => g.name === 'Group E')!;
    expect(e.legs.filter((l) => l.h === id('Barcelona SC') || l.a === id('Barcelona SC')).every((l) => !l.score)).toBe(true);
  });

  it('a tie level on goals needs a shootout winner, then it goes through', () => {
    const v0 = simulateQg(lib, EMPTY);
    let sim = setLeg(EMPTY, legOf(v0, 'Third Stage', 'Botafogo', 'Barcelona SC'), { h: 0, a: 0 });
    let v = simulateQg(lib, sim);
    let tie = v.rounds[2]!.ties.find((t) => t.legs.some((l) => l.m.h === id('Botafogo')))!;
    expect(tie.pens).toBe('needed');
    expect(tie.winner).toBeUndefined();
    const d = v.groups.find((g) => g.name === 'Group D')!;
    const slot = d.rows.find((r) => isSlot(r.team))!;
    expect(v.label(slot.team)).toMatch(/^Winner of /);
    expect(sulaOf(v).groups.some((g) => g.rows.some((r) => /^Loser of /.test(v.label(r.team))))).toBe(true);
    sim = setWinner(sim, tie.key, id('Botafogo'));
    v = simulateQg(lib, sim);
    tie = v.rounds[2]!.ties.find((t) => t.key === tie.key)!;
    expect(tie.pens).toBe('pick');
    expect(groupOf(v, 'Botafogo')).toBe('Group D');
  });

  it('a change in round 1 carries through round 2 and round 3', () => {
    // 2 de Mayo beat Alianza Lima 2-1 on aggregate; make Alianza win the second leg 3-0
    const v0 = simulateQg(lib, EMPTY);
    const sim = setLeg(EMPTY, legOf(v0, 'First Stage', 'Alianza Lima', '2 de Mayo'), { h: 3, a: 0 });
    const v = simulateQg(lib, sim);
    const r2 = v.rounds[1]!.ties.find((t) => t.legs.some((l) => l.m.h === id('2 de Mayo') || l.m.a === id('2 de Mayo')))!;
    expect([r2.a, r2.b].map(nm)).toContain('Alianza Lima');
    expect(r2.legs.every((l) => !l.score)).toBe(true);
    expect(r2.winner).toBeUndefined();
    // Sporting Cristal's group place now waits on that tie
    expect(groupOf(v, 'Sporting Cristal')).toBeUndefined();
    expect(v.groups.find((g) => g.name === 'Group F')!.rows.some((r) => isSlot(r.team))).toBe(true);
  });

  it('clear every result empties all; back to real is the empty scenario', () => {
    const v = simulateQg(lib, clearAll());
    expect(v.filled).toBe(0);
    expect(v.groups.every((g) => g.rows.every((r) => r.pts === 0))).toBe(true);
    expect(v.rounds[0]!.ties.every((t) => !t.winner)).toBe(true);
    // round 2 is between slots and known teams; nothing goes through
    expect(v.groups.some((g) => g.rows.some((r) => isSlot(r.team)))).toBe(true);
  });

  it('a cleared or emptied scenario is kept and read back', () => {
    const v = simulateQg(lib, EMPTY);
    const sim = clickLeg({ ...clearAll() }, v.groups[0]!.legs[0]!);
    const s2 = setLeg(EMPTY, v.groups[0]!.legs[0]!, undefined);
    const text = writeStore({ current: sim, saved: [{ name: 'Emptied', sim: s2 }] }, qgComp(LIB.slug), null);
    const back = readStore(text, qgComp(LIB.slug));
    expect(back.current.blank).toBe(1);
    expect(back.saved[0]!.sim.none).toEqual({ [v.groups[0]!.legs[0]!.m.id]: true });
    expect(readStore(writeStore({ current: clearAll(), saved: [] }, qgComp(LIB.slug), null), qgComp(LIB.slug)).current.blank).toBe(1);
  });
});
