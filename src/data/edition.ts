// FK-128: which edition of a competition a page or a match is about (rules belong to an edition: they change). Light on
// purpose: the header reads it on every page, while the rules themselves load with the box.

import { LEAGUE_SEASON_YEAR } from '../../config/season.ts';

const WC = 'fifa.world';
/** Competitions played in one calendar year (Brazil's, CONMEBOL's, the World Cup); the rest run July to June. */
const CAL_YEAR = (comp: string) => comp === WC || comp.startsWith('bra.') || comp.startsWith('conmebol.');
const two = (n: number) => String(n % 100).padStart(2, '0');

/** The edition name of a season that starts in ESPN year `year` ("2026-27"; "2026" for calendar-year competitions). */
export const editionLabel = (comp: string, year: number) => (CAL_YEAR(comp) ? String(year) : `${year}-${two(year + 1)}`);

/** The edition a match on `day` (YYYY-MM-DD) belongs to. */
export function editionOn(comp: string, day: string): string {
  const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7));
  return CAL_YEAR(comp) ? String(y) : editionLabel(comp, m >= 7 ? y : y - 1);
}

/** The edition being played now: the season config/season.ts follows. */
export const currentEdition = (comp: string) => editionLabel(comp, CAL_YEAR(comp) ? LEAGUE_SEASON_YEAR['bra.1'] : LEAGUE_SEASON_YEAR['eng.1']);
/** ESPN year of the season being played now (History's newest file is the one before it). */
export const currentYear = (comp: string) => (CAL_YEAR(comp) ? LEAGUE_SEASON_YEAR['bra.1'] : LEAGUE_SEASON_YEAR['eng.1']);
