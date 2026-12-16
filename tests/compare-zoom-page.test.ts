// FK-129 / FK-130: the zoomed stretch and the two clubs side by side are pages of their own: the address carries them,
// a fresh visit reads them back, a team click leaves them, the bar's step moves a zoom a day and a comparison a month.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel, opponentOf } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { comparePage, defaultPage, pageFromSearch, pagePart, pageSearch, stepPage, teamClickPage, vsOf, zoomOf } from '../src/components/page';
import { meetingsOf, monthDays } from '../src/components/CompareView';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-12-01';
const LIV = '364', ARS = '359';

describe('FK-129 zoom page', () => {
  const base = { ...defaultPage(today), view: 'cal' as const, team: LIV, span: 'month' as const, zoom: { from: '2026-12-07', to: '2026-12-12' } };
  it('writes and reads the address', () => {
    const q = pageSearch(base);
    expect(q).toContain('zoom=2026-12-07..2026-12-12');
    const back = pageFromSearch(q, today, model);
    expect(zoomOf(back)).toEqual(base.zoom);
    expect(back.team).toBe(LIV);
    expect(pagePart(back, model)).toBe('LIV · 7 to 12 Dec');
  });
  it('a bad stretch is ignored', () => expect(zoomOf(pageFromSearch('?view=cal&team=364&zoom=2026-12-01..2026-12-31', today, model))).toBeUndefined());
  it('the step moves it a day; a team click leaves it', () => {
    expect(zoomOf(stepPage(base, 1, model))).toEqual({ from: '2026-12-08', to: '2026-12-13' });
    expect(zoomOf(teamClickPage(base, ARS, today, today))).toBeUndefined();
  });
});

describe('FK-130 compare page', () => {
  const m = model.byTeam.get(LIV)!.find((x) => opponentOf(x, LIV) === ARS)!;
  it('opens on the match month, writes and reads the address', () => {
    const p = comparePage(defaultPage(today), LIV, ARS, model.dayOf(m), m.id);
    expect(vsOf(p)).toBe(ARS);
    expect(p.month).toBe(model.dayOf(m).slice(0, 7));
    const back = pageFromSearch(pageSearch(p), today, model);
    expect(vsOf(back)).toBe(ARS);
    expect(back.vsMatch).toBe(m.id);
    expect(back.month).toBe(p.month);
    expect(pagePart(back, model)).toMatch(/^LIV and ARS · /);
  });
  it('a List stays a List; the step moves a month; a team click and an unknown club leave it', () => {
    const p = comparePage({ ...defaultPage(today), view: 'list', team: LIV }, LIV, ARS, '2026-12-05');
    expect(p.view).toBe('list');
    expect(stepPage(p, 1, model).month).toBe('2027-01');
    expect(vsOf(stepPage(p, 1, model))).toBe(ARS);
    expect(vsOf(teamClickPage(p, ARS, today, today))).toBeUndefined();
    expect(vsOf(pageFromSearch('?view=cal&team=364&vs=999999', today, model))).toBeUndefined();
    expect(vsOf(pageFromSearch('?view=cal&team=364&vs=364', today, model))).toBeUndefined();
  });
  it('meetings and month days', () => {
    expect(meetingsOf(model, LIV, ARS).has(m.id)).toBe(true);
    expect(meetingsOf(model, ARS, LIV)).toEqual(meetingsOf(model, LIV, ARS));
    expect(monthDays('2027-02')).toHaveLength(28);
    expect(monthDays('2026-12').at(-1)).toBe('2026-12-31');
  });
});
