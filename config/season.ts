// Per-season configuration. Everything that changes from one season to the next lives here, never in code.
// Competition identifiers are ESPN league slugs; `npm run data-check` fails when one of them stops answering.
// Rules facts (berths, tiebreakers, pots, windows, rivalries, neutral venues) are added per phase, each with a source
// link, and listed for Alex to confirm before they are used.

export const SEASON_ID = '2026-27';

/** ESPN slug of a domestic league whose clubs we may follow. */
export type LeagueSlug = 'eng.1' | 'esp.1' | 'ita.1' | 'ger.1' | 'fra.1' | 'bra.1';

/** Which clubs footykit follows. Resolved against ESPN's team lists by the data job, so promoted/relegated clubs and
 * this season's Champions League field follow automatically. */
export const FOLLOWED = {
  /** every club of these leagues */
  allClubsOf: ['eng.1', 'bra.1'] as LeagueSlug[],
  /** clubs of these leagues that play in `competition` this season */
  ifIn: { leagues: ['esp.1', 'ita.1', 'ger.1'] as LeagueSlug[], competition: 'uefa.champions' },
  /** exceptions, by ESPN team id */
  extraClubs: [{ espnId: '160', league: 'fra.1' as LeagueSlug, note: 'Paris Saint-Germain' }],
};

/** Every league, in the app's order. */
export const LEAGUE_LIST: LeagueSlug[] = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];

/** ESPN season `year` of Europe's competitions (2026-27 is ESPN year 2026). Brazil's and CONMEBOL's year is written
 * nowhere: they play a calendar year, and the snapshot job works out which one from ESPN's games (FK-143,
 * src/data/seasonYear.ts), so a new January needs no change here. */
export const EUROPE_SEASON_YEAR = 2026;

/** Domestic cups by league (the plan's required set). */
export const DOMESTIC_CUPS: Record<LeagueSlug, string[]> = {
  'eng.1': ['eng.fa', 'eng.league_cup'],
  'esp.1': ['esp.copa_del_rey'],
  'ita.1': ['ita.coppa_italia'],
  'ger.1': ['ger.dfb_pokal'],
  'fra.1': ['fra.coupe_de_france'],
  'bra.1': ['bra.copa_do_brazil'],
};

export const CONTINENTAL: Record<'europe' | 'southAmerica', string[]> = {
  europe: ['uefa.champions', 'uefa.europa', 'uefa.europa.conf'],
  southAmerica: ['conmebol.libertadores', 'conmebol.sudamericana'],
};

/** State championships (Brazil) share this slug prefix in ESPN. */
export const STATE_PREFIX = 'bra.camp.';
