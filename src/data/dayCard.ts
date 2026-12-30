// FK-157 (calendarkit CK-184's "Tonight"): one day's Slate in a few facts, for the card in the last row's free place. Every
// fact comes from the rule the cards already use for their own marks (matchTags: the derby flag, the "5th" tag). Pure.

import { isOff, type Model } from './model.ts';
import type { Match } from './snapshot.ts';
import { matchTags, STREAK_TAG_MIN } from './tags.ts';

export interface DayFacts {
  matches: number;
  /** The first and the last kick-off with a known time; undefined when no match has one. */
  first?: string;
  last?: string;
  /** Matches per competition, the most first. */
  comps: { comp: string; n: number }[];
  derbies: Match[];
  /** Clubs with a match in STREAK_TAG_MIN or more midweeks and weekends in a row, the longest first. */
  busy: { team: string; n: number }[];
}

export function dayFacts(model: Model, list: readonly Match[]): DayFacts {
  const comps = new Map<string, number>();
  const busy = new Map<string, number>();
  for (const m of list) {
    comps.set(m.c, (comps.get(m.c) ?? 0) + 1);
    if (isOff(m)) continue;
    const t = matchTags(model, m);
    for (const s of [t.h, t.a]) if ((s.streak ?? 0) >= STREAK_TAG_MIN) busy.set(s.team, s.streak!);
  }
  const times = list.filter((m) => !m.tbd && !isOff(m)).map((m) => m.t).sort();
  return {
    matches: list.length,
    first: times[0],
    last: times.at(-1),
    comps: [...comps].map(([comp, n]) => ({ comp, n })).sort((a, b) => b.n - a.n || model.comp(a.comp).name.localeCompare(model.comp(b.comp).name)),
    derbies: list.filter((m) => !isOff(m) && matchTags(model, m).derby),
    busy: [...busy].map(([team, n]) => ({ team, n })).sort((a, b) => b.n - a.n || model.team(a.team).short.localeCompare(model.team(b.team).short)),
  };
}
