// Form, record and streak for a club at a match, by calendarkit's rule: a finished match shows the line *including*
// that match, a match to come shows the line *going in*. Form and streak count every competition; the record is the
// league record (W-D-L), the one a soccer table is built from.

import { compInfo } from '../../config/competitions.ts';
import { isPlayed, resultFor, type Model } from './model.ts';
import type { Match } from './snapshot.ts';

export type Result = 'W' | 'D' | 'L';

export interface FormLine {
  /** up to 5 results, oldest first */
  last5: Result[];
  /** league record W-D-L */
  record: [number, number, number];
  /** "W3", "D1", "L2"; undefined before the first played match */
  streak?: string;
  /** matches without a defeat / without a win, when 3 or more */
  unbeaten?: number;
  winless?: number;
}

const cache = new WeakMap<Model, Map<string, FormLine>>();
const others = new WeakMap<Model, { games: Map<string, Match[]>; none: Set<string> }>();

/** FK-102: every match the app knows of a team, by kickoff: a followed club's own list, or for any other team its
 * matches in the snapshot and the extra results read from its own schedule (`snap.more`). */
export function teamGames(model: Model, teamId: string): Match[] {
  const own = model.byTeam.get(teamId);
  if (own) return own;
  return otherTeams(model).games.get(teamId) ?? [];
}

function otherTeams(model: Model) {
  let o = others.get(model);
  if (!o) {
    const games = new Map<string, Match[]>();
    for (const m of [...model.snap.matches, ...(model.snap.more ?? [])]) {
      for (const t of [m.h, m.a]) {
        if (model.followed.has(t)) continue;
        let l = games.get(t);
        if (!l) games.set(t, (l = []));
        l.push(m);
      }
    }
    for (const l of games.values()) l.sort((a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id));
    others.set(model, (o = { games, none: new Set(model.snap.noForm ?? []) }));
  }
  return o;
}

/** FK-102: the source gives no result for this team (its schedule could not be read, or it has no played game): its
 * line is five empty grey squares and no streak, never a guess. */
export const noResults = (model: Model, teamId: string) =>
  !model.followed.has(teamId) && (otherTeams(model).none.has(teamId) || !teamGames(model, teamId).some(isPlayed));

/** FK-102: the hover of a line with no result: ESPN's open cup slots ("TBD Home", the same test as cups.ts'
 * isPlaceholder) are no team yet; any other team simply has no result from the source. */
export const noResultsText = (model: Model, teamId: string) => {
  const t = model.team(teamId);
  return /^TBD\b/i.test(t.name) ? 'Team not known yet' : `${t.name}: no results from the source`;
};

/** The played matches that count at `m` for `teamId`: up to and including `m` if it is played, else before it. */
export function playedUpTo(model: Model, teamId: string, m: Match): Match[] {
  // a team whose schedule could not be read: what the snapshot has of it may be only part of its games
  if (!model.followed.has(teamId) && otherTeams(model).none.has(teamId)) return [];
  const all = teamGames(model, teamId);
  const i = all.findIndex((x) => x.id === m.id);
  const upTo = i < 0 ? all.filter((x) => x.t <= m.t) : all.slice(0, isPlayed(m) ? i + 1 : i);
  return upTo.filter(isPlayed);
}

export function formAt(model: Model, teamId: string, m: Match): FormLine {
  let c = cache.get(model);
  if (!c) cache.set(model, (c = new Map()));
  const key = `${teamId}|${m.id}|${isPlayed(m) ? 1 : 0}`;
  const hit = c.get(key);
  if (hit) return hit;
  const played = playedUpTo(model, teamId, m);
  const results = played.map((x) => resultFor(x, teamId)!);
  const league = model.clubById.get(teamId)?.league;
  const record: [number, number, number] = [0, 0, 0];
  for (const x of played) {
    if (x.c !== league || compInfo(x.c).kind !== 'league') continue;
    const r = resultFor(x, teamId)!;
    record[r === 'W' ? 0 : r === 'D' ? 1 : 2]++;
  }
  const line: FormLine = { last5: results.slice(-5), record };
  const last = results[results.length - 1];
  if (last) {
    let n = 0;
    for (let i = results.length - 1; i >= 0 && results[i] === last; i--) n++;
    line.streak = `${last}${n}`;
    let u = 0, w = 0;
    for (let i = results.length - 1; i >= 0 && results[i] !== 'L'; i--) u++;
    for (let i = results.length - 1; i >= 0 && results[i] !== 'W'; i--) w++;
    if (u >= 3) line.unbeaten = u;
    if (w >= 3) line.winless = w;
  }
  c.set(key, line);
  return line;
}

/** FK-133: the Team Calendar's opponent line, the same piece as the club's own line: the opponent's result in this
 * match (none before it is played) and its last 5 as they stood at this match (same rule as the club's: a played match
 * counts itself). Fewer known games give fewer results, never a guess. */
export function opponentLine(model: Model, m: Match, team: string): { opp: string; r?: Result; line: FormLine } {
  const opp = m.h === team ? m.a : m.h;
  return { opp, r: resultFor(m, opp), line: formAt(model, opp, m) };
}

export const recordText = (r: [number, number, number]) => r.join('-');

