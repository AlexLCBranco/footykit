// FK-83 (port of calendarkit v1.52.0): each team's rest and travel before a World Cup knockout match: the days since
// its previous match and the straight-line km from that match's stadium to this one. Only for an edition with a venues
// file (stadium coordinates: public/worldcup/<year>-venues.json): others get nothing rather than a guess. Days are the
// difference of the two matches' dates (kick-off dates are local), so "1 more day" is at least a full calendar day.
// The simulator and the thirds race pass the teams as picked: the previous match is the team's last one in the
// schedule before this date, its knockout matches being the ones the picks send it to.

import { km } from './venues.ts';
import type { WcVenues } from './wcVenues.ts';
import type { WcEdition, WcMatch } from './worldcup.ts';

export interface Prep {
  team: string;
  /** the team's previous match (its date and stadium from the schedule) */
  prev: WcMatch;
  /** the team it played then (as picked in the simulator) */
  prevVs?: string;
  /** days from the previous match's date to this one's */
  days: number;
  /** straight-line km between the two stadiums (0: the same stadium); undefined when a stadium isn't known */
  km?: number;
}

/** A team's matches in an edition, as played or as picked: the schedule's match and who the team played in it. */
export type Appearances = Map<string, { m: WcMatch; vs?: string }[]>;

/** Whether the edition's data has what rest and travel need: a venues file with stadiums. */
export const hasRestData = (venues: WcVenues | undefined): venues is WcVenues => !!venues && Object.keys(venues.stadiums).length > 0;

const add = (out: Appearances, team: string | undefined, m: WcMatch, vs?: string) => {
  if (!team) return;
  const list = out.get(team) ?? [];
  list.push({ m, vs });
  out.set(team, list);
};

/**
 * Every team's matches. `ko`: the knockout matches with the teams in them as picked (the simulator); without it, the
 * edition's real matches. The group matches are always the schedule's (a group's teams never change).
 */
export function appearances(ed: Pick<WcEdition, 'matches'>, ko?: { m: WcMatch; h?: string; a?: string }[]): Appearances {
  const out: Appearances = new Map();
  for (const m of ed.matches) {
    if (ko && !m.group) continue;
    add(out, m.h, m, m.a);
    add(out, m.a, m, m.h);
  }
  for (const k of ko ?? []) {
    add(out, k.h, k.m, k.a);
    add(out, k.a, k.m, k.h);
  }
  return out;
}

const DAY = 86_400_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);

/** `team`'s rest and travel before `m`: from its last match dated before `m`'s. Undefined when it has none. */
export function prepFor(apps: Appearances, venues: WcVenues, team: string | undefined, m: WcMatch): Prep | undefined {
  if (!team) return undefined;
  const before = (apps.get(team) ?? []).filter((x) => x.m.date < m.date);
  const last = before.reduce<(typeof before)[number] | undefined>((best, x) => (!best || x.m.date > best.m.date || (x.m.date === best.m.date && x.m.n > best.m.n) ? x : best), undefined);
  if (!last) return undefined;
  const from = last.m.city ? venues.stadiums[last.m.city] : undefined;
  const to = m.city ? venues.stadiums[m.city] : undefined;
  const dist = last.m.city && last.m.city === m.city ? 0 : from && to ? Math.round(km(from, to)) : undefined;
  return { team, prev: last.m, prevVs: last.vs, days: daysBetween(last.m.date, m.date), km: dist };
}

/** Both teams' rest and travel, and which one (0 / 1) had at least a full day more rest, by how many days. */
export interface TiePreps { preps: [Prep | undefined, Prep | undefined]; more?: { side: 0 | 1; days: number } }
export function tiePreps(apps: Appearances, venues: WcVenues, m: WcMatch, teams: [string | undefined, string | undefined]): TiePreps {
  const preps: TiePreps['preps'] = [prepFor(apps, venues, teams[0], m), prepFor(apps, venues, teams[1], m)];
  const [x, y] = preps;
  const diff = x && y ? x.days - y.days : 0;
  return { preps, more: diff >= 1 ? { side: 0, days: diff } : diff <= -1 ? { side: 1, days: -diff } : undefined };
}

export const kmText = (n: number) => `${n.toLocaleString('en-US')} km`;
/** "4 days' rest", "1 day's rest". */
export const restText = (days: number) => `${days} ${days === 1 ? "day's" : "days'"} rest`;

const real = new WeakMap<object, Appearances>();
/** The edition's real appearances, worked out once per edition. */
export function realAppearances(ed: Pick<WcEdition, 'matches'>): Appearances {
  let a = real.get(ed);
  if (!a) real.set(ed, (a = appearances(ed)));
  return a;
}
