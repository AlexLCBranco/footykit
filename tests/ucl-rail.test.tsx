// FK-87: the rail's "if it ended now" picture comes from the knockout section's own code (ifEndedNow), and shows only
// when the room beside the tables is wide enough (railFits).

import { cleanup, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Ctx, type FootyCtx } from '../src/components/ctx';
import { ifEndedNow, uclBracketOf } from '../src/components/UclKnockout';
import { RAIL_GAP, RAIL_W, railFits, UclRail } from '../src/components/UclRail';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { leaguePhaseMatches, uclTable } from '../src/data/ucl';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
afterEach(cleanup);

describe('ifEndedNow', () => {
  const table = uclTable(snap);
  const now = ifEndedNow(table, uclBracketOf(table, snap.matches));
  const at = (n: number) => table.rows[n - 1]!.team;
  it('mid league phase: 4 sections, the teams at 9/10 v 23/24 → 7/8 … 15/16 v 17/18 → 1/2', () => {
    expect(now.map((s) => [s.places.seeded, s.places.unseeded, s.places.r16])).toEqual([
      [[9, 10], [23, 24], [7, 8]], [[11, 12], [21, 22], [5, 6]], [[13, 14], [19, 20], [3, 4]], [[15, 16], [17, 18], [1, 2]],
    ]);
    for (const s of now) {
      expect(s.seeded).toEqual([at(s.places.seeded[0]), at(s.places.seeded[1])]);
      expect(s.unseeded).toEqual([at(s.places.unseeded[0]), at(s.places.unseeded[1])]);
      expect(s.r16).toEqual([at(s.places.r16[0]), at(s.places.r16[1])]);
    }
  });
  it('a finished league phase: nothing (the real ties take over)', () => {
    const lp = new Set(leaguePhaseMatches(snap).map((m) => m.id));
    const done: Snapshot = { ...snap, matches: snap.matches.map((m): Match => (lp.has(m.id) && m.st !== 'post' ? { ...m, st: 'post', hs: 1, as: 0 } : m)) };
    const t = uclTable(done);
    expect(t.complete).toBe(true);
    expect(ifEndedNow(t, uclBracketOf(t, done.matches))).toEqual([]);
  });
  it('the rail lists 8 pairings, each with a seeded mark, and the round-of-16 places beside each section', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    render(<Ctx.Provider value={ctx}><UclRail now={now} today="2026-11-21" /></Ctx.Provider>);
    expect(screen.getAllByTestId('ucl-rail-pair')).toHaveLength(8);
    expect(screen.getAllByTestId('ucl-rail-r16')).toHaveLength(4);
    for (const p of screen.getAllByTestId('ucl-rail-pair')) expect(p.querySelectorAll('.fk-rail-seed')).toHaveLength(1);
  });
});

describe('railFits', () => {
  it('needs the rail and its gap beside the tables, never less', () => {
    expect(railFits(1840, 1153)).toBe(true);
    expect(railFits(1840, 1840 - RAIL_W - RAIL_GAP)).toBe(true);
    expect(railFits(1840, 1840 - RAIL_W - RAIL_GAP + 1)).toBe(false);
    expect(railFits(1216, 1153)).toBe(false);
  });
});
