// FK-162: who is injured at a club, as the source last said it (scripts/snapshot/injuries.ts reads it, config/injurySources.ts
// says which leagues have one), and the plain words for it. A club without news here shows nothing, never "nobody".

import { INJURY_SOURCES } from '../../config/injurySources.ts';
import type { LeagueSlug } from '../../config/season.ts';
import { shortDay, type Model } from './model.ts';
import type { Match } from './snapshot.ts';

export interface InjuredPlayer {
  /** name */
  n: string;
  /** 1 = may play; absent = out */
  d?: 1;
  /** the reason, in the source's words */
  w?: string;
  /** expected back, YYYY-MM-DD */
  b?: string;
  /** the chance of playing, % */
  c?: number;
}
/** One league's news: when it was read, and its clubs (an empty list: nobody is injured). */
export interface LeagueInjuries { at: string; by: Record<string, InjuredPlayer[]> }

export interface ClubInjuries { at: string; source: { name: string; url: string }; out: InjuredPlayer[]; maybe: InjuredPlayer[] }

/** A club's news; undefined: no source says anything about it. `day`: for a match on that day a player expected back by
 * then is a "maybe", not "out". */
export function clubInjuries(model: Model, team: string, day?: string): ClubInjuries | undefined {
  for (const [league, x] of Object.entries(model.snap.injuries ?? {})) {
    const list = x.by[team], source = INJURY_SOURCES[league as LeagueSlug];
    if (!list || !source) continue;
    const maybe = (p: InjuredPlayer) => !!p.d || !!(day && p.b && p.b <= day);
    return { at: x.at, source, out: list.filter((p) => !maybe(p)), maybe: list.filter(maybe) };
  }
  return undefined;
}

/** Today's news says nothing about a match weeks away, nor about one that was played. */
export const NEWS_DAYS = 7;
export const newsCounts = (m: Match, now: number) => m.st === 'pre' && Date.parse(m.t) - now <= NEWS_DAYS * 86_400_000;

/** A Slate card's chip: "3 out"; with nobody out for sure, "2 maybe"; nobody at all: no chip. */
export const chipText = (x: ClubInjuries) => (x.out.length ? `${x.out.length} out` : x.maybe.length ? `${x.maybe.length} maybe` : undefined);

const PLAIN: Record<string, string> = {
  'Unspecified injury': 'injury (not said which)',
  Knock: 'a knock (a small injury)',
  'Lack of match fitness': 'not fit enough yet',
  Concussion: 'concussion (a hard hit on the head)',
  Illness: 'ill',
};
export const reasonText = (p: InjuredPlayer) => (p.w ? PLAIN[p.w] ?? p.w[0]!.toLowerCase() + p.w.slice(1) : 'reason not said');

/** What comes after the reason: when the player should be back, or how likely it is that they play. */
export function returnText(p: InjuredPlayer, today: string): string {
  if (p.c !== undefined) return `${p.c > 50 ? 'will probably play' : p.c === 50 ? 'may or may not play' : 'will probably not play'} (${p.c}% chance)`;
  if (p.b) return p.b < today ? `should have been back ${shortDay(p.b)}` : `should be back ${shortDay(p.b)}`;
  return p.d ? 'may or may not play' : 'no return date yet';
}

const HOUR = 3_600_000;
/** "less than 1 hour ago", "3 hours ago", "2 days ago". */
export function agoText(at: string, now: number): string {
  const h = Math.floor((now - Date.parse(at)) / HOUR);
  const n = h < 48 ? h : Math.floor(h / 24);
  return h < 1 ? 'less than 1 hour ago' : `${n} ${h < 48 ? 'hour' : 'day'}${n === 1 ? '' : 's'} ago`;
}
/** How long until agoText may say something else (ms). */
export const nextAgo = (at: string, now: number) => HOUR - (((now - Date.parse(at)) % HOUR) + HOUR) % HOUR;
/** News this old is marked: the job reads it every 3 hours. */
export const OLD_NEWS_MS = 24 * HOUR;
