// FK-98: "Switch all" on the Slate's notes bar: every listed match goes to one slot, only those, no text is lost,
// and it is saved at once (the store's `showAll`, which no screen used before).
import { describe, expect, it, vi } from 'vitest';
import { createNotesStore, NOTES_KEY, type NotesMap } from '../src/slate/notes';

function memory(start: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(start));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } } as Storage;
}
const saved = (disk: Storage) => JSON.parse(disk.getItem(NOTES_KEY) ?? '{}') as NotesMap;

const START: NotesMap = {
  '760001': { pre: 'rotation likely', live: 'pressing high', post: '', shown: 'pre' },
  '760002': { pre: '', live: '', post: 'deserved', shown: 'post' },
  '760003': { pre: 'another day', live: '', post: '', shown: 'pre' },
};

describe('Switch all', () => {
  it("changes only that day's listed matches, and keeps every text", () => {
    const disk = memory({ [NOTES_KEY]: JSON.stringify(START) });
    const s = createNotesStore(disk, undefined);
    s.showAll(['760001', '760002'], 'live');
    expect(s.get('760001')).toEqual({ pre: 'rotation likely', live: 'pressing high', post: '', shown: 'live' });
    expect(s.get('760002')).toEqual({ pre: '', live: '', post: 'deserved', shown: 'live' });
    // a match that is not on show (another day, another Slate) is untouched
    expect(s.get('760003')).toEqual(START['760003']);
    // saved at once, like a card's own switch (no wait for the typing delay)
    expect(saved(disk)).toEqual({ ...START, '760001': { ...START['760001'], shown: 'live' }, '760002': { ...START['760002'], shown: 'live' } });
  });
  it('a card with no note yet follows too, and switching back to PRE leaves nothing behind for it', () => {
    const disk = memory({ [NOTES_KEY]: JSON.stringify(START) });
    const s = createNotesStore(disk, undefined);
    s.showAll(['760001', '760009'], 'post');
    expect(s.get('760009')).toEqual({ pre: '', live: '', post: '', shown: 'post' });
    expect(saved(disk)['760009']).toEqual({ pre: '', live: '', post: '', shown: 'post' });
    s.showAll(['760001', '760009'], 'pre');
    expect(saved(disk)['760009']).toBeUndefined();
    expect(saved(disk)['760001']).toEqual(START['760001']);
  });
  it('text being typed and not saved yet is kept by a Switch all', () => {
    const disk = memory();
    const s = createNotesStore(disk, undefined);
    s.set('760001', { pre: 'half a sent' }); // typing: saved after a delay
    s.showAll(['760001'], 'live');
    expect(saved(disk)['760001']).toEqual({ pre: 'half a sent', live: '', post: '', shown: 'live' });
  });
  it('tells each listed card (its note box re-draws), not the others', () => {
    const s = createNotesStore(memory(), undefined);
    const a = vi.fn(), c = vi.fn();
    s.subscribe('760001', a); s.subscribe('760003', c);
    s.showAll(['760001', '760002'], 'live');
    expect([a.mock.calls.length, c.mock.calls.length]).toEqual([1, 0]);
  });
  it('no match listed (an empty day): nothing changes', () => {
    const disk = memory({ [NOTES_KEY]: JSON.stringify(START) });
    createNotesStore(disk, undefined).showAll([], 'live');
    expect(saved(disk)).toEqual(START);
  });
});
