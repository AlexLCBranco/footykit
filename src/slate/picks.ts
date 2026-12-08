// FK-97: the matches picked for "My Slate". A pick belongs to the MATCH (its ESPN match id), like a note, so the star
// is lit on every Slate that shows that match. Kept in localStorage under PICKS_KEY as a list of match ids; it is the
// person's content (like the notes), so it is stored, and the gauntlet's backup takes it with the notes (it saves every
// localStorage key). Other open tabs follow through the `storage` event. A card's star listens to its own match only,
// so picking re-draws that star and nothing else; "My Slate" itself listens to every change (`*`).

import { useCallback, useSyncExternalStore } from 'react';

export const PICKS_KEY = 'fk:picks:v1';

export interface PicksStore {
  has(id: string): boolean;
  /** Picks the match, or unpicks it; saved at once. */
  toggle(id: string): void;
  /** Every picked match. The same Set until a pick changes. */
  all(): ReadonlySet<string>;
  /** Listens to one match (a card's star), or to every change with `*`; returns the undo. */
  subscribe(id: string, fn: () => void): () => void;
  /** Follows other tabs; returns the undo. */
  listen(): () => void;
}

/** A stored list, checked: match ids only (digits); anything else is dropped. */
export function parsePicks(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && /^\d{5,12}$/.test(x)))] : [];
}

export function createPicksStore(storage: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage, win: Window | undefined = typeof window === 'undefined' ? undefined : window): PicksStore {
  const read = (): Set<string> => {
    try {
      const raw = storage?.getItem(PICKS_KEY);
      return new Set(raw ? parsePicks(JSON.parse(raw)) : []);
    } catch {
      return new Set();
    }
  };
  let picks = read();
  const listeners = new Map<string, Set<() => void>>();
  const notify = (id: string) => {
    listeners.get(id)?.forEach((f) => f());
    listeners.get('*')?.forEach((f) => f());
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key !== PICKS_KEY && e.key !== null) return;
    const before = picks;
    picks = read();
    for (const id of new Set([...before, ...picks])) if (before.has(id) !== picks.has(id)) notify(id);
  };
  let users = 0;
  return {
    has: (id) => picks.has(id),
    toggle(id) {
      // onto what is stored now: a pick made in another tab a moment ago survives
      const next = read();
      if (picks.has(id)) next.delete(id);
      else next.add(id);
      const changed = [...new Set([...picks, ...next])].filter((x) => picks.has(x) !== next.has(x));
      picks = next;
      try {
        if (next.size) storage?.setItem(PICKS_KEY, JSON.stringify([...next]));
        else storage?.removeItem(PICKS_KEY);
      } catch {
        /* full or blocked: the picks live for this page only */
      }
      for (const x of changed) notify(x);
    },
    all: () => picks,
    subscribe(id, fn) {
      let s = listeners.get(id);
      if (!s) listeners.set(id, (s = new Set()));
      s.add(fn);
      return () => s!.delete(fn);
    },
    listen() {
      if (users++ === 0) win?.addEventListener('storage', onStorage);
      let undone = false;
      return () => {
        if (undone) return;
        undone = true;
        if (--users === 0) win?.removeEventListener('storage', onStorage);
      };
    },
  };
}

let pageStore: PicksStore | undefined;
/** The page's picks store (one per page, following other tabs for the page's life). */
export function localPicksStore(): PicksStore {
  if (!pageStore) {
    pageStore = createPicksStore();
    pageStore.listen();
  }
  return pageStore;
}

/** Is this match picked? Re-draws only when this match's pick changes. */
export function usePicked(store: PicksStore, id: string): boolean {
  return useSyncExternalStore(useCallback((fn: () => void) => store.subscribe(id, fn), [store, id]), () => store.has(id));
}

const NONE: ReadonlySet<string> = new Set();
const noop = () => () => undefined;
/** Every pick, for a view that lists them ("My Slate"); with `on` false it never re-draws (and reads no pick). */
export function usePicks(store: PicksStore | undefined, on: boolean): ReadonlySet<string> {
  const live = !!store && on;
  return useSyncExternalStore(useCallback((fn: () => void) => (live ? store.subscribe('*', fn) : noop()), [store, live]), () => (live ? store.all() : NONE));
}
