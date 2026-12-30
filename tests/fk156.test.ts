// @vitest-environment jsdom
// FK-156 (calendarkit CK-182): a day's own note: in the store under its date, on disk under a key of its own (an older
// reader of the matches' key must never meet a date in it), in the export file and the merge, and on the Notes page
// before its day's matches.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import { countText, entryId, filterNotes, noteComps, noteEntries, noteTeams } from '../src/data/notesList';
import type { Snapshot } from '../src/data/snapshot';
import { createNotesStore, DAY_NOTES_KEY, EMPTY_NOTE, exportFile, mergeNotes, NOTES_KEY, parseExport, parseNotes, type NotesMap } from '../src/slate/notes';

const DAY = '2026-11-21';
const words = (pre: string) => ({ ...EMPTY_NOTE, pre });
const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const [first, second] = snap.matches.filter((m) => model.dayOf(m) === DAY && m.c === 'eng.1').sort((a, b) => Date.parse(a.t) - Date.parse(b.t) || a.id.localeCompare(b.id));
const GAME = first!.id;
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('the store', () => {
  it('saves a day and a match each under its own key; the matches\' key keeps its format', () => {
    const s = createNotesStore();
    s.set(DAY, { pre: 'twenty matches' }, true);
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    s.set(GAME, { pre: 'a match' }, true);
    expect(JSON.parse(localStorage.getItem(DAY_NOTES_KEY)!)).toEqual({ [DAY]: { text: 'twenty matches' } });
    expect(Object.keys(parseNotes(JSON.parse(localStorage.getItem(NOTES_KEY)!)))).toEqual([GAME]);
    expect(createNotesStore().get(DAY).pre).toBe('twenty matches');
    expect(createNotesStore().get('2026-11-22')).toBe(EMPTY_NOTE);
    s.set(DAY, { pre: '' }, true);
    expect(localStorage.getItem(DAY_NOTES_KEY)).toBeNull();
    expect(createNotesStore().get(GAME).pre).toBe('a match');
  });
  it('another tab\'s save of one key changes only that kind of note', () => {
    const s = createNotesStore();
    const off = s.listen();
    s.set(DAY, { pre: 'ours' }, true);
    s.set(GAME, { pre: 'ours' }, true);
    const tab = (key: string | null, newValue: string | null) => window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    tab(DAY_NOTES_KEY, JSON.stringify({ [DAY]: { text: 'theirs' } }));
    expect([s.get(DAY).pre, s.get(GAME).pre]).toEqual(['theirs', 'ours']);
    tab(NOTES_KEY, null);
    expect([s.get(DAY).pre, s.get(GAME).pre]).toEqual(['theirs', '']);
    tab(DAY_NOTES_KEY, 'broken');
    expect(s.get(DAY).pre).toBe('theirs');
    tab(null, null);
    expect(s.get(DAY).pre).toBe('');
    off();
  });
});

describe('export, import, merge', () => {
  const ours: NotesMap = { [GAME]: { ...EMPTY_NOTE, post: 'g' }, [DAY]: { ...words('red words'), fmt: { pre: [['red', { c: 'red' }], ' words'] } } };
  it('the file has the days beside the matches and reads back the same; without a day note it is the old file', () => {
    const file = JSON.parse(exportFile(ours));
    expect(file.days).toEqual({ [DAY]: { text: 'red words', fmt: [['red', { c: 'red' }], ' words'] } });
    expect(Object.keys(file.notes)).toEqual([GAME]);
    expect(parseExport(exportFile(ours))).toEqual(ours);
    expect(JSON.parse(exportFile({ [GAME]: ours[GAME]! }))).not.toHaveProperty('days');
  });
  it('merge: the file\'s words win; an empty one keeps ours', () => {
    expect(mergeNotes({ [DAY]: words('ours') }, { [DAY]: words('theirs') })[DAY]!.pre).toBe('theirs');
    expect(mergeNotes({ [DAY]: words('ours') }, { [DAY]: words('') })[DAY]!.pre).toBe('ours');
  });
  it('a file with a broken day is refused whole', () => {
    expect(() => parseExport(JSON.stringify({ notes: {}, days: { friday: { text: 'x' } } }))).toThrow(/"friday" is not a day/);
    expect(() => parseExport(JSON.stringify({ notes: {}, days: { [DAY]: 'x' } }))).toThrow(/the note of 2026-11-21 is not/);
  });
});

describe('the Notes page\'s list', () => {
  const { entries, gone } = noteEntries({ [first!.id]: words('a'), [second!.id]: words('b'), [DAY]: words('big day'), '2026-11-20': words('  '), '2030-01-01': words('far away') }, model);
  const ids = (f: Parameters<typeof filterNotes>[1]) => filterNotes(entries, f).map(entryId);
  it('has the day before its matches, also a day without a match, never a blank one; none counts as an old match', () => {
    expect(entries.map(entryId).slice(0, 2)).toEqual(['2030-01-01', DAY]);
    expect(entries.map(entryId).slice(2).sort()).toEqual([first!.id, second!.id].sort());
    expect(gone).toBe(0);
  });
  it('the month and the search find it; a league, a club or PRE leaves it out', () => {
    expect(ids({ month: '2026-11' })).toContain(DAY);
    expect(ids({ query: 'BIG' })).toEqual([DAY]);
    for (const f of [{ comp: 'eng.1' }, { team: first!.h }, { slot: 'pre' as const }]) expect(ids(f)).not.toContain(DAY);
    expect(noteComps(entries)).toEqual(['eng.1']);
    expect(noteTeams(entries)).toHaveLength(4);
  });
  it('the count in words', () => {
    expect([countText(1, 0), countText(3, 1), countText(0, 2)]).toEqual(['1 match', '3 matches and 1 day', '2 days']);
  });
});
