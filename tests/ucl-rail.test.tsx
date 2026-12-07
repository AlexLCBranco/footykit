// FK-87: the rail's "if it ended now" picture comes from the knockout section's own code (ifEndedNow), and shows only
// when the room beside the tables is wide enough (railFits).

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Ctx, type FootyCtx } from '../src/components/ctx';
import { ifEndedNow, uclBracketOf } from '../src/components/UclKnockout';
import { RAIL_GAP, RAIL_W, railFits, teamPicture, UclRail } from '../src/components/UclRail';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { leaguePhaseMatches, remaining, uclTable } from '../src/data/ucl';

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

// FK-88: the rail as one team's picture
describe('teamPicture', () => {
  const table = uclTable(snap);
  const now = ifEndedNow(table, uclBracketOf(table, snap.matches));
  const at = (n: number) => table.rows[n - 1]!.team;
  const pic = (n: number) => teamPicture(table, now, at(n))!;

  it('10th: seeded in the play-off against 23rd / 24th, then 7th / 8th', () => {
    const p = pic(10);
    expect([p.place, p.role]).toEqual([10, 'seeded']);
    expect(p.section!.unseeded).toEqual([at(23), at(24)]);
    expect(p.section!.r16).toEqual([at(7), at(8)]);
    expect(p.cut).toBeUndefined();
  });
  it('23rd: unseeded against 9th / 10th; 5th: waits for 11th / 12th v 21st / 22nd', () => {
    expect(pic(23).role).toBe('unseeded');
    expect(pic(23).section!.seeded).toEqual([at(9), at(10)]);
    const p = pic(5);
    expect(p.role).toBe('top8');
    expect([p.section!.seeded, p.section!.unseeded]).toEqual([[at(11), at(12)], [at(21), at(22)]]);
  });
  it('30th: out, with the points gap to 24th place', () => {
    const p = pic(30);
    expect(p.role).toBe('out');
    expect(p.section).toBeUndefined();
    expect(p.cut).toEqual({ team: at(24), pts: table.rows[23]!.pts, gap: table.rows[23]!.pts - table.rows[29]!.pts });
    expect(p.cut!.gap).toBeGreaterThanOrEqual(0);
  });
  it('every team: its games left are the unplayed ones, in order, each with the opponent\'s place in the table', () => {
    for (const [i, row] of table.rows.entries()) {
      const p = pic(i + 1);
      expect(p.left.map((g) => g.slot.m.id)).toEqual(remaining(row).map((x) => x.m.id));
      for (const g of p.left) {
        expect(table.rows[g.place - 1]!.team).toBe(g.slot.opp);
        expect(g.opp.team).toBe(g.slot.opp);
      }
    }
  });
  it('a team that is not in the table: nothing', () => {
    expect(teamPicture(table, now, 'nobody')).toBeUndefined();
  });

  it('the rail shows the team instead of the 8 pairings, and its × asks to go back', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    const onClose = vi.fn();
    const p = pic(30);
    render(<Ctx.Provider value={ctx}><UclRail now={now} today="2026-11-21" pic={p} onClose={onClose} /></Ctx.Provider>);
    expect(screen.queryAllByTestId('ucl-rail-section')).toHaveLength(0);
    expect(screen.getByTestId('ucl-rail-place').textContent).toMatch(/^30th now, with \d+ points?\. Out as it stands/);
    expect(screen.getByTestId('ucl-rail-gap').getAttribute('data-gap')).toBe(String(p.cut!.gap));
    expect(screen.getAllByTestId('ucl-rail-game')).toHaveLength(p.left.length);
    fireEvent.click(screen.getByTestId('ucl-rail-close'));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
