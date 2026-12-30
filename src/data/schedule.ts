// FK-144: a league's schedule for the Leagues tab: which round the List opens on, a round's games day by day, and which
// of them are not on their round's own days; FK-145: its clubs by days (the Grid). Pure; the rounds themselves come from compLabel.ts's leagueDays (ESPN gives no
// round numbers: read from its game ids where they prove it, else worked out from the dates).

import { leagueDays } from './compLabel.ts';
import { addDays, daysBetween, type Model } from './model.ts';
import type { Match } from './snapshot.ts';

/** A game this many days or more from the middle of its round was moved: a round lasts at most Friday to Monday, or
 * a midweek, and the next one is never more than a few days after it. */
const MOVED_DAYS = 4;

export interface RoundSpan {
  /** the first and last day of the round's own games (moved ones left out) */
  from: string;
  to: string;
  /** the games played, or to be played, away from those days */
  moved: Set<string>;
}

/** The round's own days: those around its middle game. */
export function roundSpan(list: readonly Match[], dayOf: (m: Match) => string): RoundSpan | undefined {
  if (!list.length) return undefined;
  const days = list.map(dayOf).sort();
  const mid = days[Math.floor((days.length - 1) / 2)]!;
  const near = (d: string) => Math.abs(daysBetween(mid, d)) < MOVED_DAYS;
  const own = days.filter(near);
  return { from: own[0]!, to: own[own.length - 1]!, moved: new Set(list.filter((m) => !near(dayOf(m))).map((m) => m.id)) };
}

/** Which round (1-based) is open on `today`: the one being played (its first day to its last), between two rounds the
 * next one, after the season the last. 0 when there are no rounds. */
export function roundOn(rounds: readonly (readonly Match[])[], dayOf: (m: Match) => string, today: string): number {
  let next: { n: number; from: string } | undefined;
  for (const [i, list] of rounds.entries()) {
    const s = roundSpan(list, dayOf);
    if (!s) continue;
    if (s.from <= today && today <= s.to) return i + 1;
    if (s.from > today && (!next || s.from < next.from)) next = { n: i + 1, from: s.from };
  }
  return next?.n ?? rounds.length;
}

const opened = new WeakMap<Model, Map<string, number>>();
/** The round league `league`'s List opens on (worked out once per model and day). */
export function openRound(model: Model, league: string, today: string): number {
  let m = opened.get(model);
  if (!m) opened.set(model, (m = new Map()));
  const key = `${league}|${today}`;
  let n = m.get(key);
  if (n === undefined) m.set(key, (n = roundOn(leagueDays(model.snap, league).rounds, model.dayOf, today)));
  return n;
}

/** The round on screen: the one picked (the last when the league has fewer), else the one the List opens on. */
export const shownRound = (model: Model, league: string, picked: number | undefined, today: string): number =>
  picked ? Math.min(picked, leagueDays(model.snap, league).rounds.length) : openRound(model, league, today);

export const roundMatches = (model: Model, league: string, n: number): Match[] => leagueDays(model.snap, league).rounds[n - 1] ?? [];

/** Whether the round on screen has a game today (its scores are then kept fresh). */
export const playsToday = (model: Model, league: string, picked: number | undefined, today: string): boolean =>
  roundMatches(model, league, shownRound(model, league, picked, today)).some((m) => model.dayOf(m) === today);

/** A round's games under their days, in order. */
export function roundDays(list: readonly Match[], dayOf: (m: Match) => string): { day: string; list: Match[] }[] {
  const out = new Map<string, Match[]>();
  for (const m of [...list].sort((a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id))) {
    const d = dayOf(m);
    const l = out.get(d);
    if (l) l.push(m); else out.set(d, [m]);
  }
  return [...out].map(([day, l]) => ({ day, list: l })).sort((a, b) => a.day.localeCompare(b.day));
}

export interface GridRow {
  team: string;
  /** every match of the club is known (a followed club); otherwise only its league's, and those against followed clubs */
  full: boolean;
  /** one entry per day: the club's matches that day, of every competition (none = a day without a match) */
  cells: Match[][];
  /** its matches in these days (a postponed one is not played, so not counted) */
  n: number;
}

/** FK-160: the rows' order by the "Matches" heading: most first, fewest first, or none (A to Z). */
export type GridSort = 'most' | 'fewest' | undefined;
/** What the next click on it sorts by. */
export const nextGridSort = (s: GridSort): GridSort => (s === undefined ? 'most' : s === 'most' ? 'fewest' : undefined);
/** The rows in that order; clubs with as many matches keep theirs (A to Z). */
export const sortGridRows = (rows: readonly GridRow[], sort: GridSort): GridRow[] => (sort ? [...rows].sort((a, b) => (sort === 'most' ? b.n - a.n : a.n - b.n)) : [...rows]);

/** FK-145: league `league`'s clubs by short name, A to Z, and their matches on each of `days` days from `start`. */
export function gridRows(model: Model, league: string, start: string, days: number): GridRow[] {
  const rows = new Map<string, GridRow>();
  for (const r of model.snap.tables[league]?.[0]?.rows ?? []) rows.set(r.team, { team: r.team, full: model.followed.has(r.team), cells: Array.from({ length: days }, () => []), n: 0 });
  // the kick-off's UTC date is at most a day from the local one: the rest is skipped without working out its day
  const lo = addDays(start, -1), hi = addDays(start, days + 1);
  for (const m of model.snap.matches) {
    if (m.t < lo || m.t >= hi || m.st === 'can') continue;
    const h = rows.get(m.h), a = rows.get(m.a);
    if (!h && !a) continue;
    const i = daysBetween(start, model.dayOf(m));
    if (i < 0 || i >= days) continue;
    for (const r of [h, a]) if (r) { r.cells[i]!.push(m); if (m.st !== 'ppd') r.n++; }
  }
  const short = (id: string) => model.team(id).short.trim();
  return [...rows.values()].sort((x, y) => short(x.team).localeCompare(short(y.team)));
}
