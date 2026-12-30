// FK-155: the Notes page's list and its filters; its address; which pages explain the N.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { keyOf } from '../src/components/PageKey';
import { allMatchesPage, defaultPage, matchDayPage, notesPage, pageFromSearch, pageSearch, type Page } from '../src/components/page';
import { buildModel } from '../src/data/model';
import { filterNotes, groupByMonth, markHits, noteComps, noteEntries, noteMonths, noteTeams, shownSlots } from '../src/data/notesList';
import type { Snapshot } from '../src/data/snapshot';
import { filledSlots, type GameNote, type NotesMap } from '../src/slate/notes';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-21';
const note = (n: Partial<GameNote>): GameNote => ({ pre: '', live: '', post: '', ...n }) as GameNote;

const sorted = [...snap.matches].sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
const old = sorted.find((m) => m.c === 'eng.1')!;
const mid = sorted.find((m) => m.c === 'bra.1' && model.dayOf(m) > model.dayOf(old))!;
const late = sorted.findLast((m) => m.c === 'eng.1' && model.dayOf(m).slice(0, 7) > model.dayOf(mid).slice(0, 7))!;
const notes: NotesMap = {
  [old.id]: note({ pre: 'Watch the LEFT back', post: 'He was poor' }),
  [late.id]: note({ live: 'Pressing high' }),
  [mid.id]: note({ pre: 'left side is weak' }),
  [sorted.at(-1)!.id === late.id ? 'x' : sorted.at(-1)!.id]: note({ pre: '  \n ' }), // only blanks: no note
  '999999999': note({ post: 'a match the data no longer has' }),
};
const { entries, gone } = noteEntries(notes, model);
const ids = (l: readonly { match: { id: string } }[]) => l.map((e) => e.match.id);

describe('the list', () => {
  it('has every match with words, newest first, and counts the notes with no match', () => {
    expect(ids(entries)).toEqual([late.id, mid.id, old.id]);
    expect(gone).toBe(1);
    expect(noteEntries({}, model)).toEqual({ entries: [], gone: 0 });
  });
  it('a note of only blanks is none', () => {
    expect(filledSlots(note({ pre: ' \n', post: 'x' }))).toEqual(['post']);
  });
  it('is grouped by month', () => {
    const groups = groupByMonth(entries);
    expect(groups.flatMap((g) => ids(g.entries))).toEqual(ids(entries));
    expect(new Set(groups.map((g) => g.month)).size).toBe(groups.length);
    expect(groups[0]!.month).toBe(model.dayOf(late).slice(0, 7));
  });
});

describe('the filters', () => {
  it('offer only what has a note', () => {
    expect(noteComps(entries).sort()).toEqual(['bra.1', 'eng.1']);
    expect(noteTeams(entries).sort()).toEqual([...new Set([old, mid, late].flatMap((m) => [m.h, m.a]))].sort());
    expect(noteMonths(entries)[0]).toBe(model.dayOf(late).slice(0, 7));
  });
  it('one at a time and together', () => {
    expect(ids(filterNotes(entries, {}))).toEqual(ids(entries));
    expect(ids(filterNotes(entries, { comp: 'eng.1' }))).toEqual([late.id, old.id]);
    expect(ids(filterNotes(entries, { team: mid.a }))).toEqual([mid.id]);
    expect(ids(filterNotes(entries, { month: model.dayOf(late).slice(0, 7) }))).toContain(late.id);
    expect(ids(filterNotes(entries, { slot: 'pre' }))).toEqual([mid.id, old.id]);
    expect(ids(filterNotes(entries, { slot: 'post' }))).toEqual([old.id]);
    expect(ids(filterNotes(entries, { slot: 'pre', comp: 'eng.1', query: ' left ' }))).toEqual([old.id]);
    // the search looks only in the space picked
    expect(ids(filterNotes(entries, { slot: 'post', query: 'left' }))).toEqual([]);
  });
  it('the match being written on stays', () => {
    expect(ids(filterNotes(entries, { query: 'zzz' }, mid.id))).toEqual([mid.id]);
  });
  it('a match shows the space picked, else every one with words', () => {
    expect(shownSlots(notes[old.id]!)).toEqual(['pre', 'post']);
    expect(shownSlots(notes[old.id]!, 'post')).toEqual(['post']);
  });
  it('the words found are marked, also across two styles', () => {
    const cut = markHits([{ text: 'the le', data: 1 }, { text: 'ft and LEFT', data: 2 }], 'left');
    expect(cut.filter((p) => p.hit).map((p) => [p.text, p.data])).toEqual([['le', 1], ['ft', 2], ['LEFT', 2]]);
    expect(cut.map((p) => p.text).join('')).toBe('the left and LEFT');
    expect(markHits([{ text: 'abc', data: 0 }])).toEqual([{ text: 'abc', data: 0, hit: false }]);
  });
});

describe('the page', () => {
  const base = defaultPage(today);
  it('has its own address', () => {
    const p = notesPage({ ...base, team: '359', smine: true } as Page);
    expect(p).toMatchObject({ view: 'notes', team: undefined, smine: undefined });
    expect(pageSearch(p)).toContain('view=notes');
    expect(pageFromSearch('?view=notes', today, model).view).toBe('notes');
  });
  it('opens a match on its own day', () => {
    const p = matchDayPage(notesPage(base), mid, model);
    expect(p).toMatchObject({ view: 'slate', day: model.dayOf(mid) });
    expect(allMatchesPage(notesPage(base), today).view).toBe('slate');
  });
  it('the key explains the N where it can stand, not here', () => {
    for (const p of [{ view: 'slate' }, { view: 'day' }, { view: 'cal', team: '359' }, { view: 'list', team: '359' }, { view: 'table' }, { view: 'grid' }] as Partial<Page>[]) expect(keyOf({ ...base, ...p }), p.view).toContain('note');
    expect(keyOf(notesPage(base))).toEqual([]);
  });
});
