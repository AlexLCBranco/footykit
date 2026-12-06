// FK-79: what is mathematically settled in a league (calendarkit v1.48–1.50's IN / OUT tags, stakes chips and the
// "Tonight" strip, for the six leagues). A claim is made only when it holds whatever happens in every match left:
//  - "finishes in the top k for sure": in the worst case (the team loses every match left) fewer than k other teams
//    can end with as many points or more. A team that could end level counts against the claim, because the
//    tiebreakers might favour it: the tag waits until even a tie can't change it.
//  - "can't finish in the top k": in the best case (the team wins every match left) at least k other teams end with
//    more points, whatever happens in their own matches.
// Unlike the UCL chips' sure bounds (uclStakes.ts), matches between the other teams are linked: a search tries the
// results of those matches (wins and draws) for the teams that matter. It stops after SEARCH_LIMIT steps; a search
// cut short makes no claim (never wrong, at worst a tag shows a round late — only possible early in a season, when
// nothing is close to settled anyway). Points only: no goal difference or other tiebreaker is ever assumed.

import { LEAGUES, type ZoneKind } from '../../config/leagues.ts';
import type { LeagueSlug } from '../../config/season.ts';
import { isPlayed } from './model.ts';
import type { Match } from './snapshot.ts';

/** A league's state: each member's points and the matches still to play between members. */
export interface LeagueState { members: string[]; pts: Map<string, number>; left: [string, string][] }

/** The state from the league's matches, counting only results before `before` (an instant; all of them if unset). */
export function leagueState(members: string[], matches: Match[], before?: number): LeagueState {
  const pts = new Map(members.map((t) => [t, 0]));
  const left: [string, string][] = [];
  const inLeague = new Set(members);
  for (const m of matches) {
    if (!inLeague.has(m.h) || !inLeague.has(m.a) || m.st === 'can') continue;
    if (isPlayed(m) && (before === undefined || Date.parse(m.t) < before)) {
      if (m.hs! > m.as!) pts.set(m.h, pts.get(m.h)! + 3);
      else if (m.hs! < m.as!) pts.set(m.a, pts.get(m.a)! + 3);
      else { pts.set(m.h, pts.get(m.h)! + 1); pts.set(m.a, pts.get(m.a)! + 1); }
    } else left.push([m.h, m.a]);
  }
  return { members, pts, left };
}

/** The state after one more result: `res` from the home side ('H' home win, 'D' draw, 'A' away win). */
export function withResult(s: LeagueState, h: string, a: string, res: 'H' | 'D' | 'A'): LeagueState {
  const i = s.left.findIndex(([x, y]) => x === h && y === a);
  const left = i < 0 ? s.left : [...s.left.slice(0, i), ...s.left.slice(i + 1)];
  const pts = new Map(s.pts);
  if (res === 'H') pts.set(h, pts.get(h)! + 3);
  else if (res === 'A') pts.set(a, pts.get(a)! + 3);
  else { pts.set(h, pts.get(h)! + 1); pts.set(a, pts.get(a)! + 1); }
  return { ...s, pts, left };
}

export const SEARCH_LIMIT = 200_000;

const gamesOf = (left: [string, string][], t: string) => left.reduce((n, [h, a]) => n + (h === t || a === t ? 1 : 0), 0);

/**
 * Can `need` of `teams` all end with at least `target` points, playing `games` among themselves (each a win for
 * either side or a draw)? `undefined` when the search was cut short.
 */
function canReach(pts: Map<string, number>, teams: string[], games: [string, string][], target: number, need: number): boolean | undefined {
  const p = new Map(teams.map((t) => [t, pts.get(t)!]));
  const leftOf = new Map(teams.map((t) => [t, gamesOf(games, t)]));
  let steps = 0;
  const reached = () => teams.reduce((n, t) => n + (p.get(t)! >= target ? 1 : 0), 0);
  const possible = () => teams.reduce((n, t) => n + (p.get(t)! + 3 * leftOf.get(t)! >= target ? 1 : 0), 0);
  const go = (i: number): boolean | undefined => {
    if (++steps > SEARCH_LIMIT) return undefined;
    if (reached() >= need) return true;
    if (i >= games.length || possible() < need) return false;
    const [h, a] = games[i]!;
    leftOf.set(h, leftOf.get(h)! - 1); leftOf.set(a, leftOf.get(a)! - 1);
    // the side closer to the target (but not there yet) wins first
    const gap = (t: string) => { const g = target - p.get(t)!; return g <= 0 ? 99 : g; };
    const order: [number, number][] = gap(h) <= gap(a) ? [[3, 0], [1, 1], [0, 3]] : [[0, 3], [1, 1], [3, 0]];
    let cut = false;
    for (const [x, y] of order) {
      p.set(h, p.get(h)! + x); p.set(a, p.get(a)! + y);
      const r = go(i + 1);
      p.set(h, p.get(h)! - x); p.set(a, p.get(a)! - y);
      if (r) { leftOf.set(h, leftOf.get(h)! + 1); leftOf.set(a, leftOf.get(a)! + 1); return true; }
      if (r === undefined) cut = true;
    }
    leftOf.set(h, leftOf.get(h)! + 1); leftOf.set(a, leftOf.get(a)! + 1);
    return cut ? undefined : false;
  };
  return go(0);
}

/**
 * Can all but fewer than `limit` of `teams` stay at or under `cap` points, playing `games` among themselves? (i.e.
 * is there an outcome where fewer than `limit` of them end above `cap`.) `undefined` when cut short.
 */
function canHold(pts: Map<string, number>, teams: string[], games: [string, string][], cap: number, limit: number): boolean | undefined {
  const p = new Map(teams.map((t) => [t, pts.get(t)!]));
  let steps = 0;
  const over = () => teams.reduce((n, t) => n + (p.get(t)! > cap ? 1 : 0), 0);
  const go = (i: number): boolean | undefined => {
    if (++steps > SEARCH_LIMIT) return undefined;
    if (over() >= limit) return false;
    if (i >= games.length) return true;
    const [h, a] = games[i]!;
    const room = (t: string) => cap - p.get(t)!;
    // the side with more room takes the win first, then a draw
    const order: [number, number][] = room(h) >= room(a) ? [[3, 0], [1, 1], [0, 3]] : [[0, 3], [1, 1], [3, 0]];
    let cut = false;
    for (const [x, y] of order) {
      p.set(h, p.get(h)! + x); p.set(a, p.get(a)! + y);
      const r = go(i + 1);
      p.set(h, p.get(h)! - x); p.set(a, p.get(a)! - y);
      if (r) return true;
      if (r === undefined) cut = true;
    }
    return cut ? undefined : false;
  };
  return go(0);
}

/** `team` finishes in the top `k` whatever happens (a tie on points counted against it). */
export function surelyTop(s: LeagueState, team: string, k: number): boolean {
  const target = s.pts.get(team)!; // it loses every match left
  const pts = new Map(s.pts);
  const rest: [string, string][] = [];
  for (const g of s.left) {
    if (g[0] === team) pts.set(g[1], pts.get(g[1])! + 3);
    else if (g[1] === team) pts.set(g[0], pts.get(g[0])! + 3);
    else rest.push(g);
  }
  const others = s.members.filter((t) => t !== team);
  const already = others.filter((t) => pts.get(t)! >= target).length;
  if (already >= k) return false;
  const cand = others.filter((t) => pts.get(t)! < target && pts.get(t)! + 3 * gamesOf(rest, t) >= target);
  const need = k - already;
  if (cand.length < need) return true;
  // a candidate wins its matches against the rest; only matches between candidates are searched
  const set = new Set(cand);
  const mutual: [string, string][] = [];
  for (const g of rest) {
    const [ih, ia] = [set.has(g[0]), set.has(g[1])];
    if (ih && ia) mutual.push(g);
    else if (ih) pts.set(g[0], pts.get(g[0])! + 3);
    else if (ia) pts.set(g[1], pts.get(g[1])! + 3);
  }
  const r = canReach(pts, cand, mutual, target, need);
  return r === false;
}

/** `team` can't finish in the top `k` any more: at least `k` other teams end with more points whatever happens. */
export function surelyBelow(s: LeagueState, team: string, k: number): boolean {
  const cap = s.pts.get(team)! + 3 * gamesOf(s.left, team); // it wins every match left
  const rest = s.left.filter(([h, a]) => h !== team && a !== team);
  const others = s.members.filter((t) => t !== team);
  const pts = s.pts;
  const above = others.filter((t) => pts.get(t)! > cap).length;
  if (above >= k) return true;
  const rel = others.filter((t) => pts.get(t)! <= cap && pts.get(t)! + 3 * gamesOf(rest, t) > cap);
  if (above + rel.length < k) return false;
  // a team that matters loses its matches against the rest (they can't pass the cap, or are above it already)
  const set = new Set(rel);
  const mutual = rest.filter(([h, a]) => set.has(h) && set.has(a));
  const r = canHold(pts, rel, mutual, cap, k - above);
  return r === false;
}

// ---------- the claims a league can have ----------

export type ClaimKind = 'champion' | 'top' | 'safe' | 'notop' | 'playoff' | 'relegated';
export interface Claim {
  kind: ClaimKind;
  /** the place line: top k, or the lowest safe place */
  k: number;
  /** good news for the team (secured) or bad (lost) */
  good: boolean;
  /** the tag's words */
  tag: string;
  /** the few letters that fit beside a name on a Slate card (the hover has the sentence) */
  short: string;
  /** one plain sentence for the hover */
  tip: string;
}

const TOP_KINDS: ZoneKind[] = ['ucl', 'uclq', 'uel', 'uecl', 'lib', 'libq', 'sula'];
const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** The place lines a league's claims use: the title, the top zones whose place is certain (no "maybe"), the safety
 * line, the play-off line. */
export function leagueLines(league: LeagueSlug): { tops: { k: number; label: string }[]; safe?: number; playoffLine?: number; relLine?: number } {
  const zones = LEAGUES[league].zones;
  const tops = zones.filter((z) => TOP_KINDS.includes(z.kind) && !z.maybe).map((z) => ({ k: z.to, label: z.label }));
  const rel = zones.find((z) => z.kind === 'rel');
  const po = zones.find((z) => z.kind === 'relpo');
  const firstBad = Math.min(rel?.from ?? Infinity, po?.from ?? Infinity);
  return { tops, safe: Number.isFinite(firstBad) ? firstBad - 1 : undefined, playoffLine: po ? po.from - 1 : undefined, relLine: rel ? rel.from - 1 : undefined };
}

/** Every claim that holds for `team` now, best news first, then bad news. */
export function claimsFor(s: LeagueState, league: LeagueSlug, team: string, name: (t: string) => string): Claim[] {
  const { tops, safe, playoffLine, relLine } = leagueLines(league);
  const n = name(team);
  const out: Claim[] = [];
  if (surelyTop(s, team, 1)) return [{ kind: 'champion', k: 1, good: true, tag: 'Champions', short: 'Champs', tip: `${n} are the champions: nobody can catch them any more.` }];
  const top = tops.find((t) => surelyTop(s, team, t.k));
  if (top) out.push({ kind: 'top', k: top.k, good: true, tag: `Top ${top.k} ✓`, short: `Top ${top.k}`, tip: `${n} will finish in the top ${top.k} for sure. Top ${top.k} = ${top === tops[0] ? top.label : `${top.label} or better`}.` });
  else if (safe !== undefined && surelyTop(s, team, safe)) out.push({ kind: 'safe', k: safe, good: true, tag: 'Safe ✓', short: 'Safe', tip: `${n} are safe: they will finish ${ord(safe)} or higher, so they can't go down${playoffLine !== undefined ? ' or play the relegation play-off' : ''}.` });
  if (relLine !== undefined && surelyBelow(s, team, relLine)) return [...out, { kind: 'relegated', k: relLine, good: false, tag: 'Relegated', short: 'Down', tip: `${n} are relegated: even winning every match left, they will finish below ${ord(relLine)}.` }];
  if (playoffLine !== undefined && surelyBelow(s, team, playoffLine)) return [...out, { kind: 'playoff', k: playoffLine, good: false, tag: `${ord(playoffLine + 1)} or lower`, short: `${ord(playoffLine + 1)}↓`, tip: `${n} will finish ${ord(playoffLine + 1)} or lower: at best they play the relegation play-off.` }];
  // the best top line the team can no longer reach
  const lost = [...tops].reverse().find((t) => surelyBelow(s, team, t.k));
  if (lost && !(top && top.k >= lost.k)) out.push({ kind: 'notop', k: lost.k, good: false, tag: `No top ${lost.k}`, short: `No ${lost.k}`, tip: `${n} can't finish in the top ${lost.k} any more, even winning every match left. Top ${lost.k} = ${lost.label}.` });
  return out;
}

/** What one match's result settles for its two teams: per result, the claims that would newly hold (calendarkit's
 * chips are per team too: a result elsewhere in the league is that match's business). */
export interface MatchStakes { h: string; a: string; byResult: { res: 'H' | 'D' | 'A'; claims: { team: string; claim: Claim }[] }[] }

export function matchStakes(s: LeagueState, league: LeagueSlug, h: string, a: string, name: (t: string) => string, now?: Map<string, Claim[]>): MatchStakes | undefined {
  const before = now ?? new Map([h, a].map((t) => [t, claimsFor(s, league, t, name)]));
  const key = (c: Claim) => `${c.kind}:${c.k}`;
  const byResult: MatchStakes['byResult'] = [];
  for (const res of ['H', 'D', 'A'] as const) {
    const after = withResult(s, h, a, res);
    const claims: { team: string; claim: Claim }[] = [];
    for (const t of [h, a]) {
      const had = new Set((before.get(t) ?? []).map(key));
      for (const c of claimsFor(after, league, t, name)) if (!had.has(key(c)) && !(c.kind === 'safe' && (before.get(t) ?? []).some((x) => x.kind === 'top'))) claims.push({ team: t, claim: c });
    }
    if (claims.length) byResult.push({ res, claims });
  }
  return byResult.length ? { h, a, byResult } : undefined;
}
