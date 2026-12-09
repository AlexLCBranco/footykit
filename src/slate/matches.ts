// FK-77 (gauntlet GT-21, the combined Slate): the list of a day's matches for a host that mixes football with another
// sport's games in time order. Each match has its id and its start as an exact instant.
//
// Which day a match belongs to here is the owner's rule for the combined Slate (2026-11-21), the same in calendarkit
// (CK-34): the day it starts on in São Paulo time, and a start before 05:00 São Paulo time counts for the day before
// (a late NBA game belongs to the night it is part of; football never starts that late). footykit's own Slate keeps
// its rule (the day the match starts on in the viewer's time zone, from midnight): for football the two give the same
// days whenever the viewer is on São Paulo time, because no match starts between midnight and 05:00 there.

import { addDays, dayKey, type Model } from '../data/model';
import type { Match } from '../data/snapshot';

/** The zone the combined Slate's days are counted in, and the hour its day starts. */
export const SLATE_DAY_ZONE = 'America/Sao_Paulo';
export const SLATE_DAY_START_HOUR = 5;

/** The combined Slate's day (YYYY-MM-DD) of an instant: São Paulo's calendar day, with 00:00–04:59 counted for the day before. */
export function slateDayOf(instant: string | number): string {
  const t = typeof instant === 'string' ? Date.parse(instant) : instant;
  return dayKey(t - SLATE_DAY_START_HOUR * 3_600_000, SLATE_DAY_ZONE);
}

export interface SlateMatch {
  /** the match's id (ESPN's): what `SlateMatchCard` takes, and the key of its note */
  id: string;
  /** the kick-off as an exact instant, ISO 8601 in UTC ("2026-11-21T12:30:00.000Z") */
  start: string;
  /** the same instant in milliseconds, for sorting with another sport's games */
  startMs: number;
  /** true when the kick-off time is not decided yet (the date holds, the instant is only its placeholder) */
  timeUnknown: boolean;
}

/**
 * The followed clubs' matches of one combined-Slate day, in start order (ties keep the Slate's order). A match without
 * a kick-off time yet has no instant to place it by, so it stays on the day footykit's Slate shows it.
 */
export function slateMatches(data: Model, day: string): SlateMatch[] {
  const seen = new Set<string>();
  const out: (SlateMatch & { order: number })[] = [];
  // the viewer's zone can put a match a calendar day either side of São Paulo's; the 05:00 rule one more day back
  for (let d = -2; d <= 2; d++) {
    for (const m of data.byDay.get(addDays(day, d)) ?? []) {
      if (seen.has(m.id) || matchSlateDay(data, m) !== day) continue;
      seen.add(m.id);
      out.push({ ...asSlateMatch(m), order: out.length });
    }
  }
  return out.sort((a, b) => a.startMs - b.startMs || a.order - b.order).map(({ id, start, startMs, timeUnknown }) => ({ id, start, startMs, timeUnknown }));
}

const asSlateMatch = (m: Match): SlateMatch => {
  const startMs = Date.parse(m.t);
  return { id: m.id, start: new Date(startMs).toISOString(), startMs, timeUnknown: !!m.tbd };
};

// every match of the snapshot, by id and per combined-Slate day: a picked match can be one of a club that is not
// followed (picked on a league's or a cup's Slate), which byDay does not have. One index per snapshot.
const every = new WeakMap<Model, { byId: Map<string, Match>; bySlateDay: Map<string, Match[]> }>();
function everyMatch(data: Model) {
  let idx = every.get(data);
  if (!idx) {
    idx = { byId: new Map(), bySlateDay: new Map() };
    for (const m of data.snap.matches) {
      idx.byId.set(m.id, m);
      const d = matchSlateDay(data, m);
      let l = idx.bySlateDay.get(d);
      if (!l) idx.bySlateDay.set(d, (l = []));
      l.push(m);
    }
    every.set(data, idx);
  }
  return idx;
}

/**
 * "My Slate" (FK-97) for a host: the picked matches (`picked`: match ids, a picks store's `all()`) of one
 * combined-Slate day, in start order (ties by id, as on footykit's My Slate). Any match of the snapshot, also one of a
 * club that is not followed. Same shape and same day rule as `slateMatches`. A pick on a match the snapshot no longer
 * has counts for nothing.
 */
export function slatePickedMatches(data: Model, day: string, picked: ReadonlySet<string>): SlateMatch[] {
  if (!picked.size) return [];
  return (everyMatch(data).bySlateDay.get(day) ?? []).filter((m) => picked.has(m.id)).map(asSlateMatch).sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id));
}

/** The combined-Slate days with a picked match, in order (the days "My Slate"'s arrows stop on). */
export function slatePickedDays(data: Model, picked: ReadonlySet<string>): string[] {
  if (!picked.size) return [];
  const { byId } = everyMatch(data);
  const days = new Set<string>();
  for (const id of picked) { const m = byId.get(id); if (m) days.add(matchSlateDay(data, m)); }
  return [...days].sort();
}

/** The combined Slate's day of a match (its own day in footykit while its time is not decided). */
export const matchSlateDay = (data: Model, m: Match): string => (m.tbd ? data.dayOf(m) : slateDayOf(m.t));

/** A match by id, among every match of the snapshot (a picked match can be one of a club that is not followed). */
export function findMatch(data: Model, id: string): Match | undefined {
  return everyMatch(data).byId.get(id);
}
