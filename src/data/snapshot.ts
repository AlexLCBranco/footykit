// The snapshot the app reads: footykit's own compact shape, built by scripts/snapshot/build.ts from ESPN's feeds.
// The app never reads raw ESPN JSON (src/data/espn.ts is for the job and the day function only), so a field ESPN sends
// but this file doesn't list cannot be read by accident; tests/snapshot.test.ts checks that.

import type { CompKind } from '../../config/competitions.ts';
import type { LeagueSlug } from '../../config/season.ts';
import type { LeagueInjuries } from './injuries.ts';

/** pre = not started, in = live, post = finished; ppd / can / abd / susp = postponed, cancelled, abandoned, suspended. */
export type MatchStatus = 'pre' | 'in' | 'post' | 'ppd' | 'can' | 'abd' | 'susp';

export interface Match {
  id: string;
  /** kickoff, ISO UTC */
  t: string;
  /** kickoff time not decided yet (the date holds) */
  tbd?: 1;
  /** competition slug */
  c: string;
  /** round / stage name for cups and continental competitions ("Round of 16", "League Phase") */
  r?: string;
  leg?: number;
  st: MatchStatus;
  h: string;
  a: string;
  hs?: number;
  as?: number;
  /** aggregate scores (second legs) */
  ha?: number;
  aa?: number;
  /** shootout scores */
  hp?: number;
  ap?: number;
  /** venue name, city, country */
  v?: string;
  city?: string;
  ctry?: string;
  /** live clock ("67'", "HT"), day layer only */
  clk?: string;
  /** the goals in order (shootouts left out), kept only when they add up to the score: ESPN's scoreboards give
   * per-goal events for some competitions and not others (docs/HISTORY.md, 2026-11-15 audit) */
  g?: Goal[];
}

/** One goal: the minute as ESPN shows it ("45+2", "105"), the side credited ('h' / 'a'), and 1 for an own goal (the
 * side credited is the one that benefits, not the scorer's club). */
export type Goal = [min: string, side: 'h' | 'a', og?: 1];

export interface Team {
  id: string;
  abbr: string;
  name: string;
  short: string;
}

export interface Club extends Team {
  league: LeagueSlug;
  region: 'europe' | 'southAmerica';
}

export interface Comp {
  slug: string;
  code: string;
  name: string;
  kind: CompKind;
}

export interface TableRow {
  team: string;
  rank: number;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
  /** ESPN's zone note ("Champions League", "Relegation") and its colour */
  zone?: string;
  zc?: string;
}

export interface Table {
  name: string;
  rows: TableRow[];
}

export interface Snapshot {
  v: 1;
  generatedAt: string;
  season: string;
  /** followed clubs, in config order */
  clubs: Club[];
  /** every team that appears in a match (followed clubs included) */
  teams: Record<string, Team>;
  comps: Record<string, Comp>;
  /** sorted by kickoff */
  matches: Match[];
  /** competition slug → its tables (one for a league, one per group) */
  tables: Record<string, Table[]>;
  /** FK-102: played games of teams that are not followed, read from each team's own schedule, that `matches` lacks;
   * only the ones a shown match's streak or last 5 reaches back to. Never shown as matches of a day. */
  more?: Match[];
  /** FK-102: teams whose own schedule could not be read: shown as "no results from the source" */
  noForm?: string[];
  /** FK-121: a league's top scorers (g) and assist makers (a) this season, top 10 each, as ESPN lists them; a league
   * missing here (or one list empty) had none in the feed: nothing is shown for it */
  leaders?: Record<string, Leaders>;
  /** FK-162: league slug → who is injured, only for the leagues a free source covers (config/injurySources.ts) */
  injuries?: Record<string, LeagueInjuries>;
}

/** FK-121: one leader: player name, club id, goals (or assists) */
/** p = the player's name, t = his club, v = the number; i = his ESPN id (FK-138: his Player page; absent in older snapshots) */
export interface Leader { p: string; t: string; v: number; i?: string }
export interface Leaders { g: Leader[]; a: Leader[] }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Every match link's Google search (the one place that builds it: History and the World Cup use it too). The text is
 * "Home vs Away Mon D YYYY -ai": FK-91, the owner's test (2026-12-05): without the last word Google opened on its AI
 * overview; with " -ai" the match itself (score, teams, date) is on top, and the date stays (clubs can meet twice).
 * No `udm=14`: it would remove the match box as well. */
export function googleMatchUrl(home: string, away: string, day: string): string {
  const [y, mo, d] = day.split('-');
  const q = `${home} vs ${away} ${MONTHS[Number(mo) - 1]} ${Number(d)} ${y} -ai`;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

/** Where a click on a match goes (Alex): a Google search for "Home vs Away Mon D YYYY -ai", full team names, e.g.
 * "Arsenal vs Borussia Dortmund Nov 24 2026 -ai". ESPN stays the data source only. `at` gives the teams' names and
 * the match's local day (the Model). */
export function matchUrl(m: Match, at: { team: (id: string) => Team; dayOf: (m: Match) => string }): string {
  return googleMatchUrl(at.team(m.h).name, at.team(m.a).name, at.dayOf(m));
}
