// FK-28: a team's current place in its domestic league table (the snapshot's table, as ESPN ranks it), shown after
// its name on the Slate cards and list rows, in every competition. A team in no domestic league table (a European or
// South American club from a league footykit doesn't follow) has none.

import { LEAGUE_LIST } from '../../config/season.ts';
import type { Model } from './model.ts';
import { compContext } from './compContext.ts';
import { localPick } from './localPick.ts';
import type { Match } from './snapshot.ts';
import { ordinal } from './tags.ts';

/** No team has played: the table's order says nothing. */
export const notStarted = (rows: readonly { p: number }[]) => rows.every((r) => r.p === 0);

/** FK-151: for a game square in a row of table `rows`: the opponent's place in that same table (none before its first game). */
export function opponentPlaces(rows: readonly { team: string; rank: number; p: number }[]): (team: string, m: Pick<Match, 'h' | 'a'>) => number | undefined {
  const places = new Map(notStarted(rows) ? [] : rows.map((r) => [r.team, r.rank]));
  return (team, m) => places.get(m.h === team ? m.a : m.h);
}

/** w / d / l: the club's league record (FK-85) */
export interface LeaguePlace { rank: number; league: string; teams: number; w: number; d: number; l: number }

const cache = new WeakMap<Model, Map<string, LeaguePlace>>();

export function leaguePosition(model: Model, teamId: string): LeaguePlace | undefined {
  let places = cache.get(model);
  if (!places) {
    places = new Map();
    for (const league of LEAGUE_LIST) {
      for (const t of model.snap.tables[league] ?? []) {
        // FK-143: before a season's first game ESPN ranks the teams by name; nobody has a place yet
        if (notStarted(t.rows)) continue;
        for (const r of t.rows) if (r.rank && !places.has(r.team)) places.set(r.team, { rank: r.rank, league, teams: t.rows.length, w: r.w, d: r.d, l: r.l });
      }
    }
    cache.set(model, places);
  }
  return places.get(teamId);
}

// ---------- FK-94: the place a Slate card shows beside a team's name ----------
// "This competition" (the first visit's choice): the team's place in the table this match counts in — its league, the
// Champions League league phase, a cup group. A knockout match has no table, so it shows the home league place.
// "Home league": always the home league place, as before (FK-28).

export type PlaceMode = 'comp' | 'home';
export const PLACE_MODES: readonly (readonly [PlaceMode, string, string])[] = [
  ['comp', 'this competition', "The small number beside a team is its place in the table of this match's competition. A Champions League match shows the Champions League place. A knockout match has no table, so it shows the home league place."],
  ['home', 'home league', "The small number beside a team is always its place in its home league, whatever the match's competition."],
];
export const PLACE_MODE_KEY = 'fk:place:v1';
const mode = localPick<PlaceMode>(PLACE_MODE_KEY, PLACE_MODES.map(([k]) => k), 'comp');
export const setPlaceMode = mode.set;
export const usePlaceMode = mode.use;

/** A place in one table: `comp` is the competition's slug, `group` the table's name when the competition has several. */
export interface PlaceIn { rank: number; teams: number; comp: string; group?: string }
export interface MatchPlace {
  /** the number on the card */
  shown: PlaceIn;
  /** where it is from: the team's home league, or another competition's table (then the card puts that competition's icon in front) */
  from: 'home' | 'comp';
  home?: PlaceIn;
  /** the place in the match's own table, when that is not the home league's */
  comp?: PlaceIn;
  /** the match is a knockout tie: it has no table */
  knockout: boolean;
}

export function matchPlace(model: Model, m: Match, teamId: string, how: PlaceMode): MatchPlace | undefined {
  const lp = leaguePosition(model, teamId);
  const home: PlaceIn | undefined = lp && { rank: lp.rank, teams: lp.teams, comp: lp.league };
  const ctx = compContext(model.snap, m);
  let comp: PlaceIn | undefined;
  if (ctx?.kind === 'table' && m.c !== home?.comp && !notStarted(ctx.table.rows)) {
    const row = ctx.table.rows.find((r) => r.team === teamId);
    if (row?.rank) comp = { rank: row.rank, teams: ctx.table.rows.length, comp: m.c, ...(ctx.grouped ? { group: ctx.table.name } : {}) };
  }
  const shown = how === 'comp' ? comp ?? home : home;
  return shown && { shown, from: shown === home ? 'home' : 'comp', home, comp, knockout: ctx?.kind === 'tie' };
}

// "in LaLiga", "in Serie A", "in the Premier League", "in Group A of the Libertadores"
const NO_THE = /^(LaLiga|La Liga|Serie A|Ligue 1)\b/;
const inComp = (p: PlaceIn, name: (slug: string) => string) => `${ordinal(p.rank)} in ${p.group ? `${p.group} of ` : ''}${NO_THE.test(name(p.comp)) ? '' : 'the '}${name(p.comp)}`;

/** The hover, always both places in plain words ("Barcelona: 1st in LaLiga · 3rd in the Champions League"), then
 * which of the two the card shows and why. */
export function placeTip(team: string, p: MatchPlace, name: (slug: string) => string): string {
  const both = [p.home, p.comp].filter((x): x is PlaceIn => !!x);
  const lines = [`${team}: ${both.map((x) => inComp(x, name)).join(' · ')}`];
  if (p.home && p.comp) lines.push(`The number here is its place ${inComp(p.shown, name).replace(/^\S+ /, '')}.`);
  else if (p.knockout && p.home) lines.push('This is a knockout match. A knockout match has no table, so the number is its home league place.');
  return lines.join('\n');
}
