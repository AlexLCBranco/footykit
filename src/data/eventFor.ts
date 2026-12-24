// FK-126: which special-event tags a team's own calendar and list show. The owner (2026-12-13): "if im seeing
// liverpools calendar then the palmeiras game isnt an interesting event so it shouldnt appear there". A big day
// (src/data/bigDays.ts) shows on a team's pages only when the team plays in that event's competition; a FIFA window
// only when the team's league stops for it (read from the schedule) or the team is a national team. League-wide pages
// and the Slate keep every event: they don't call this.

import { FIFA_WINDOWS, type FifaWindow } from '../../config/fifa-windows.ts';
import type { BigDay } from './bigDays.ts';
import type { Model } from './model.ts';

/** What decides a team's events: the competitions it plays in this season, its league, and whether it is a national
 * team. */
export interface TeamEvents {
  national: boolean;
  comps: Set<string>;
  league?: string;
  /** the FIFA windows its league stops for (a national team: every one) */
  fifa: (w: FifaWindow) => boolean;
}

/** A big day matters to the team when it is about a competition the team plays in. */
export const eventMatters = (t: TeamEvents, d: Pick<BigDay, 'comps'>): boolean => d.comps.some((c) => t.comps.has(c));

/** A league "stops" for a FIFA window when fewer than one round's worth of its matches (teams / 2) fall on the
 * window's days: Europe's leagues stop, the Brasileirão usually plays on (config/fifa-windows.ts). */
export function leagueStops(model: Model, league: string, w: FifaWindow): boolean {
  const teams = model.snap.tables[league]?.[0]?.rows.length ?? 20;
  let n = 0;
  for (const m of model.snap.matches) if (m.c === league && m.st !== 'can') { const d = model.dayOf(m); if (d >= w.from && d <= w.to) n++; }
  return n < Math.max(1, Math.floor(teams / 2));
}

const cache = new WeakMap<Model, Map<string, TeamEvents>>();

/** A followed club's events (every team with a calendar here is a club; `national` is for the World Cup's teams). */
export function teamEvents(model: Model, team: string, national = false): TeamEvents {
  let byTeam = cache.get(model);
  if (!byTeam) cache.set(model, (byTeam = new Map()));
  const key = `${team}|${national ? 1 : 0}`;
  const had = byTeam.get(key);
  if (had) return had;
  const league = model.clubById.get(team)?.league;
  const comps = new Set<string>(league ? [league] : []);
  for (const m of model.byTeam.get(team) ?? model.snap.matches.filter((x) => x.h === team || x.a === team)) comps.add(m.c);
  const stops = new Map<string, boolean>();
  const t: TeamEvents = {
    national, comps, league,
    fifa: (w) => {
      if (national) return !w.leagues;
      if (!league || (w.leagues && !w.leagues.includes(league))) return false;
      if (!stops.has(w.from)) stops.set(w.from, leagueStops(model, league, w));
      return stops.get(w.from)!;
    },
  };
  byTeam.set(key, t);
  return t;
}

/** The FIFA window on a day, if it matters to the team. */
export function teamFifaOn(t: TeamEvents, day: string, windows: FifaWindow[] = FIFA_WINDOWS): FifaWindow | undefined {
  const w = windows.find((x) => day >= x.from && day <= x.to);
  return w && t.fifa(w) ? w : undefined;
}
