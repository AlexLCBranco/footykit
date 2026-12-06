// FK-28: a team's current place in its domestic league table (the snapshot's table, as ESPN ranks it), shown after
// its name on the Slate cards and list rows, in every competition. A team in no domestic league table (a European or
// South American club from a league footykit doesn't follow) has none.

import { LEAGUE_SEASON_YEAR, type LeagueSlug } from '../../config/season.ts';

const LEAGUES = Object.keys(LEAGUE_SEASON_YEAR) as LeagueSlug[];
import type { Model } from './model.ts';

/** w / d / l: the club's league record (FK-85) */
export interface LeaguePlace { rank: number; league: string; teams: number; w: number; d: number; l: number }

const cache = new WeakMap<Model, Map<string, LeaguePlace>>();

export function leaguePosition(model: Model, teamId: string): LeaguePlace | undefined {
  let places = cache.get(model);
  if (!places) {
    places = new Map();
    for (const league of LEAGUES) {
      for (const t of model.snap.tables[league] ?? []) {
        for (const r of t.rows) if (r.rank && !places.has(r.team)) places.set(r.team, { rank: r.rank, league, teams: t.rows.length, w: r.w, d: r.d, l: r.l });
      }
    }
    cache.set(model, places);
  }
  return places.get(teamId);
}
