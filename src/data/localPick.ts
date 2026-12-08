// A small choice kept in this browser (FK-93's result look, FK-94's place switch): saved only once picked (no default
// is ever written), and every part of the page that reads it re-draws at once when it changes.

import { useSyncExternalStore } from 'react';

export function localPick<T extends string>(key: string, values: readonly T[], fallback: T) {
  const listeners = new Set<() => void>();
  let current: T | undefined;
  const saved = (): T => {
    try {
      const v = localStorage.getItem(key);
      return values.includes(v as T) ? (v as T) : fallback;
    } catch {
      return fallback;
    }
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => { listeners.delete(l); };
  };
  return {
    saved,
    set(v: T) {
      current = v;
      try { localStorage.setItem(key, v); } catch { /* private mode: the pick lasts for this page only */ }
      for (const l of listeners) l();
    },
    use: (): T => useSyncExternalStore(subscribe, () => (current ??= saved()), () => fallback),
  };
}
