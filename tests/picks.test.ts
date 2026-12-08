// FK-97: the picks store ("My Slate"): pick / unpick, what is saved, who is told, other tabs, and the matches and days
// "My Slate" shows. On the recorded fixture (São Paulo days).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { buildModel } from '../src/data/model';
import { pickedDays, slateMatchesOn } from '../src/data/slateDays';
import type { Snapshot } from '../src/data/snapshot';
import { allHowOf, allHowPage, crumbs, whereOf } from '../src/components/nav';
import { pageFromSearch, pagePart, pageSearch, stepPage } from '../src/components/page';
import { createPicksStore, parsePicks, PICKS_KEY } from '../src/slate/picks';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-21';

/** A localStorage stand-in. */
function memory(start: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(start));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } } as Storage;
}

describe('the picks store', () => {
  it('one click picks, one more unpicks; saved at once as a list of match ids', () => {
    const disk = memory();
    const s = createPicksStore(disk, undefined);
    expect(s.has('760001')).toBe(false);
    s.toggle('760001'); s.toggle('760002');
    expect([s.has('760001'), s.has('760002')]).toEqual([true, true]);
    expect(JSON.parse(disk.getItem(PICKS_KEY)!)).toEqual(['760001', '760002']);
    s.toggle('760001');
    expect(s.has('760001')).toBe(false);
    expect(JSON.parse(disk.getItem(PICKS_KEY)!)).toEqual(['760002']);
    // nothing picked: nothing is kept
    s.toggle('760002');
    expect(disk.getItem(PICKS_KEY)).toBeNull();
  });
  it('picks survive a reload (a new store reads them)', () => {
    const disk = memory();
    createPicksStore(disk, undefined).toggle('760001');
    expect(createPicksStore(disk, undefined).has('760001')).toBe(true);
  });
  it("a pick tells that match's star and the views that list every pick, not the other cards", () => {
    const s = createPicksStore(memory(), undefined);
    const mine = vi.fn(), other = vi.fn(), every = vi.fn();
    s.subscribe('760001', mine); s.subscribe('760002', other);
    const undo = s.subscribe('*', every);
    s.toggle('760001');
    expect([mine.mock.calls.length, other.mock.calls.length, every.mock.calls.length]).toEqual([1, 0, 1]);
    undo();
    s.toggle('760001');
    expect([mine.mock.calls.length, other.mock.calls.length, every.mock.calls.length]).toEqual([2, 0, 1]);
  });
  it('all() is the same Set until a pick changes (a view reading it does not re-draw for nothing)', () => {
    const s = createPicksStore(memory(), undefined);
    const a = s.all();
    expect(s.all()).toBe(a);
    s.toggle('760001');
    expect(s.all()).not.toBe(a);
    expect([...s.all()]).toEqual(['760001']);
  });
  it('a pick made in another tab a moment ago is kept when this tab picks', () => {
    const disk = memory();
    const here = createPicksStore(disk, undefined), there = createPicksStore(disk, undefined);
    there.toggle('760009');
    here.toggle('760001');
    expect(JSON.parse(disk.getItem(PICKS_KEY)!).sort()).toEqual(['760001', '760009']);
  });
  it('follows other tabs: a `storage` event updates the picks and tells the stars that changed', () => {
    const disk = memory({ [PICKS_KEY]: '["760001"]' });
    let handler: ((e: StorageEvent) => void) | undefined;
    const win = { addEventListener: (_: string, f: (e: StorageEvent) => void) => { handler = f; }, removeEventListener: () => { handler = undefined; } } as unknown as Window;
    const s = createPicksStore(disk, win);
    const undo = s.listen();
    const one = vi.fn(), two = vi.fn();
    s.subscribe('760001', one); s.subscribe('760002', two);
    disk.setItem(PICKS_KEY, '["760001","760002"]');
    handler!({ key: PICKS_KEY } as StorageEvent);
    expect([s.has('760002'), one.mock.calls.length, two.mock.calls.length]).toEqual([true, 0, 1]);
    undo();
    expect(handler).toBeUndefined();
  });
  it('a broken or foreign value in storage is no pick at all', () => {
    expect(parsePicks(['760001', 5, 'x', '760001', null])).toEqual(['760001']);
    expect(parsePicks({ a: 1 })).toEqual([]);
    expect(createPicksStore(memory({ [PICKS_KEY]: '{not json' }), undefined).all().size).toBe(0);
  });
});

describe('"My Slate": the picked matches of the day', () => {
  const pl = slateMatchesOn(model, today, 'eng.1');
  const liga = slateMatchesOn(model, today, 'esp.1').find((m) => !model.followed.has(m.h) && !model.followed.has(m.a))!;
  const later = slateMatchesOn(model, '2026-11-27', 'eng.1')[0]!;
  const picked = new Set([pl[0]!.id, pl[3]!.id, liga.id, later.id]);
  it('only the picked matches of that day, by kick-off; also one picked on a league Slate between clubs that are not followed', () => {
    const list = slateMatchesOn(model, today, undefined, picked);
    expect(list.map((m) => m.id).sort()).toEqual([pl[0]!.id, pl[3]!.id, liga.id].sort());
    expect(list.map((m) => m.t)).toEqual(list.map((m) => m.t).sort());
    expect(slateMatchesOn(model, '2026-11-27', undefined, picked).map((m) => m.id)).toEqual([later.id]);
  });
  it('a day without a pick, and no pick at all, show nothing', () => {
    expect(slateMatchesOn(model, '2026-11-22', undefined, picked)).toEqual([]);
    expect(slateMatchesOn(model, today, undefined, new Set())).toEqual([]);
  });
  it('the days its arrows stop on: the days with a picked match, in order (a pick on an unknown match counts for nothing)', () => {
    expect(pickedDays(model, picked)).toEqual([today, '2026-11-27']);
    expect(pickedDays(model, new Set(['999999999']))).toEqual([]);
  });
});

describe('"My Slate" in the menu', () => {
  const open = (s: string) => pageFromSearch(s, today, model);
  it('a view next to "All matches": same place, its own address and title', () => {
    const p = open('?view=slate&mine=1');
    expect([whereOf(p), allHowOf(p)]).toEqual(['all', 'mine']);
    expect(pageSearch(p)).toBe('?view=slate&mine=1&date=2026-11-21');
    expect(pagePart(p, model)).toBe('My Slate · Nov 21');
    expect(crumbs(p, model, today).map((c) => c.label)).toEqual(['All matches', 'My Slate']);
    expect(crumbs(open('?view=slate'), model, today).map((c) => c.label)).toEqual(['All matches', 'All matches']);
  });
  it('switching between the two keeps the day; a competition Slate is never "mine"', () => {
    const all = { ...open('?view=slate'), day: '2026-11-27' };
    const mine = allHowPage(all, 'mine', today);
    expect(mine).toMatchObject({ view: 'slate', smine: true, day: '2026-11-27' });
    expect(allHowPage(mine, 'all', today)).toMatchObject({ view: 'slate', smine: undefined, day: '2026-11-27' });
    expect(open('?view=slate&comp=eng.1&mine=1')).toMatchObject({ scomp: 'eng.1' });
    expect(open('?view=slate&comp=eng.1&mine=1').smine).toBeUndefined();
  });
  it('the page alone cannot step "My Slate" (the widget does, it holds the picks)', () => {
    const p = open('?view=slate&mine=1');
    expect(stepPage(p, 1, model)).toBe(p);
  });
});
