// FK-79: the certain tags and "can settle" chips for the snapshot's six leagues (the engine is stakes.ts). Worked out
// once per league and moment, kept per snapshot. A card's tags and chip describe the match going in: results of the
// league's earlier days count, not the same day's (so every match of a day shows what it can settle).

import type { LeagueSlug } from '../../config/season.ts';
import { leagueMatches } from './leagueTable.ts';
import { isPlayed, type Model } from './model.ts';
import type { Match, Snapshot } from './snapshot.ts';
import { claimsFor, leagueState, matchStakes, type Claim, type LeagueState, type MatchStakes } from './stakes.ts';

export const STAKES_LEAGUES: LeagueSlug[] = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];
const isStakesLeague = (c: string): c is LeagueSlug => (STAKES_LEAGUES as string[]).includes(c);

interface At { state: LeagueState; claims: Map<string, Claim[]>; settles: Map<string, MatchStakes | null> }
const memo = new WeakMap<Snapshot, Map<string, At>>();

function at(model: Model, league: LeagueSlug, before: number): At {
  let byKey = memo.get(model.snap);
  if (!byKey) memo.set(model.snap, (byKey = new Map()));
  const key = `${league}|${before}`;
  let a = byKey.get(key);
  if (!a) {
    const { members, matches } = leagueMatches(model.snap, league);
    a = { state: leagueState(members, matches, before), claims: new Map(), settles: new Map() };
    byKey.set(key, a);
  }
  return a;
}

/** The moment a day's tags describe: the first kick-off of the league's matches on that local day. */
const starts = new WeakMap<Snapshot, Map<string, number>>();
function dayStart(model: Model, league: LeagueSlug, day: string, fallback: number): number {
  let byKey = starts.get(model.snap);
  if (!byKey) starts.set(model.snap, (byKey = new Map()));
  const key = `${league}|${day}`;
  const known = byKey.get(key);
  if (known !== undefined) return Math.min(known, fallback);
  let t = fallback;
  for (const m of model.byDay.get(day) ?? []) if (m.c === league) t = Math.min(t, Date.parse(m.t));
  // matches of non-followed clubs are not in byDay: look at the league's own list too
  for (const m of model.snap.matches) if (m.c === league && model.dayOf(m) === day) t = Math.min(t, Date.parse(m.t));
  byKey.set(key, t);
  return t;
}

/** The league a team's tags come from: the match's when it is a league match, else the club's own league. */
function leagueFor(model: Model, m: Match, team: string): LeagueSlug | undefined {
  if (isStakesLeague(m.c)) return m.c;
  const l = model.clubById.get(team)?.league;
  return l && isStakesLeague(l) ? l : undefined;
}

/** FK-105 (owner, 2026-12-09: "once a competition ends theres no point in showing this top 4 thing"): the league is
 * over at moment `t` when every one of its matches kicked off before `t` and has been played (a cancelled one never
 * will be). From then on a card shows none of its tags; the final table and History still say who finished where. */
const overMemo = new WeakMap<Snapshot, Map<LeagueSlug, number>>();
export function leagueOverBy(model: Model, league: LeagueSlug, t: number): boolean {
  let byLeague = overMemo.get(model.snap);
  if (!byLeague) overMemo.set(model.snap, (byLeague = new Map()));
  let end = byLeague.get(league);
  if (end === undefined) {
    const { matches } = leagueMatches(model.snap, league);
    const left = matches.some((x) => x.st !== 'can' && !isPlayed(x));
    // the moment it ended: its last kick-off (Infinity while a match is still to play)
    end = !matches.length || left ? Infinity : Math.max(...matches.map((x) => Date.parse(x.t)));
    byLeague.set(league, end);
  }
  return t > end;
}

const name = (model: Model) => (id: string) => model.team(id).short.trim();

/** A team's certain tags going into match `m` (best news first). */
export function teamClaims(model: Model, m: Match, team: string): Claim[] {
  const league = leagueFor(model, m, team);
  if (!league || leagueOverBy(model, league, Date.parse(m.t))) return [];
  const a = at(model, league, dayStart(model, league, model.dayOf(m), Date.parse(m.t)));
  if (!a.state.members.includes(team)) return [];
  let c = a.claims.get(team);
  if (!c) a.claims.set(team, (c = claimsFor(a.state, league, team, name(model))));
  return c;
}

/** A team's certain tags now (every result in the snapshot counted): the league table's. */
export function teamClaimsNow(model: Model, league: LeagueSlug, team: string): Claim[] {
  const a = at(model, league, Infinity);
  if (!a.state.members.includes(team)) return [];
  let c = a.claims.get(team);
  if (!c) a.claims.set(team, (c = claimsFor(a.state, league, team, name(model))));
  return c;
}

/** What a league match can settle (per result), or undefined when nothing. */
export function matchSettles(model: Model, m: Match): MatchStakes | undefined {
  if (!isStakesLeague(m.c) || m.st === 'can') return undefined;
  const league = m.c;
  const a = at(model, league, dayStart(model, league, model.dayOf(m), Date.parse(m.t)));
  if (!a.state.members.includes(m.h) || !a.state.members.includes(m.a)) return undefined;
  if (!a.settles.has(m.id)) {
    const now = new Map([m.h, m.a].map((t) => {
      let c = a.claims.get(t);
      if (!c) a.claims.set(t, (c = claimsFor(a.state, league, t, name(model))));
      return [t, c] as const;
    }));
    a.settles.set(m.id, matchStakes(a.state, league, m.h, m.a, name(model), now) ?? null);
  }
  return a.settles.get(m.id) ?? undefined;
}

const PRIORITY: Claim['kind'][] = ['champion', 'relegated', 'top', 'playoff', 'safe', 'notop'];
const WHAT: Record<Claim['kind'], (c: Claim) => string> = {
  champion: () => 'the title', relegated: () => 'relegation', top: (c) => `a top ${c.k} place`, playoff: () => 'the play-off',
  safe: () => 'safety', notop: (c) => `the top ${c.k}`,
};

/** The chip's words: what the match can settle, the most important first ("Can settle the title"). */
export function settleChip(s: MatchStakes): string {
  const all = s.byResult.flatMap((r) => r.claims.map((c) => c.claim));
  const best = [...all].sort((x, y) => PRIORITY.indexOf(x.kind) - PRIORITY.indexOf(y.kind))[0]!;
  return `Can settle ${WHAT[best.kind](best)}`;
}

const SHORT: Record<Claim['kind'], (c: Claim) => string> = {
  champion: () => 'Title', relegated: () => 'Down', top: (c) => `Top ${c.k}`, playoff: () => 'Play-off', safe: () => 'Safe', notop: (c) => `Top ${c.k}`,
};
/** The Slate card's chip: a word or two (the hover has the rest). */
export function settleShort(s: MatchStakes): string {
  const all = s.byResult.flatMap((r) => r.claims.map((c) => c.claim));
  const best = [...all].sort((x, y) => PRIORITY.indexOf(x.kind) - PRIORITY.indexOf(y.kind))[0]!;
  return SHORT[best.kind](best);
}

/** The chip's hover: one line per result that settles something, in plain words. */
export function settleTip(s: MatchStakes, model: Model): string[] {
  const n = (id: string) => model.team(id).short.trim();
  const head = (res: 'H' | 'D' | 'A') => (res === 'D' ? 'If it is a draw' : `If ${n(res === 'H' ? s.h : s.a)} win`);
  return [
    ...s.byResult.map((r) => `${head(r.res)}: ${r.claims.map((c) => c.claim.tip).join(' ')}`),
    'Only what is sure whatever the other matches do. Points only: a team that could end level counts as a risk.',
  ];
}
