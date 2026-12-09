// FK-87: the rail's "if it ended now" picture comes from the knockout section's own code (ifEndedNow), and shows only
// when the room beside the tables is wide enough (railFits).

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Ctx, type FootyCtx } from '../src/components/ctx';
import { ifEndedNow, uclBracketOf } from '../src/components/UclKnockout';
import { PointsBar, RAIL_GAP, RAIL_W, railBox, railFits, teamPicture, UclRail } from '../src/components/UclRail';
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
  it('FK-107: with no team pinned the rail draws every play-off tie, each section joined to its two top-8 teams', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    render(<Ctx.Provider value={ctx}><UclRail now={now} today="2026-11-21" /></Ctx.Provider>);
    expect(screen.getAllByTestId('ucl-rail-pair')).toHaveLength(8);
    expect(screen.getAllByTestId('ucl-rail-r16')).toHaveLength(4);
    for (const p of screen.getAllByTestId('ucl-rail-pair')) expect(p.querySelectorAll('.fk-rail-seed')).toHaveLength(1);
    expect(screen.getByTestId('ucl-rail-bracket')).toBeTruthy();
    // every tie of the 8: its seeded team, and the two it can meet
    const ties = screen.getAllByTestId('ucl-rail-pair').map((p) => [...p.querySelectorAll('.fk-rail-pos')].map((x) => Number(x.textContent)));
    expect(ties.sort((a, b) => a[0]! - b[0]!)).toEqual([[9, 23, 24], [10, 23, 24], [11, 21, 22], [12, 21, 22], [13, 19, 20], [14, 19, 20], [15, 17, 18], [16, 17, 18]]);
    for (const sec of screen.getAllByTestId('ucl-rail-section')) {
      expect(sec.querySelectorAll('[data-testid="ucl-rail-pair"]')).toHaveLength(2);
      expect(sec.querySelector('.fk-brk-join')).toBeTruthy();
      expect(sec.querySelectorAll('[data-testid="ucl-rail-r16"] .fk-rail-pos')).toHaveLength(2);
    }
  });
});

describe('railFits', () => {
  it('needs the rail and its gap beside the tables, never less', () => {
    expect(railFits(1840, 1153)).toBe(true);
    expect(railFits(1840, 1840 - RAIL_W - RAIL_GAP)).toBe(true);
    expect(railFits(1840, 1840 - RAIL_W - RAIL_GAP + 1)).toBe(false);
    expect(railFits(1216, 1153)).toBe(false);
  });
  it('FK-107: the rail starts right after the tables and takes all the width left', () => {
    expect(railBox(1840, 1153)).toEqual({ left: 1153 + RAIL_GAP, width: 1840 - 1153 - RAIL_GAP });
    expect(railBox(1840, 1152.4)).toEqual({ left: 1173, width: 667 });
    expect(railBox(1216, 1153)).toBeUndefined();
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
  it('FK-107: the most a team can reach is its points now plus 3 for each game left', () => {
    for (const [i, row] of table.rows.entries()) expect(pic(i + 1).max).toBe(row.pts + 3 * remaining(row).length);
    expect(pic(1).max).toBeGreaterThan(pic(1).row.pts);
  });
  it('FK-107: the points bar: dark to the points now, light to the most, marks where last season\'s 8th and 24th ended', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    const p = pic(10);
    render(<Ctx.Provider value={ctx}><PointsBar pic={p} last={{ year: 2025, label: '2025-26', eighth: 16, twentyFourth: 9 }} /></Ctx.Provider>);
    const bar = screen.getByTestId('ucl-rail-bar');
    expect(bar.getAttribute('data-max')).toBe(String(p.row.pts + 3 * p.left.length));
    expect((bar.querySelector('.fk-ptsbar-now') as HTMLElement).style.width).toBe(`${(p.row.pts / 24) * 100}%`);
    expect(screen.getAllByTestId('ucl-bar-mark').map((m) => [m.getAttribute('data-place'), (m as HTMLElement).style.left])).toEqual([['8th', `${(16 / 24) * 100}%`], ['24th', `${(9 / 24) * 100}%`]]);
    expect(screen.getByTestId('ucl-bar-text').textContent).toContain(`the most it can still reach, ${p.max} points (3 points for each of its ${p.left.length} games left)`);
    expect(screen.getByTestId('ucl-bar-last').textContent).toContain('8th place (16) and 24th place (9) ended last season (2025-26)');
  });
  it('a team that is not in the table: nothing', () => {
    expect(teamPicture(table, now, 'nobody')).toBeUndefined();
  });

  it('a pinned team replaces the bracket; its × unpins, "Compare" asks for a second team', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    const onClose = vi.fn();
    const p = pic(30);
    const onCompare = vi.fn();
    render(<Ctx.Provider value={ctx}><UclRail now={now} today="2026-11-21" pic={p} pinned onUnpin={onClose} onCompare={onCompare} /></Ctx.Provider>);
    expect(screen.queryAllByTestId('ucl-rail-section')).toHaveLength(0);
    expect(screen.getByTestId('ucl-rail-place').textContent).toMatch(/^30th now, with \d+ points?\. Out as it stands/);
    expect(screen.getByTestId('ucl-rail-gap').getAttribute('data-gap')).toBe(String(p.cut!.gap));
    expect(screen.getAllByTestId('ucl-rail-game')).toHaveLength(p.left.length);
    expect(screen.getByTestId('ucl-rail-bar')).toBeTruthy();
    fireEvent.click(screen.getByTestId('ucl-rail-close'));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByTestId('ucl-rail-compare-btn'));
    expect(onCompare).toHaveBeenCalledOnce();
  });
  it('compare: the two teams side by side, each with its bar and its games left', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    const [a, b] = [pic(3), pic(20)];
    render(<Ctx.Provider value={ctx}><UclRail now={now} today="2026-11-21" pic={a} other={b} pinned /></Ctx.Provider>);
    const cols = screen.getAllByTestId('ucl-rail-compare-team');
    expect(cols).toHaveLength(2);
    expect(screen.getAllByTestId('ucl-rail-bar').map((x) => x.getAttribute('data-now'))).toEqual([String(a.row.pts), String(b.row.pts)]);
    expect(cols[0]!.querySelectorAll('[data-testid="ucl-rail-game"]')).toHaveLength(a.left.length);
    expect(cols[1]!.querySelectorAll('[data-testid="ucl-rail-game"]')).toHaveLength(b.left.length);
  });
  it('a hovered team (not pinned): no ×, a line saying a click keeps it', () => {
    const ctx: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
    render(<Ctx.Provider value={ctx}><UclRail now={now} today="2026-11-21" pic={pic(10)} /></Ctx.Provider>);
    expect(screen.queryByTestId('ucl-rail-close')).toBeNull();
    expect(screen.getByTestId('ucl-rail-hint').textContent).toMatch(/Click the team's row to keep it here/);
  });
});
