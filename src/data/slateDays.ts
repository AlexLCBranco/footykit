// FK-95: which matches a Slate shows, and the days its arrows stop on. "All matches" is every followed club's match
// of the day (the model's byDay); a league's or a cup's Slate is every match of that competition (all its teams, like
// its Calendar). The arrows of a competition's Slate jump from one day with matches to the next, never to an empty day.
// Pure.

import { compDays } from './leagueView.ts';
import type { Model } from './model.ts';
import type { Match } from './snapshot.ts';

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

/** The matches on a Slate: `comp`'s on `day`, or (no `comp`) every followed club's. Before the live layer. */
export function slateMatchesOn(model: Model, day: string, comp?: string): Match[] {
  return (comp ? compDayIndex(model, comp).get(day) : model.byDay.get(day)) ?? [];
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
