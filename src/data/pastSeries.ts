// FK-78: the season series popup's earlier seasons (calendarkit's CK-17 / CK-31 / CK-35). Two clubs' meetings in a
// past season come from the history files (FK-64, public/history/: ESPN's past scoreboards), every competition that
// has them; a meeting that was part of a knockout tie carries the tie, so the popup can draw it apart and open it in
// History. Competitions without free past data (state championships, the Europa League, super cups...) can't be
// shown: the popup names them instead of leaving a silent gap.

import { LEAGUE_SEASON_YEAR, type LeagueSlug } from '../../config/season.ts';
import type { CupTie } from './cups.ts';
import type { Model } from './model.ts';
import type { Match } from './snapshot.ts';

// This module is in the main chunk (the popup's header); the loading and the history files' code are in
// pastSeriesLoad.ts, fetched with the first ◀ only.

/** How many seasons back ◀ goes. */
export const PAST_SEASONS_BACK = 2;

/** A past meeting: the match, its competition, and its knockout tie when it was part of one. */
export interface PastMeeting { m: Match; comp: string; tie?: CupTie }

/** The tie's key in History's address: the two team ids, sorted. */
export const tieKey = (a: string, b: string) => [a, b].sort().join('-');

/** A club's season "year" in ESPN's numbering (Brazil: the calendar year; Europe: the year the season starts). */
const thisYear = (model: Model, a: string, b: string): number => {
  const league = (model.clubById.get(a) ?? model.clubById.get(b))?.league as LeagueSlug | undefined;
  return LEAGUE_SEASON_YEAR[league ?? 'eng.1'] ?? LEAGUE_SEASON_YEAR['eng.1'];
};
/** Brazilian clubs' seasons are calendar years ("2025"); Europe's span two ("2025-26"). */
const calendarSeason = (model: Model, a: string, b: string) => (model.clubById.get(a) ?? model.clubById.get(b))?.league === 'bra.1';

/** The season `back` seasons before this one: its ESPN year and its label. */
export function pastSeason(model: Model, a: string, b: string, back: number): { year: number; label: string } {
  const year = thisYear(model, a, b) - back;
  return { year, label: calendarSeason(model, a, b) ? String(year) : `${year}-${String((year + 1) % 100).padStart(2, '0')}` };
}

/** The distinct ties among the meetings, in order. */
export function pastTies(meetings: PastMeeting[]): { comp: string; tie: CupTie }[] {
  const seen = new Set<CupTie>();
  const out: { comp: string; tie: CupTie }[] = [];
  for (const p of meetings) if (p.tie && !seen.has(p.tie)) { seen.add(p.tie); out.push({ comp: p.comp, tie: p.tie }); }
  return out;
}

/** "Copa do Brasil · Final · COR went through: 2-1 over the two games" (a single match: "won 2-1"; a shoot-out: "after
 * penalties, 4-3"). Plain words: the owner's 5-year-old rule. */
export function tieLine(t: CupTie, compName: string, abbr: (id: string) => string): string {
  const head = `${compName} · ${t.round}`;
  if (!t.winner) return `${head} · no winner in ESPN's data`;
  const w = t.winner === t.a, gw = w ? t.goalsA : t.goalsB, gl = w ? t.goalsB : t.goalsA;
  const pens = t.pensA !== undefined && t.pensB !== undefined ? `, then won on penalties ${w ? t.pensA : t.pensB}-${w ? t.pensB : t.pensA}` : '';
  const how = t.legs.length > 1 ? `${gw}-${gl} over the two games` : `${gw}-${gl}`;
  return `${head} · ${abbr(t.winner)} went through: ${how}${pens}`;
}
