// FK-154: which pages have a key, and the notes file: calendarkit's shape, read back whole.
import { describe, expect, it } from 'vitest';
import { keyOf } from '../src/components/PageKey';
import { defaultPage, type Page } from '../src/components/page';
import { exportFile, parseExport, type NotesMap } from '../src/slate/notes';

const base = defaultPage('2026-11-21');
it('a page with marks has a key, one with nothing to explain has none', () => {
  for (const p of [{ view: 'slate' }, { view: 'day' }, { view: 'cal', team: '359' }, { view: 'list', team: '359' }, { view: 'table' }, { view: 'grid' }] as Partial<Page>[]) expect(keyOf({ ...base, ...p }).length, p.view).toBeGreaterThan(0);
  for (const view of ['clubs', 'player', 'trailing', 'wc'] as const) expect(keyOf({ ...base, view }), view).toEqual([]);
  expect(keyOf({ ...base, view: 'cal' })).toContain('calendar');
  expect(keyOf({ ...base, view: 'slate' })).toContain('comps');
});

describe('the notes file', () => {
  const notes: NotesMap = { '740001': { pre: 'before', live: '', post: 'after', shown: 'post', marks: ['will-live'], fmt: { pre: [['before', { b: 1 }]] } } };
  it('has the format, the time and the notes, as calendarkit\'s', () => {
    const f = JSON.parse(exportFile(notes, new Date('2026-12-30T10:00:00Z'))) as Record<string, unknown>;
    expect(Object.keys(f)).toEqual(['format', 'exported', 'notes']);
    expect(f.format).toBe('fk:notes:v1');
    expect(f.exported).toBe('2026-12-30T10:00:00.000Z');
  });
  it('comes back as it went; calendarkit\'s own file is refused', () => {
    expect(parseExport(exportFile(notes))).toMatchObject({ '740001': { pre: 'before', post: 'after', shown: 'post', marks: ['will-live'], fmt: { pre: [['before', { b: 1 }]] } } });
    expect(() => parseExport(JSON.stringify({ format: 'ck:notes:v1', notes: {} }))).toThrow();
  });
});
