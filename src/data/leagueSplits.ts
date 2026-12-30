// FK-81: a league table's column sets beyond Main (calendarkit's v1.38.0 sets and v1.68.0 "Extended"): each team's
// record at home and away, and against the top half and the bottom half of the table as it stands. Every record is
// counted from the same matches as the table it sits in (the table after round N counts rounds 1..N only), so the two
// halves of a pair always add up to the Main record. The games behind any record (CK-18) come from `splitGames`.

import { LEAGUES } from '../../config/leagues.ts';
import type { LeagueSlug } from '../../config/season.ts';
import { leagueMatches, rankTable, type LeagueRow } from './leagueTable.ts';
import { leagueMatchdays, moves, type Move } from './matchdays.ts';
import { isPlayed } from './model.ts';
import type { Match, Snapshot } from './snapshot.ts';

/** Which games a record counts: all, home, away, against the top half, against the bottom half. */
export type SplitKey = 'all' | 'home' | 'away' | 'top' | 'bottom';
/** Which of them a cell lists: every game (P, GF, GA, Pts), or only the wins, draws or losses. */
export type ResKey = 'p' | 'w' | 'd' | 'l';

export interface Rec { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }

/** The column sets, in switch order. */
export type LeagueSet = 'main' | 'homeAway' | 'halves';
export const LEAGUE_SETS: { key: LeagueSet; label: string; tip: string }[] = [
  { key: 'main', label: 'Main', tip: 'The usual table: every league game' },
  { key: 'homeAway', label: 'Home / Away', tip: 'Each team\'s record in its home games and in its away games' },
  { key: 'halves', label: 'vs top / bottom half', tip: 'Each team\'s record against the teams in the top half of this table and against the teams in the bottom half' },
];

/** FK-150: the record a table can be ranked by, and the column set that shows it. */
export type RankBy = Exclude<SplitKey, 'all'>;
export const setOfRank = (by: RankBy): Exclude<LeagueSet, 'main'> => (by === 'home' || by === 'away' ? 'homeAway' : 'halves');

/** The played league matches a table counts: every one for the table now, rounds 1..n for the table after round n. */
export function countedMatches(snap: Pick<Snapshot, 'matches' | 'tables'>, league: LeagueSlug, n: number, latest: number): Match[] {
  if (n >= latest) return leagueMatches(snap, league).matches.filter(isPlayed);
  const { matches, days } = leagueMatchdays(snap, league);
  return matches.filter((m) => isPlayed(m) && (days.roundOf.get(m.id) ?? Infinity) <= n);
}

/** The top half of a table in its order: the first half of the rows, the middle team with the top on an odd count. */
export const topHalf = (order: readonly string[]): Set<string> => new Set(order.slice(0, Math.ceil(order.length / 2)));

/** The team's result in a played match. */
export function resultOf(team: string, m: Match): 'w' | 'd' | 'l' {
  const gf = m.h === team ? m.hs! : m.as!, ga = m.h === team ? m.as! : m.hs!;
  return gf > ga ? 'w' : gf < ga ? 'l' : 'd';
}

/** The games behind one record, oldest first. `top`: the top half's teams (from `topHalf`). */
export function splitGames(team: string, played: readonly Match[], key: SplitKey, top: Set<string>, res: ResKey = 'p'): Match[] {
  return played
    .filter((m) => {
      if (m.h !== team && m.a !== team) return false;
      const opp = m.h === team ? m.a : m.h;
      switch (key) {
        case 'all': return true;
        case 'home': return m.h === team;
        case 'away': return m.a === team;
        case 'top': return top.has(opp);
        case 'bottom': return !top.has(opp);
      }
    })
    .filter((m) => res === 'p' || resultOf(team, m) === res)
    .sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
}

/** A team's record over some of its games. */
export function recordOf(team: string, games: readonly Match[]): Rec {
  const r: Rec = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
  for (const m of games) {
    r.p++;
    r.gf += m.h === team ? m.hs! : m.as!;
    r.ga += m.h === team ? m.as! : m.hs!;
    const x = resultOf(team, m);
    r[x]++;
    r.pts += x === 'w' ? 3 : x === 'd' ? 1 : 0;
  }
  return r;
}

/** Each team's record in the two groups of a set (home + away, or top + bottom half). */
export function setRecords(order: readonly string[], played: readonly Match[], set: Exclude<LeagueSet, 'main'>): Map<string, [Rec, Rec]> {
  const top = topHalf(order);
  const [a, b]: [SplitKey, SplitKey] = set === 'homeAway' ? ['home', 'away'] : ['top', 'bottom'];
  return new Map(order.map((t) => [t, [recordOf(t, splitGames(t, played, a, top)), recordOf(t, splitGames(t, played, b, top))]]));
}

/**
 * FK-150: the table after round `n` (`rows`, in its own order) ranked by one record: points, then the league's own
 * tie-breakers, all counted over that record's games only. The two halves stay the ones of `rows`, as in the columns.
 * `moves`: how many places higher (+) or lower (−) each team is than in `rows`; `was` = its place there.
 * Head-to-head is skipped between a team of the half counted and one outside it: their match counts for one of them only.
 */
export function rankedBy(snap: Pick<Snapshot, 'matches' | 'tables' | 'teams'>, league: LeagueSlug, rows: readonly { team: string; rank: number }[], n: number, latest: number, by: RankBy): { rows: LeagueRow[]; moves: Map<string, Move> } {
  const order = rows.map((r) => r.team);
  const top = topHalf(order);
  let all = leagueMatches(snap, league).matches;
  if (n < latest) { const { matches, days } = leagueMatchdays(snap, league); all = matches.filter((m) => (days.roundOf.get(m.id) ?? Infinity) <= n); }
  const half = by === 'top' || by === 'bottom';
  const inHalf = (t: string) => top.has(t) === (by === 'top');
  const ranked = rankTable(order, all, LEAGUES[league], (t) => snap.teams[t]?.name ?? t, {
    game: (t, m) => (by === 'home' ? m.h === t : by === 'away' ? m.a === t : inHalf(m.h === t ? m.a : m.h)),
    h2h: (group) => !half || group.every(inHalf),
  });
  return { rows: ranked.rows, moves: moves(rows, ranked.rows) };
}
