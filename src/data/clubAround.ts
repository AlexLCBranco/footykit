// FK-158 (calendarkit CK-170): a club's matches around one of its matches: up to three before it, the match, up to three
// after (fewer at the season's ends), in every competition, put in their windows (midweek Tue–Thu, weekend Fri–Mon), with
// the windows without a match between two of them: tiredness is counted in windows here, never in days. Pure; followed
// clubs only (the others' schedules are not complete).

import { isOff, type Model } from './model.ts';
import type { Match } from './snapshot.ts';
import { nextWindowStart, windowEnd, windowOf, type WindowKind } from './windows.ts';

export interface AroundWindow {
  start: string;
  end: string;
  kind: WindowKind;
  /** its matches, by kick-off (a window can have two) */
  matches: Match[];
  /** the match the pop-up is about is in it */
  now: boolean;
  /** the windows without a match right before it, since the window before it on show */
  free: { start: string; end: string; kind: WindowKind }[];
}

/** Matches on each side. */
export const AROUND_EACH = 3;

export function clubAround(model: Model, teamId: string, matchId: string, each = AROUND_EACH): AroundWindow[] {
  // a match that is off is not played, so it is left out, unless it is the one asked about
  const all = (model.byTeam.get(teamId) ?? []).filter((m) => m.id === matchId || !isOff(m));
  const at = all.findIndex((m) => m.id === matchId);
  if (at < 0) return [];
  const out: AroundWindow[] = [];
  for (const m of all.slice(Math.max(0, at - each), at + each + 1)) {
    const { start, kind } = windowOf(model.dayOf(m));
    let w = out.at(-1);
    if (w?.start !== start) {
      const free: AroundWindow['free'] = [];
      if (w) for (let s = nextWindowStart(w.start); s < start; s = nextWindowStart(s)) free.push({ start: s, end: windowEnd(s), kind: windowOf(s).kind });
      out.push((w = { start, end: windowEnd(start), kind, matches: [], now: false, free }));
    }
    w!.matches.push(m);
    if (m.id === matchId) w!.now = true;
  }
  return out;
}
