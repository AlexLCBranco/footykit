// What every view's small parts need without passing it down each level: the model, the clock and zone, and the
// widget's events (team link, season series, standings).

import { createContext, useContext, type ReactNode } from 'react';
import type { LvMark } from '../data/compContext';
import type { LiveLayer } from '../data/live';
import type { Model } from '../data/model';
import type { Match } from '../data/snapshot';
import type { TagKey, TagVariant } from './Tags';
import type { WeatherStore } from '../slate/weather';
import type { Slot } from '../slate/notes';
import type { PicksStore } from '../slate/picks';
import type { Focus } from '../data/focus';

export interface FootyCtx {
  model: Model;
  now: number;
  timeZone?: string;
  live: LiveLayer;
  /** a team's name or logo was clicked: open its Team Calendar around `day` (the app) */
  onTeam?: (teamId: string, day: string) => void;
  /** …or, for a host outside the app (the gauntlet's Slate widget), the address a team link opens in a new tab.
   *  Neither: team names are plain text. */
  teamHref?: (teamId: string, day: string) => string;
  /** FK-110: opens a competition's own page (its table, its cup page); footykit's own pages */
  onCompPage?: (comp: string) => void;
  /** FK-128: open the Rules box of a match's competition, for the edition its day belongs to (the app); unset = no rules key */
  onRules?: (comp: string, day: string) => void;
  /** FK-110: the address a competition's name or mark opens in a new tab (the Slate kit's hosts) */
  compHref?: (comp: string) => string | undefined;
  /** open the season series popup of two teams */
  onSeries: (a: string, b: string, anchor: HTMLElement, current?: string, /** by the mouse, once it has rested on the chip, or by the keyboard, at once; neither: a click keeps it open */ hover?: 'rest' | 'now') => void;
  /** FK-37: the pointer left the chip (a hover-opened popup closes shortly unless the pointer is in it) */
  onSeriesLeave?: () => void;
  /** FK-46: a competition icon was clicked: open the League view on `comp` and `day` (the app); unset = not clickable */
  onLeague?: (comp: string, day: string, /** FK-82: the rows or tie the League view outlines */ mark?: LvMark) => void;
  /** FK-78: open a competition's past season in History, a knockout tie outlined (the app); unset = no "View tie" */
  onHistory?: (comp: string, season: number, tie?: string) => void;
  /** a window slot on a Slate strip was clicked: open the club's Team Calendar with that window highlighted (the app) */
  onWindow?: (teamId: string, start: string) => void;
  /** FK-130: two followed clubs' schedules side by side (`a` on the left), on `day`'s month (empty: the month on show),
   * `match` lit (the app) */
  onCompare?: (a: string, b: string, day: string, match?: string) => void;
  /** FK-153: the club whose "Compare with…" box should open now (asked by the right-click menu), and the word it did */
  compareAsk?: string;
  onCompareAsked?: () => void;
  /** open the quick standings popup on a team's league */
  onStandings?: (teamId: string) => void;
  /** FK-85: a club header's league place: that league's table with the club's row outlined */
  onLeagueTable?: (league: string, teamId: string) => void;
  /** FK-152: links to share (the app): the page on screen (with these matches outlined), a match's day; unset = none */
  share?: { page: (games?: readonly string[]) => string; match: (m: Match) => string; /** its lines in a Slate card's "⋯" (drawn by the app, so the Slate kit carries no copy code) */ lines: (m: Match) => ReactNode };
  /** FK-155: the small "N" on a match that has a note (the app; `small`: on a small square); unset = no marks */
  noteMark?: (m: Match, small?: boolean) => ReactNode;
  /** FK-163: the one-line note of a Slate card was clicked: open that note to write (the app's note window); unset = the
   * card opens its own note box */
  onNote?: (m: Match, slot: Slot, at: DOMRect) => void;
  /** FK-162: the "3 out" chips of a match's clubs on its Slate card (the app); unset = none */
  injuryChips?: (m: Match) => ReactNode;
  /** FK-84: a big day's label (FK-159: or a club calendar's day number) was clicked: open that day's Slate (the app); unset = plain text */
  onBigDay?: (day: string) => void;
  /** FK-138: a player's name was clicked: open his Player page (the app); unset = names are plain text */
  onPlayer?: (playerId: string) => void;
  /** FK-85: a club header's record: the club's List */
  onTeamList?: (teamId: string) => void;
  /** how the context tags are drawn; none (a host like the gauntlet's Slate part) = no tags */
  tags?: TagVariant;
  /** FK-40: the Slate cards' game button (links: injuries, odds and props); off in a host that doesn't ask for it */
  gameMenu?: boolean;
  /** FK-39: the weather at kick-off on the Slate (Open-Meteo); none = no request, no weather */
  weather?: WeatherStore;
  /** FK-97: the matches picked for "My Slate"; set = every Slate card has its star (the app); none = no star */
  picks?: PicksStore;
  /** FK-146: the side the lists show (the top bar's switch); none = both */
  focus?: Focus;
  /** FK-146: back to both sides (a click on "+ 6 in South America") */
  onFocusOff?: () => void;
  /** tag types turned off (the bar's Tags menu); unset = the defaults (Z4R and 1C/2C/3C off) */
  hiddenTags?: ReadonlySet<TagKey>;
}

export const Ctx = createContext<FootyCtx | null>(null);

export function useFooty(): FootyCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('footykit parts must be inside <Ctx.Provider>');
  return c;
}
