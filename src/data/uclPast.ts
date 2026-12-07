// FK-90: the points 8th and 24th place ended a past Champions League league phase on, worked out from that season's
// History data (public/history/uefa.champions/<year>.json): never typed in. Only the points are needed, and the points
// of the 8th and the 24th row are the same whatever order teams level on points are put in, so no tie rules apply here.

import { loadHistIndex, loadHistSeason, type HistSeason } from './history.ts';
import { UCL } from './ucl.ts';

/** The first season with the 36-team league phase (2024-25); earlier ones had groups. */
export const FIRST_LEAGUE_PHASE_YEAR = 2024;
const TEAMS = 36, GAMES = 8;

export interface PastCut { year: number; label: string; eighth: number; twentyFourth: number }

/** Every team's league-phase points, most first; nothing unless the whole league phase is there: 36 teams, 8 games
 * each, every game finished with a score. A season that fails this shows nothing rather than a guess. */
export function leaguePhasePoints(s: Pick<HistSeason, 'matches'>): number[] | undefined {
  const lp = s.matches.filter((m) => /league (phase|stage)/i.test(m.r ?? ''));
  const pts = new Map<string, number>(), played = new Map<string, number>();
  for (const m of lp) {
    if (m.st !== 'post' || typeof m.hs !== 'number' || typeof m.as !== 'number') return undefined;
    for (const [team, gf, ga] of [[m.h, m.hs, m.as], [m.a, m.as, m.hs]] as const) {
      pts.set(team, (pts.get(team) ?? 0) + (gf > ga ? 3 : gf === ga ? 1 : 0));
      played.set(team, (played.get(team) ?? 0) + 1);
    }
  }
  if (pts.size !== TEAMS || lp.length !== (TEAMS * GAMES) / 2 || [...played.values()].some((n) => n !== GAMES)) return undefined;
  return [...pts.values()].sort((a, b) => b - a);
}

export function pastCut(s: Pick<HistSeason, 'matches' | 'year' | 'label'>): PastCut | undefined {
  const pts = leaguePhasePoints(s);
  return pts && { year: s.year, label: s.label, eighth: pts[7]!, twentyFourth: pts[23]! };
}

/** Every past edition whose league phase can be rebuilt, newest first. Missing data (no index, no season file) gives fewer lines or none, never an error. */
export async function loadPastCuts(): Promise<PastCut[]> {
  try {
    const years = ((await loadHistIndex())[UCL]?.seasons ?? []).map((s) => s.year).filter((y) => y >= FIRST_LEAGUE_PHASE_YEAR);
    const cuts = await Promise.all(years.map((y) => loadHistSeason(UCL, y).then(pastCut, () => undefined)));
    return cuts.filter((c): c is PastCut => !!c).sort((a, b) => b.year - a.year);
  } catch {
    return [];
  }
}
