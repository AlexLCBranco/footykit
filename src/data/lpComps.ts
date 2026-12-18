// FK-136 / FK-137: the competitions with a 36-team league phase (the Champions, Europa and Conference Leagues) and the
// rules their shared page reads: the Champions League's from config/ucl.ts, the other two's from
// config/uefaLeaguePhase.ts. One list, so the page, its knockouts, the simulator and the Rules box are the same code.

import { UCL_KNOCKOUT_SOURCE, UCL_KO_DATES, UCL_PLAYOFF_PAIRS, UCL_POTS, UCL_POTS_SOURCE, UCL_REGS, UCL_TIEBREAKERS, UCL_TIEBREAKERS_SOURCE, UCL_ZONES, UCL_ZONES_SOURCE } from '../../config/ucl.ts';
import { UECL_RULES, UEL_RULES, type LeaguePhaseRules } from '../../config/uefaLeaguePhase.ts';

export interface LpSpec extends LeaguePhaseRules {
  /** the draw pots, where footykit has them (the Champions League only) */
  pots?: typeof UCL_POTS;
  potsSource?: string;
  /** past seasons in footykit's History (the Champions League only: no free past data for the other two) */
  history: boolean;
}

export const UCL_SPEC: LpSpec = {
  slug: 'uefa.champions',
  regs: UCL_REGS,
  zones: UCL_ZONES,
  zonesSource: UCL_ZONES_SOURCE,
  outWords: 'eliminated (no Europa League place)',
  pairs: UCL_PLAYOFF_PAIRS,
  knockoutSource: UCL_KNOCKOUT_SOURCE,
  tiebreakers: UCL_TIEBREAKERS,
  tiebreakersSource: UCL_TIEBREAKERS_SOURCE,
  koDates: { ...UCL_KO_DATES },
  pots: UCL_POTS,
  potsSource: UCL_POTS_SOURCE,
  history: true,
};

export const LP_SPECS: LpSpec[] = [UCL_SPEC, { ...UEL_RULES, history: false }, { ...UECL_RULES, history: false }];
export const lpSpec = (comp: string): LpSpec => LP_SPECS.find((s) => s.slug === comp) ?? UCL_SPEC;
