// FK-90: the points 8th and 24th place ended a past league phase on come from the History data, and equal the 8th and
// 24th rows of that season's final table (ESPN's official one, kept in the same file but not used by the code).

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Ctx, type FootyCtx } from '../src/components/ctx';
import { PastCuts } from '../src/components/UclRail';
import type { HistSeason } from '../src/data/history';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { FIRST_LEAGUE_PHASE_YEAR, leaguePhasePoints, pastCut } from '../src/data/uclPast';

const DIR = join(import.meta.dirname, '../public/history/uefa.champions');
const season = (year: number) => JSON.parse(readFileSync(join(DIR, `${year}.json`), 'utf8')) as HistSeason;
const years = readdirSync(DIR).map((f) => Number(f.slice(0, 4))).filter((y) => y >= FIRST_LEAGUE_PHASE_YEAR);
afterEach(cleanup);

describe('pastCut', () => {
  it('there are past editions with a league phase to check (2024-25 and 2025-26 at least)', () => {
    expect(years).toEqual(expect.arrayContaining([2024, 2025]));
  });
  for (const year of years) {
    it(`${year}: 8th and 24th equal the 8th and 24th rows of the season's final table`, () => {
      const s = season(year);
      const rows = [...s.tables[0]!.rows].sort((a, b) => a.rank - b.rank);
      expect(rows).toHaveLength(36);
      expect(pastCut(s)).toEqual({ year, label: s.label, eighth: rows[7]!.pts, twentyFourth: rows[23]!.pts });
      // and every other place too: the rebuilt points are the table's
      expect(leaguePhasePoints(s)).toEqual(rows.map((r) => r.pts).sort((a, b) => b - a));
    });
  }
  it('2024-25, as everyone saw it: 8th on 16 points, 24th on 11', () => {
    expect(pastCut(season(2024))).toMatchObject({ eighth: 16, twentyFourth: 11 });
  });
  it('a season that cannot be rebuilt gives nothing: groups (2023-24), a game missing, a game without a score', () => {
    expect(existsSync(join(DIR, '2023.json'))).toBe(true);
    expect(pastCut(season(2023))).toBeUndefined();
    const s = season(2024);
    const first = s.matches.findIndex((m) => m.r === 'League Phase');
    expect(pastCut({ ...s, matches: s.matches.filter((_, i) => i !== first) })).toBeUndefined();
    expect(pastCut({ ...s, matches: s.matches.map((m, i) => (i === first ? { ...m, st: 'pre' as const, hs: undefined, as: undefined } : m)) })).toBeUndefined();
  });
});

describe('PastCuts', () => {
  const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
  const base: FootyCtx = { model: buildModel(snap, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
  const cuts = [2025, 2024].map((y) => pastCut(season(y))!);

  it('one line per edition, newest first, each opening that season in History', () => {
    const onHistory = vi.fn();
    render(<Ctx.Provider value={{ ...base, onHistory }}><PastCuts cuts={cuts} /></Ctx.Provider>);
    const lines = screen.getAllByTestId('ucl-past-line');
    expect(lines.map((l) => l.textContent)).toEqual(cuts.map((c) => `${c.label} 8th ended on ${c.eighth} pts · 24th ended on ${c.twentyFourth} pts`));
    fireEvent.click(lines[1]!);
    expect(onHistory).toHaveBeenCalledWith('uefa.champions', 2024);
  });
  it('no edition: no block', () => {
    render(<Ctx.Provider value={base}><PastCuts cuts={[]} /></Ctx.Provider>);
    expect(screen.queryByTestId('ucl-rail-past')).toBeNull();
  });
});
