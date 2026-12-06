// FK-89: the best and worst place each team can still finish the league phase in (finishRange, points only). Checked
// on a real finished season (2025-26, recorded): rewound to after matchdays 5, 6 and 7, every team's real final place
// is inside its range; on this season's recorded table played on: the range holds the current place and agrees with
// every stakes chip; and against random completions of this season.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Match, Snapshot } from '../src/data/snapshot';
import { leaguePhaseMatches, uclTable, type UclTable } from '../src/data/ucl';
import { finishRange, stakeChips } from '../src/data/uclStakes';

const base = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const fx = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/ucl-2025-26.json'), 'utf8')) as { teams: Snapshot['teams']; matches: Match[] };

function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const goals = (r: () => number) => [0, 0, 1, 1, 1, 2, 2, 3, 4][Math.floor(r() * 9)]!;

/** This season's snapshot with every league-phase match before `until` played (random scores). */
function playedUntil(until: string, seed: number): Snapshot {
  const r = rng(seed);
  const lp = new Set(leaguePhaseMatches(base).map((m) => m.id));
  return { ...base, matches: base.matches.map((m): Match => (lp.has(m.id) && m.st !== 'post' && m.t < until ? { ...m, st: 'post', hs: goals(r), as: goals(r) } : m)) };
}

const ranges = (t: UclTable) => new Map(t.rows.map((r) => [r.team, finishRange(t, r.team)]));

describe('a finished season (2025-26): every final place is inside every range shown on the way', () => {
  const teams = new Set(fx.matches.filter((m) => /league/i.test(m.r ?? '')).flatMap((m) => [m.h, m.a]));
  const phase = { pots: new Map([...teams].map((t) => [t, 1 as const])), from: '2025-09-16', to: '2026-01-28' };
  const snap: Snapshot = { ...base, teams: fx.teams, matches: fx.matches, tables: {} };
  const final = uclTable(snap, undefined, phase);
  const lp = leaguePhaseMatches(snap, phase).sort((a, b) => a.t.localeCompare(b.t));
  /** the season rewound to after matchday `md`: its first 18 × md matches played, the rest not yet */
  const after = (md: number) => {
    const keep = new Set(lp.slice(0, 18 * md).map((m) => m.id));
    const rest = new Set(lp.map((m) => m.id).filter((id) => !keep.has(id)));
    return uclTable({ ...snap, matches: snap.matches.map((m): Match => (rest.has(m.id) ? { ...m, st: 'pre', hs: undefined, as: undefined } : m)) }, undefined, phase);
  };

  it('the final table is complete', () => {
    expect(final.complete).toBe(true);
    expect(final.rows).toHaveLength(36);
  });
  it.each([5, 6, 7])('after matchday %i', (md) => {
    const t = after(md);
    expect(t.matchday).toBe(md);
    const rs = ranges(t);
    let narrow = 0;
    final.rows.forEach((row, i) => {
      const { best, worst } = rs.get(row.team)!;
      expect(best, fx.teams[row.team]!.abbr).toBeLessThanOrEqual(i + 1);
      expect(worst, fx.teams[row.team]!.abbr).toBeGreaterThanOrEqual(i + 1);
      if (worst - best < 35) narrow++;
    });
    expect(narrow).toBeGreaterThan(0); // the test isn't empty: some ranges say something
  });
});

const states = [
  { name: 'after matchday 4 (recorded)', snap: base },
  { name: 'after matchday 5', snap: playedUntil('2026-11-27', 5) },
  { name: 'eve of matchday 7', snap: playedUntil('2027-01-15', 7) },
  { name: 'eve of matchday 8', snap: playedUntil('2027-01-25', 8) },
];

describe.each(states)('$name', ({ snap }) => {
  const t = uclTable(snap);
  const rs = ranges(t);
  it('best ≤ the place now ≤ worst, for every team', () => {
    t.rows.forEach((r, i) => {
      const { best, worst } = rs.get(r.team)!;
      expect(best).toBeGreaterThanOrEqual(1);
      expect(worst).toBeLessThanOrEqual(36);
      expect(best).toBeLessThanOrEqual(i + 1);
      expect(worst).toBeGreaterThanOrEqual(i + 1);
    });
  });
  it('never contradicts a stakes chip: "Top 8 ✓" → worst ≤ 8, "Out" → best ≥ 25, "Top 24 ✓" → worst ≤ 24', () => {
    for (const r of t.rows) {
      const { best, worst } = rs.get(r.team)!;
      const texts = stakeChips(t, r.team).map((c) => c.text);
      if (texts.includes('Top 8 ✓')) expect(worst).toBeLessThanOrEqual(8);
      if (texts.includes('Top 24 ✓')) expect(worst).toBeLessThanOrEqual(24);
      if (texts.includes('Out')) expect(best).toBeGreaterThanOrEqual(25);
    }
  });
});

it('eve of matchday 8: every final place in 500 random completions is inside the range', () => {
  const snap = states[3]!.snap;
  const t = uclTable(snap);
  const rs = ranges(t);
  const r = rng(42);
  const open = leaguePhaseMatches(snap).filter((m) => m.st !== 'post').map((m) => m.id);
  for (let n = 0; n < 500; n++) {
    const scores = new Map(open.map((id) => [id, [goals(r), goals(r)] as const]));
    const fin = uclTable({ ...snap, matches: snap.matches.map((m) => (scores.has(m.id) ? { ...m, st: 'post' as const, hs: scores.get(m.id)![0], as: scores.get(m.id)![1] } : m)) });
    fin.rows.forEach((row, i) => {
      const { best, worst } = rs.get(row.team)!;
      expect(i + 1).toBeGreaterThanOrEqual(best);
      expect(i + 1).toBeLessThanOrEqual(worst);
    });
  }
}, 60_000);
