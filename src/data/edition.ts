// FK-128: which edition of a competition a page or a match is about (rules belong to an edition: they change). Light on
// purpose: the header reads it on every page, while the rules themselves load with the box.

import { isCalendarComp, seasonYearOf } from './seasonYear.ts';
import type { Snapshot } from './snapshot.ts';

const WC = 'fifa.world';
/** Competitions played in one calendar year (Brazil's, CONMEBOL's, the World Cup); the rest run July to June. */
const CAL_YEAR = (comp: string) => comp === WC || isCalendarComp(comp);
const two = (n: number) => String(n % 100).padStart(2, '0');

/** The edition name of a season that starts in ESPN year `year` ("2026-27"; "2026" for calendar-year competitions). */
export const editionLabel = (comp: string, year: number) => (CAL_YEAR(comp) ? String(year) : `${year}-${two(year + 1)}`);

/** The edition a match on `day` (YYYY-MM-DD) belongs to. */
export function editionOn(comp: string, day: string): string {
  const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7));
  return CAL_YEAR(comp) ? String(y) : editionLabel(comp, m >= 7 ? y : y - 1);
}

type Snap = Pick<Snapshot, 'matches' | 'generatedAt'>;

/** ESPN year of the season on the live pages (History's newest file is the one before it). */
export const currentYear = (comp: string, snap: Snap) => seasonYearOf(snap, comp);
/** The edition on the live pages. */
export const currentEdition = (comp: string, snap: Snap) => editionLabel(comp, currentYear(comp, snap));

/** FK-143: the edition a live page or match on `day` is about. The snapshot holds one season of a calendar-year
 * competition, so in December the pages can already show next year's: its year decides, not the day's. */
export const liveEditionOn = (comp: string, day: string, snap: Snap) => (isCalendarComp(comp) ? currentEdition(comp, snap) : editionOn(comp, day));
