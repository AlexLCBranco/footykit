// FK-95: which matches a Slate shows, and the days its arrows stop on. "All matches" is every followed club's match
// of the day (the model's byDay); a league's or a cup's Slate is every match of that competition (all its teams, like
// its Calendar). The arrows of a competition's Slate jump from one day with matches to the next, never to an empty day.
// Pure.

import { compDays } from './leagueView.ts';
import type { Model } from './model.ts';
import type { Match } from './snapshot.ts';
import { inFocus, type Focus } from './focus.ts';

// one index per snapshot and competition: stepping a day or drawing a Slate never walks every match again
const cache = new WeakMap<Model, Map<string, Map<string, Match[]>>>();

/** A competition's matches per local day, by kickoff. */
export function compDayIndex(model: Model, comp: string): Map<string, Match[]> {
  let per = cache.get(model);
  if (!per) cache.set(model, (per = new Map()));
  let idx = per.get(comp);
  if (!idx) per.set(comp, (idx = compDays(model.snap.matches, comp, model.dayOf)));
  return idx;
}

// FK-97: every match of the snapshot per local day (a pick can be on a match of a club that is not followed)
const everyDay = new WeakMap<Model, Map<string, Match[]>>();
function everyDayIndex(model: Model): Map<string, Match[]> {
  let idx = everyDay.get(model);
  if (!idx) {
    idx = new Map();
    for (const m of model.snap.matches) {
      const d = model.dayOf(m);
      let l = idx.get(d);
      if (!l) idx.set(d, (l = []));
      l.push(m);
    }
    for (const l of idx.values()) l.sort((a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id));
    everyDay.set(model, idx);
  }
  return idx;
}

/** The matches on a Slate on `day`: `picked` ("My Slate": only those matches, any competition), else `comp`'s, else
 * every followed club's ("All matches"). Before the live layer. */
export function slateMatchesOn(model: Model, day: string, comp?: string, picked?: ReadonlySet<string>): Match[] {
  if (picked) return picked.size ? (everyDayIndex(model).get(day) ?? []).filter((m) => picked.has(m.id)) : [];
  return (comp ? compDayIndex(model, comp).get(day) : model.byDay.get(day)) ?? [];
}

/** FK-97: the days with a picked match, in order (a pick on a match the snapshot no longer has counts for nothing).
 * FK-146: with a focus, only the days with a picked match of that side. */
export function pickedDays(model: Model, picked: ReadonlySet<string>, focus?: Focus): string[] {
  if (!picked.size) return [];
  const days = new Set<string>();
  for (const m of model.snap.matches) if (picked.has(m.id) && inFocus(m.c, focus)) days.add(model.dayOf(m));
  return [...days].sort();
}

/** The days a competition has matches, in order. */
export function compMatchDays(model: Model, comp: string): string[] {
  return [...compDayIndex(model, comp).keys()].sort();
}

/** The nearest day in `days` (sorted) before (`dir` -1) or after (`dir` 1) `from`; undefined when there is none. */
export function stepDay(days: readonly string[], from: string, dir: 1 | -1): string | undefined {
  if (dir > 0) return days.find((d) => d > from);
  for (let i = days.length - 1; i >= 0; i--) if (days[i]! < from) return days[i];
  return undefined;
}
