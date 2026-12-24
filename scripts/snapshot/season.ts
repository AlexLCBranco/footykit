// FK-143: the current season of a calendar-year competition (Brazil's, CONMEBOL's), from ESPN's games: the job looks at
// this year and the next, so next year's season shows by itself as soon as ESPN has its games and this year's are over.

import { statusOf, type EspnEvent } from '../../src/data/espn.ts';
import { pickSeason, type SeasonGame } from '../../src/data/seasonYear.ts';

const gameOf = (e: EspnEvent): SeasonGame => {
  const c = e.competitions[0], t = c?.date ?? e.date, st = c ? statusOf(c) : 'can';
  return { year: yearOfEvent(e), t, off: st === 'ppd' || st === 'can' };
};
/** ESPN's season year of an event; an event without one: its kick-off's year. */
export const yearOfEvent = (e: EspnEvent) => e.season?.year ?? Number(e.date.slice(0, 4));

/** The season being played (or the next, once that one is over) and its events. `board` reads one calendar year. */
export async function currentSeason(board: (year: number) => Promise<EspnEvent[]>, now: number): Promise<{ year: number; events: EspnEvent[] }> {
  const y = new Date(now).getUTCFullYear();
  let events = (await Promise.all([board(y), board(y + 1)])).flat();
  // January before ESPN has this year's games: last season stays
  if (!events.length) events = await board(y - 1);
  const year = pickSeason(events.map(gameOf), now) ?? y;
  return { year, events: events.filter((e) => yearOfEvent(e) === year) };
}
