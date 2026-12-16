// FK-129: the zoomed stretch's pure helpers (calendarkit's zoom.ts rules) and the rest counts on a small model.
import { describe, expect, it } from 'vitest';
import { addDaysToSpan, parseZoom, restBefore, restPlace, spanLength, spanOf, zoomDayHead, zoomDays, zoomRange, zoomRows, zoomTitle } from '../src/data/zoom';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';

describe('zoom stretch', () => {
  it('splits rows as calendarkit: one row up to 7, then two, the first the longer', () => {
    expect(zoomRows(2)).toEqual([2]);
    expect(zoomRows(7)).toEqual([7]);
    expect(zoomRows(9)).toEqual([5, 4]);
    expect(zoomRows(14)).toEqual([7, 7]);
  });
  it('spans, days, moves', () => {
    expect(spanOf(['2026-12-12', '2026-12-07', '2026-12-09'])).toEqual({ from: '2026-12-07', to: '2026-12-12' });
    expect(spanOf(['2026-12-07', '2026-12-07'])).toBeUndefined();
    const z = { from: '2026-12-30', to: '2027-01-02' };
    expect(zoomDays(z)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(spanLength(z)).toBe(4);
    expect(addDaysToSpan(z, -1)).toEqual({ from: '2026-12-29', to: '2027-01-01' });
  });
  it('reads an address: 2 to 14 real days in order only', () => {
    expect(parseZoom('2026-12-07..2026-12-12')).toEqual({ from: '2026-12-07', to: '2026-12-12' });
    expect(parseZoom('2026-12-07..2026-12-07')).toBeUndefined();
    expect(parseZoom('2026-12-12..2026-12-07')).toBeUndefined();
    expect(parseZoom('2026-12-01..2026-12-15')).toBeUndefined(); // 15 days
    expect(parseZoom('2026-12-01..2026-12-14')).toBeDefined();
    expect(parseZoom('x..y')).toBeUndefined();
    expect(parseZoom(null)).toBeUndefined();
  });
  it('words', () => {
    expect(zoomDayHead('2026-12-10')).toBe('Thu 10 Dec');
    expect(zoomRange({ from: '2026-12-10', to: '2026-12-22' })).toBe('10 to 22 Dec');
    expect(zoomRange({ from: '2026-11-28', to: '2026-12-06' })).toBe('28 Nov to 6 Dec');
    expect(zoomRange({ from: '2026-12-28', to: '2027-01-03' })).toBe('28 Dec 2026 to 3 Jan 2027');
    expect(zoomTitle('LIV', { from: '2026-12-07', to: '2026-12-12' }, 1)).toBe('LIV · 7 to 12 Dec · 6 days · 1 match');
  });
});

describe('rest counts', () => {
  const match = (id: string, day: string, extra: Partial<Match> = {}): Match => ({ id, t: `${day}T15:00:00Z`, c: 'eng.1', st: 'post', h: '1', a: '2', hs: 1, as: 0, ...extra });
  const snap = {
    generatedAt: '2026-12-01T00:00:00Z',
    clubs: [{ id: '1' }],
    teams: {},
    comps: {},
    matches: [match('a', '2026-12-05'), match('p', '2026-12-06', { st: 'ppd' }), match('b', '2026-12-08'), match('c', '2026-12-09')],
  } as unknown as Snapshot;
  const model = buildModel(snap, 'UTC');
  const m = (id: string) => snap.matches.find((x) => x.id === id)!;
  it('days since the last match: the difference of the dates, a postponed match left out', () => {
    expect(restBefore(model, '1', m('a'))).toBeUndefined();
    expect(restBefore(model, '1', m('b'))!.days).toBe(3);
    expect(restBefore(model, '1', m('b'))!.prev.id).toBe('a');
    expect(restBefore(model, '1', m('c'))!.days).toBe(1);
  });
  it("a rest day's place in its break", () => {
    expect(restPlace(model, '1', '2026-12-06')).toEqual({ day: 1, of: 2 });
    expect(restPlace(model, '1', '2026-12-07')).toEqual({ day: 2, of: 2 });
    expect(restPlace(model, '1', '2026-12-04')).toBeUndefined();
    expect(restPlace(model, '1', '2026-12-10')).toBeUndefined();
  });
});
