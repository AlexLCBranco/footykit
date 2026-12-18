// FK-136 / FK-137: the Europa League's and the Conference League's 2026-27 league-phase rules, for their pages (the
// Champions League's page, from the same code). Researched 2026-12-18 from UEFA's 2026/27 regulations (each article
// read) and Wikipedia; for Alex to confirm. Only what the page needs beyond the schedule: the teams, the dates and the
// games per team are read from ESPN's data (src/data/ucl.ts phaseFromData), never typed here.
// Pots are not here: ESPN doesn't give them, so the pages leave them out and say so.
// tests/uefa-league-phase.test.ts checks the zones against the place notes in ESPN's own table.

import { UCL_PLAYOFF_PAIRS, UCL_TIEBREAKERS, UCL_ZONES } from './ucl.ts';

export interface LeaguePhaseRules {
  slug: string;
  regs: string;
  /** places 1–36 (Art. 17): the same as the Champions League's, except that the out places drop into nothing */
  zones: typeof UCL_ZONES;
  zonesSource: string[];
  /** what 25th–36th means, in plain words */
  outWords: string;
  /** play-off pairs and round-of-16 places by league position (Art. 19) */
  pairs: typeof UCL_PLAYOFF_PAIRS;
  knockoutSource: string[];
  /** equal points, in order (Art. 18) */
  tiebreakers: string[];
  tiebreakersSource: string;
  /** knockout calendar: the draws (undefined: not confirmed) and the final */
  koDates: { playoffDraw?: string; r16Draw?: string; final: { day: string; venue: string }; source: string };
}

const UEL_REGS = 'https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27-Online';
const UECL_REGS = 'https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27-Online';

// Art. 17 of both: 1st–8th round of 16, 9th–24th knockout play-offs (9th–16th seeded), 25th–36th "are eliminated".
// The same ids and places as the Champions League's zones (so the page's colours and the stakes chips apply unchanged).
const SAME_ZONES = UCL_ZONES;

export const UEL_RULES: LeaguePhaseRules = {
  slug: 'uefa.europa',
  regs: UEL_REGS,
  zones: SAME_ZONES,
  zonesSource: [`${UEL_REGS} (Article 17)`, 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Europa_League_league_phase'],
  outWords: 'eliminated (no place in another competition)',
  // Art. 19.02–19.03: 9/10 v 23/24, 11/12 v 21/22, 13/14 v 19/20, 15/16 v 17/18; the same fixed bracket as the UCL
  pairs: UCL_PLAYOFF_PAIRS,
  knockoutSource: ['https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-19-Draw-system-knockout-phase-Online', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Europa_League'],
  // Art. 18: the same ten criteria, in the same order, as the Champions League's
  tiebreakers: UCL_TIEBREAKERS,
  tiebreakersSource: 'https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-18-Equality-of-points-league-phase-Online',
  // the draw dates were not confirmed (Wikipedia's table came back unclear): left out
  koDates: { final: { day: '2027-05-26', venue: 'Waldstadion, Frankfurt' }, source: 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Europa_League' },
};

export const UECL_RULES: LeaguePhaseRules = {
  slug: 'uefa.europa.conf',
  regs: UECL_REGS,
  zones: SAME_ZONES,
  zonesSource: [`${UECL_REGS} (Article 17)`, 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Conference_League_league_phase'],
  outWords: 'eliminated (no place in another competition)',
  pairs: UCL_PLAYOFF_PAIRS,
  knockoutSource: ['https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-19-Draw-system-knockout-phase-Online', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Conference_League_knockout_phase'],
  tiebreakers: UCL_TIEBREAKERS,
  tiebreakersSource: 'https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-18-Equality-of-points-league-phase-Online',
  koDates: { playoffDraw: '2027-01-15', r16Draw: '2027-02-26', final: { day: '2027-06-02', venue: 'Beşiktaş Stadium, Istanbul' }, source: 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Conference_League_knockout_phase' },
};
