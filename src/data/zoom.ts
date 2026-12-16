// FK-129 (calendarkit CK-79 / CK-83): a zoomed stretch of a club's calendar: any run of 2 to ZOOM_MAX_DAYS days, cut
// with the selection box on the club's Calendar or List, shown as big cells. Pure: the grid's row split, the day list,
// the header line, a rest day's place in its break and the days of rest before a match.

import { addDays, daysBetween, type Model } from './model.ts';
import type { Match } from './snapshot.ts';

/** The longest stretch that can be zoomed on (calendarkit's cap). */
export const ZOOM_MAX_DAYS = 14;

/** A zoomed stretch: its first and last day (YYYY-MM-DD), both inclusive. */
export interface ZoomSpan {
  from: string;
  to: string;
}

/** The cells per row: up to 7 days one row; 8 to 14 two rows, the first the longer one (9 → 5 + 4). */
export function zoomRows(n: number): number[] {
  if (n <= 7) return [n];
  const first = Math.ceil(n / 2);
  return [first, n - first];
}

export const spanLength = (z: ZoomSpan) => daysBetween(z.from, z.to) + 1;

/** Every day of the stretch, in order. */
export const zoomDays = (z: ZoomSpan): string[] => Array.from({ length: spanLength(z) }, (_, i) => addDays(z.from, i));

/** The stretch from the first to the last of `days` (any order); undefined for fewer than 2 distinct days. */
export function spanOf(days: Iterable<string>): ZoomSpan | undefined {
  const sorted = [...new Set(days)].sort();
  return sorted.length >= 2 ? { from: sorted[0]!, to: sorted.at(-1)! } : undefined;
}

/** The same-length stretch moved `n` days. */
export const addDaysToSpan = (z: ZoomSpan, n: number): ZoomSpan => ({ from: addDays(z.from, n), to: addDays(z.to, n) });

/** A valid stretch from an address or a stored page: two real days in order, 2 to ZOOM_MAX_DAYS long. */
export function parseZoom(v: unknown): ZoomSpan | undefined {
  const day = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
  if (typeof v === 'string') {
    const [from, to] = v.split('..');
    return parseZoom({ from, to });
  }
  const z = v as Partial<ZoomSpan> | undefined;
  if (!z || !day(z.from) || !day(z.to) || z.to < z.from) return undefined;
  const n = spanLength(z as ZoomSpan);
  return n >= 2 && n <= ZOOM_MAX_DAYS ? { from: z.from, to: z.to } : undefined;
}

/** The address form: "2026-12-10..2026-12-22". */
export const zoomParam = (z: ZoomSpan) => `${z.from}..${z.to}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const d = (s: string) => Number(s.slice(8, 10));
const m = (s: string) => MONTHS[Number(s.slice(5, 7)) - 1]!;

/** A cell's heading: "Thu 10 Dec". */
export const zoomDayHead = (date: string) => `${WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]} ${d(date)} ${m(date)}`;

/** "10 to 22 Dec", "28 Nov to 6 Dec", "28 Dec 2026 to 3 Jan 2027". */
export function zoomRange(z: ZoomSpan): string {
  if (z.from.slice(0, 4) !== z.to.slice(0, 4)) return `${d(z.from)} ${m(z.from)} ${z.from.slice(0, 4)} to ${d(z.to)} ${m(z.to)} ${z.to.slice(0, 4)}`;
  if (z.from.slice(0, 7) !== z.to.slice(0, 7)) return `${d(z.from)} ${m(z.from)} to ${d(z.to)} ${m(z.to)}`;
  return `${d(z.from)} to ${d(z.to)} ${m(z.to)}`;
}

/** "LIV · 10 to 19 Dec · 10 days · 3 matches". */
export function zoomTitle(abbr: string, z: ZoomSpan, matches: number): string {
  return `${abbr} · ${zoomRange(z)} · ${spanLength(z)} days · ${matches} match${matches === 1 ? '' : 'es'}`;
}

/** The club's matches that were (or will be) played: a postponed or cancelled one is no match day. */
const real = (model: Model, team: string) => (model.byTeam.get(team) ?? []).filter((x) => x.st !== 'ppd' && x.st !== 'can');

/**
 * A day without a match: which day off it is in the club's break ("day 2 of 3"), counted between its matches before
 * and after; undefined outside its season (before the first match or after the last).
 */
export function restPlace(model: Model, team: string, date: string): { day: number; of: number } | undefined {
  const days = real(model, team).map((x) => model.dayOf(x));
  const prev = days.findLast((x) => x < date);
  const next = days.find((x) => x > date);
  if (!prev || !next) return undefined;
  return { day: daysBetween(prev, date), of: daysBetween(prev, next) - 1 };
}

/**
 * Days of rest before `m`, counted as footykit's Team List counts them: the difference of the two match dates
 * (Saturday then Tuesday = 3, back to back days = 1), and that previous match; undefined for the club's first match in
 * the data.
 */
export function restBefore(model: Model, team: string, m: Match): { days: number; prev: Match } | undefined {
  const list = real(model, team);
  const i = list.findIndex((x) => x.id === m.id);
  const prev = i > 0 ? list[i - 1] : undefined;
  if (!prev) return undefined;
  return { days: daysBetween(model.dayOf(prev), model.dayOf(m)), prev };
}
