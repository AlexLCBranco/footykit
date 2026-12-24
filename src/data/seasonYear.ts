// FK-143: which season of a calendar-year competition (Brazil's and CONMEBOL's) is the current one. The year is written
// nowhere: the snapshot job picks it from ESPN's games, each competition on its own, and the app reads it back from the
// matches in the snapshot (which hold that one season only). So every January turns by itself.

import { EUROPE_SEASON_YEAR } from '../../config/season.ts';
import type { Match, Snapshot } from './snapshot.ts';

/** Competitions played in one calendar year; the rest of the snapshot's run July to June. */
export const isCalendarComp = (comp: string) => comp.startsWith('bra.') || comp.startsWith('conmebol.');

/** One game as the choice needs it: its season, its kick-off (ISO), and whether it is off (postponed, cancelled). */
export interface SeasonGame { year: number; t: string; off?: boolean }

const DAY = 24 * 3600e3;

/**
 * The season to show: the newest one ESPN has games for, once every game of the seasons before it is over (a day after
 * its kick-off; a postponed copy left behind doesn't hold it back). Until then, the season still being played.
 * None when ESPN has no games.
 */
export function pickSeason(games: readonly SeasonGame[], now: number): number | undefined {
  const years = [...new Set(games.map((g) => g.year))].sort((a, b) => a - b);
  const open = years.find((y) => games.some((g) => g.year === y && !g.off && Date.parse(g.t) > now - DAY));
  return open ?? years.at(-1);
}

const cache = new WeakMap<readonly Match[], Map<string, number>>();

/** Each calendar-year competition's season in the snapshot: the year of its first match. */
function yearsIn(matches: readonly Match[]): Map<string, number> {
  let out = cache.get(matches);
  if (!out) {
    out = new Map();
    for (const m of matches) {
      if (!isCalendarComp(m.c)) continue;
      const y = Number(m.t.slice(0, 4)), had = out.get(m.c);
      if (had === undefined || y < had) out.set(m.c, y);
    }
    cache.set(matches, out);
  }
  return out;
}

/** ESPN year of the season the snapshot holds for `comp` (a calendar-year competition with no match in it: the
 * Brasileirão's year). */
export function seasonYearOf(snap: Pick<Snapshot, 'matches' | 'generatedAt'>, comp: string): number {
  if (!isCalendarComp(comp)) return EUROPE_SEASON_YEAR;
  const years = yearsIn(snap.matches);
  return years.get(comp) ?? years.get('bra.1') ?? Number(snap.generatedAt.slice(0, 4));
}
