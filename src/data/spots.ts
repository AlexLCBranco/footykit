// FK-161 (calendarkit CK-100, made for football): Spots, the clubs of a day that are rested, on their second match of the
// week, with a cup match next, or on a long trip. Football is counted in windows (midweek Tue–Thu, weekend Fri–Mon,
// windows.ts), never in days or hours. No score on purpose. A club footykit doesn't follow has only some of its matches
// in the data: what is seen counts, what isn't is "not known", never "rested". Pure.

import { compInfo } from '../../config/competitions.ts';
import type { FifaWindow } from '../../config/fifa-windows.ts';
import { inFocus, type Focus } from './focus.ts';
import { addDays, dayLabel, isOff, opponentOf, type Model } from './model.ts';
import { neutralVenue } from './neutral.ts';
import { slateMatchesOn } from './slateDays.ts';
import type { Match } from './snapshot.ts';
import { slotKind } from './tags.ts';
import { matchTravel } from './travel.ts';
import { fifaWindowOn, windowEnd, windowOf, windowSlot, windowsAround, type WindowKind, type WindowSlot } from './windows.ts';

export type SpotFlag = 'second' | 'rested' | 'cup' | 'trip';
export const SPOT_FLAGS: SpotFlag[] = ['second', 'rested', 'cup', 'trip'];
export const isSpotFlag = (x: unknown): x is SpotFlag => SPOT_FLAGS.includes(x as SpotFlag);

/** A trip this long or longer is a long one: about 1 in 10 trips of Europe's clubs and 1 in 3 of Brazil's (2026-27 data). */
export const SPOT_KM = 1000;
export const kmText = (km: number) => `${km.toLocaleString('en-US')} km`;

export const SPOT_LABEL: Record<SpotFlag, string> = { second: '2nd match this week', rested: 'Rested', cup: 'Cup match next', trip: 'Long trip' };
/** The rules, one sentence a line, for someone who has never heard of them. */
export const SPOT_RULE: Record<SpotFlag, string[]> = {
  second: ['The club also has a match in the midweek or weekend just before.', 'It gets little time to rest.'],
  rested: ['The club has no match in the midweek or weekend just before.', 'It gets time to rest.'],
  cup: ['The club has a cup match in the midweek or weekend just after.', 'A cup is anything that is not a league. The Champions League is a cup too.'],
  trip: [`The stadium is ${kmText(SPOT_KM)} or more from the stadium of the club’s last match, in a straight line.`, 'A club that rested and now plays at home made no trip. It was home already.'],
};
/** What the two parts of a week are (the page's first line). */
export const WEEK_RULE = 'Here a week has two parts. Midweek: Tuesday, Wednesday, Thursday. Weekend: Friday, Saturday, Sunday, Monday.';
export const PART_WORD: Record<WindowKind, string> = { mid: 'midweek', wkd: 'weekend' };

export interface SpotRow {
  m: Match;
  team: string;
  opp: string;
  prev: WindowSlot;
  next: WindowSlot;
  /** the match that makes this one the 2nd of the week: an earlier one in this same window, or the window before's last */
  before?: Match;
  /** the next window's cup match */
  cup?: Match;
  /** the days for national teams that fall in the free window before: some of its players may have played there */
  fifa?: FifaWindow;
  /** the trip from the last match's stadium; none: the season's first match, a stadium not known, a club not followed */
  trip?: { from: Match; km: number };
  /** it rested and plays at home: no trip */
  stayedHome: boolean;
  flags: Set<SpotFlag>;
}

/** ESPN's stand-in for a team not known yet ("TBD Home"). */
const isOpen = (model: Model, team: string) => /^TBD\b/i.test(model.team(team).name);

function fifaIn(start: string): FifaWindow | undefined {
  for (let d = start; d <= windowEnd(start); d = addDays(d, 1)) {
    const f = fifaWindowOn(d);
    if (f) return f;
  }
  return undefined;
}

export function spotRow(model: Model, m: Match, team: string): SpotRow {
  const { prev, next } = windowsAround(model, team, m);
  const row: SpotRow = { m, team, opp: opponentOf(m, team), prev, next, stayedHome: false, flags: new Set() };
  // one "TBD" team stands in many matches: they say nothing about this one
  if (isOpen(model, team)) return { ...row, prev: { ...prev, state: 'unknown', matches: [] }, next: { ...next, state: 'unknown', matches: [] } };
  const last = (l: readonly Match[]) => [...l].sort((a, b) => a.t.localeCompare(b.t)).at(-1);
  row.before = last(windowSlot(model, team, windowOf(model.dayOf(m)).start).matches.filter((x) => x.t < m.t)) ?? last(prev.matches);
  if (row.before) row.flags.add('second');
  else if (prev.state === 'free') {
    row.flags.add('rested');
    row.fifa = fifaIn(prev.start);
  }
  if (slotKind(next) === 'cup') {
    row.cup = next.matches.find((x) => compInfo(x.c).kind !== 'league');
    row.flags.add('cup');
  }
  const leg = matchTravel(model, m).find((t) => t.team === team)?.prev;
  if (leg && !row.before && m.h === team && !neutralVenue(m)) row.stayedHome = true;
  else if (leg?.km !== undefined) {
    row.trip = { from: leg.m, km: leg.km };
    if (leg.km >= SPOT_KM) row.flags.add('trip');
  }
  return row;
}

/** Each match's home team, then its away team, in the order given. A match that is off is not played. */
export const spotRows = (model: Model, list: readonly Match[]): SpotRow[] => list.filter((m) => !isOff(m)).flatMap((m) => [spotRow(model, m, m.h), spotRow(model, m, m.a)]);

/** The matches Spots is about: the day's "All matches" Slate, on the focus's side (FK-146). */
export const spotMatches = (model: Model, day: string, focus?: Focus): Match[] => slateMatchesOn(model, day).filter((m) => !isOff(m) && inFocus(m.c, focus));

export function spotCounts(rows: readonly SpotRow[]): Record<SpotFlag, number> {
  const out: Record<SpotFlag, number> = { second: 0, rested: 0, cup: 0, trip: 0 };
  for (const r of rows) for (const f of r.flags) out[f]++;
  return out;
}

// ---------- the example of each rule: a real club of the day, else of the nearest day that has one ----------
const cache = new WeakMap<Model, Map<string, SpotRow | undefined>>();
export function spotExample(model: Model, day: string, flag: SpotFlag, focus?: Focus): SpotRow | undefined {
  let c = cache.get(model);
  if (!c) cache.set(model, (c = new Map()));
  const key = `${day}|${flag}|${focus ?? ''}`;
  if (c.has(key)) return c.get(key);
  const away = (d: string) => Math.abs(Date.parse(d) - Date.parse(day));
  let found: SpotRow | undefined;
  for (const d of [...model.byDay.keys()].sort((a, b) => away(a) - away(b) || a.localeCompare(b))) {
    found = spotRows(model, spotMatches(model, d, focus)).find((r) => r.flags.has(flag) && model.followed.has(r.team));
    if (found) break;
  }
  c.set(key, found);
  return found;
}

const place = (m: Match) => m.city ?? m.v ?? '';
/** "Bournemouth (home)": the other team, and where `team` plays it. */
export function againstText(model: Model, m: Match, team: string): string {
  return `${model.team(opponentOf(m, team)).short} (${neutralVenue(m) ? 'neutral ground' : m.h === team ? 'home' : 'away'})`;
}

/** Rule `flag` told with row `r`'s club, in short sentences. */
export function exampleText(model: Model, r: SpotRow, flag: SpotFlag): string {
  const name = model.team(r.team).short;
  const on = (m: Match) => dayLabel(model.dayOf(m));
  const plays = `${name} plays ${model.team(r.opp).short} on ${on(r.m)}.`;
  switch (flag) {
    case 'second': return `${plays} Its match before is on ${on(r.before!)}, against ${model.team(opponentOf(r.before!, r.team)).short}.`;
    case 'rested': return `${plays} It has no match from ${dayLabel(r.prev.start)} to ${dayLabel(windowEnd(r.prev.start))}.`;
    case 'cup': return `${plays} Then it plays ${model.team(opponentOf(r.cup!, r.team)).short} in the ${model.comp(r.cup!.c).name} on ${on(r.cup!)}.`;
    case 'trip': return `${plays} That match is in ${place(r.m)}. Its match before is in ${place(r.trip!.from)}, ${kmText(r.trip!.km)} away.`;
  }
}

// ---------- the page's cards ----------
export type SpotSort = 'time' | 'team' | 'before' | 'after' | 'trip';
const value = (model: Model, r: SpotRow, k: SpotSort): number | string => {
  switch (k) {
    case 'time': return r.m.t;
    case 'team': return model.team(r.team).short;
    case 'before': return r.flags.has('second') ? 2 : r.flags.has('rested') ? 1 : 0;
    case 'after': return r.cup ? 3 : r.next.state === 'played' ? 2 : r.next.state === 'free' ? 1 : 0;
    case 'trip': return r.trip?.km ?? -1;
  }
};
/** With `byMatch` a card per match (its two clubs), else one per club; ordered by `key`, then by kick-off. */
export function sortSpots(model: Model, rows: readonly SpotRow[], key: SpotSort, desc: boolean, byMatch: boolean): SpotRow[][] {
  const cards = new Map<unknown, SpotRow[]>();
  for (const r of rows) {
    const k = byMatch ? r.m.id : r;
    const c = cards.get(k);
    if (c) c.push(r); else cards.set(k, [r]);
  }
  const cmp = (a: number | string, b: number | string) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)));
  return [...cards.values()].sort(([a], [b]) => (desc ? -1 : 1) * cmp(value(model, a!, key), value(model, b!, key)) || a!.m.t.localeCompare(b!.m.t));
}
