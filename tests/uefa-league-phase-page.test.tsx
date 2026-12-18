// FK-136 / FK-137: the Europa League's and the Conference League's page, from the Champions League's component: every
// team with what its place means, the games per team read from the data, no pots, the gap said in plain words, and a
// knockout tie once it is drawn.

import { cleanup, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Ctx, type FootyCtx } from '../src/components/ctx';
import UclPage from '../src/components/UclPage';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { phaseFromData, uclTable } from '../src/data/ucl';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
function show(s: Snapshot, comp?: string) {
  const ctx: FootyCtx = { model: buildModel(s, 'UTC'), now: Date.parse('2026-11-21T15:00:00Z'), timeZone: 'UTC', live: { matches: new Map() } as unknown as FootyCtx['live'], onSeries: () => {} };
  return render(<Ctx.Provider value={ctx}><UclPage comp={comp} today="2026-11-21" /></Ctx.Provider>);
}
afterEach(cleanup);

describe.each([['uefa.europa', 'Europa League', 8], ['uefa.europa.conf', 'Conference League', 6]] as const)('%s page', (comp, name, games) => {
  it('its name, every team with its place meaning, the games per team from the data', () => {
    show(snap, comp);
    expect(screen.getByTestId('ucl-title').textContent).toContain(name);
    expect(screen.getByTestId('ucl-matchday').textContent).toMatch(new RegExp(`of ${games}$`));
    const rows = screen.getAllByTestId('ucl-row');
    expect(rows).toHaveLength(36);
    for (const r of rows) {
      expect(within(r).getAllByTestId('ucl-square')).toHaveLength(games);
      expect(within(r).getByTestId('ucl-rank').getAttribute('title')).toMatch(/^\d+(st|nd|rd|th): (round of 16|knockout play-off|eliminated)/);
      // no pots in its hovers: footykit has none for it
      expect(r.innerHTML).not.toContain('pot ');
    }
    expect(within(rows.at(-1)!).getByTestId('ucl-rank').getAttribute('title')).toContain('no place in another competition');
  });
  it('the teams are its own, not the Champions League\'s', () => {
    show(snap, comp);
    const mine = new Set(snap.tables[comp]![0]!.rows.map((r) => snap.teams[r.team]!.abbr));
    for (const r of screen.getAllByTestId('ucl-row')) expect(mine.has(r.getAttribute('data-team')!)).toBe(true);
  });
  it('no Pots tab; what is missing is said in plain words', () => {
    show(snap, comp);
    expect(screen.queryByTestId('ucl-tabs')).toBeNull();
    expect(screen.getByTestId('ucl-missing').textContent).toContain("The draw pots. footykit's data source does not give them");
  });
  it('a knockout tie shows once it is drawn', () => {
    const t = uclTable(snap, undefined, phaseFromData(snap, comp));
    const [a, b] = [t.rows[8]!.team, t.rows[23]!.team];
    const leg = (id: string, h: string, aw: string, day: string): Match => ({ id, t: `${day}T20:00Z`, c: comp, st: 'pre', h, a: aw, r: 'Knockout Round Playoffs', leg: id.endsWith('1') ? 1 : 2 });
    show({ ...snap, matches: [...snap.matches, leg('fk136-1', b, a, '2027-02-18'), leg('fk136-2', a, b, '2027-02-25')] }, comp);
    const ties = screen.getAllByTestId('ko-tie');
    expect(ties).toHaveLength(1);
    expect(ties[0]!.textContent).toContain(snap.teams[a]!.short);
  });
});

describe('the Champions League page is as it was', () => {
  it('its name, 8 games, the Pots and the pots in the hovers', () => {
    show(snap);
    expect(screen.getByTestId('ucl-title').textContent).toContain('Champions League');
    expect(screen.getByTestId('ucl-matchday').textContent).toMatch(/of 8$/);
    expect(screen.queryByTestId('ucl-missing')).toBeNull();
    expect(screen.getAllByTestId('ucl-square')[0]!.getAttribute('title')).toMatch(/: pot \d/);
  });
});
