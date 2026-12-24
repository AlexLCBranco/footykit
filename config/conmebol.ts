// Libertadores and Sudamericana, 2026 and 2027 (2027: FK-143, at the end) (PLAN.md Phase 4): groups, ties on points, stages and the bracket. Researched
// 2026-11-15 from Wikipedia's 2026 pages (CONMEBOL regulations Art. 2.4.2–2.4.3); confirmed by Alex the same day.

import type { RankRules } from '../src/data/leagueTable.ts';
import type { ZoneKind } from './leagues.ts';

export interface CupConfig {
  slug: string;
  /** stages before the groups, in order (ESPN's stage names); single-leg ones are named in `singleLeg` */
  qualifying: string[];
  singleLeg: string[];
  /** the knockout stages after the groups, in order; the last is the final */
  knockout: string[];
  /** group places: 1st, 2nd, 3rd … */
  groupZones: { place: number; kind: ZoneKind; label: string }[];
  groupRules: RankRules;
  groupRulesText: string[];
  /** quarter-finals and semi-finals from the round-of-16 letters A–H */
  bracketText: string;
  tieText: string;
  /** a part missing: not known yet */
  final?: { day: string; venue?: string };
  /** FK-143: when the groups are drawn (shown until they are) */
  groupDraw?: string;
  /** FK-143: this edition's rules nobody has confirmed: the pages say so instead of showing another year's. `groups`:
   * teams level on points, what each place gets, the bracket. `all`: the qualifying rounds too. */
  notKnown?: 'groups' | 'all';
  sources: string[];
  /** FK-112: the cup the losers of the last qualifying round move to (its group stage) */
  qualLosersTo?: string;
  /** FK-112: the simulator's rules in words a 5-year-old reads, one rule per line (the worked examples come from the
   * real results, src/data/conmebolSim.ts) */
  plain: { qualifying: string[]; groups: string[]; places: string[] };
}

const GROUP_RULES: RankRules = { tiebreak: ['h2hPts', 'h2hGd', 'h2hGf', 'gd', 'gf'], h2hWhenPlayed: true };
const GROUP_TEXT = ['Points', 'Head-to-head points', 'Head-to-head goal difference', 'Head-to-head goals', 'Goal difference', 'Goals scored', 'Fewest red cards', 'Fewest yellow cards', 'Drawing of lots', 'No away goals'];
// FK-112, researched 2026-12-10 (the 2026 qualifying-stage, first-stage and group-stage pages on Wikipedia, citing
// Regulations Art. 2.4.2 / 2.4.3). "Out after rounds 1 and 2": the pages don't say it; the 2026 data does (none of
// those losers plays in the 2026 Sudamericana).
const PLAIN_TIEBREAK = [
  'More points goes higher. A win gives 3 points, a draw 1, a loss 0.',
  'Level on points? Look only at the games between the teams that are level. More points in those games goes higher.',
  'Still level? Better goal difference in those games (goals scored minus goals let in).',
  'Still level? More goals scored in those games.',
  'Still level? Better goal difference in all 6 group games.',
  'Still level? More goals scored in all 6 group games.',
  'Still level? Fewer red cards, then fewer yellow cards. footykit has no card counts, so the table shows those teams as level (=).',
  'Still level? CONMEBOL draws lots: like picking a name out of a hat.',
];
const GROUPS_PLAIN = ['8 groups of 4 teams.', 'Each team plays the other 3 teams twice: once at home, once away. That is 6 games.', ...PLAIN_TIEBREAK];
const BRACKET = 'Round of 16 drawn as ties A–H (group winners host the 2nd leg); quarter-finals A v H, B v G, C v F, D v E; semi-finals QF1 v QF4, QF2 v QF3; the better seed hosts the 2nd leg.';
const TIES = 'Level on aggregate: straight to penalties, no extra time. The final is one match: extra time, then penalties.';

export const CUPS: CupConfig[] = [
  {
    slug: 'conmebol.libertadores',
    qualifying: ['First Stage', 'Second Stage', 'Third Stage'],
    singleLeg: [],
    knockout: ['Round of 16', 'Quarterfinals', 'Semifinals', 'Final'],
    groupZones: [
      { place: 1, kind: 'lib', label: 'Round of 16' },
      { place: 2, kind: 'lib', label: 'Round of 16' },
      { place: 3, kind: 'sula', label: 'Sudamericana play-offs' },
    ],
    groupRules: GROUP_RULES,
    groupRulesText: GROUP_TEXT,
    bracketText: BRACKET,
    tieText: TIES,
    final: { day: '2026-11-28', venue: 'Estadio Centenario, Montevideo' },
    sources: ['https://en.wikipedia.org/wiki/2026_Copa_Libertadores_group_stage', 'https://en.wikipedia.org/wiki/2026_Copa_Libertadores_final_stages', 'https://en.wikipedia.org/wiki/2026_Copa_Libertadores_qualifying_stages'],
    qualLosersTo: 'conmebol.sudamericana',
    plain: {
      qualifying: [
        'There are 3 rounds before the groups.',
        'In each round two teams play each other twice: once at each team\'s ground.',
        'Add up the goals from both games. The team with more goals goes through.',
        'Same number of goals? No extra time: they take penalties straight away. A goal away from home counts the same as one at home.',
        'Round 1: 3 ties. The 3 winners go to round 2.',
        'Round 2: 8 ties. The 8 winners go to round 3.',
        'Round 3: 4 ties. The 4 winners go into the groups.',
        'The 4 teams that lose in round 3 are not out: they move to the Copa Sudamericana groups.',
        'Teams that lose in round 1 or round 2 are out.',
      ],
      groups: GROUPS_PLAIN,
      places: ['1st and 2nd: through to the round of 16.', '3rd: moves to the Copa Sudamericana, into its play-offs.', '4th: out.'],
    },
  },
  {
    slug: 'conmebol.sudamericana',
    qualifying: ['First Stage'],
    singleLeg: ['First Stage'],
    knockout: ['Knockout Round Playoffs', 'Round of 16', 'Quarterfinals', 'Semifinals', 'Final'],
    groupZones: [
      { place: 1, kind: 'lib', label: 'Round of 16' },
      { place: 2, kind: 'sula', label: 'Play-offs v a Libertadores 3rd (seeds 9–16 v 24–17; the runner-up hosts the 2nd leg)' },
    ],
    groupRules: GROUP_RULES,
    groupRulesText: GROUP_TEXT,
    bracketText: BRACKET,
    tieText: TIES,
    final: { day: '2026-11-21', venue: 'Estadio Metropolitano Roberto Meléndez, Barranquilla' },
    sources: ['https://en.wikipedia.org/wiki/2026_Copa_Sudamericana_group_stage', 'https://en.wikipedia.org/wiki/2026_Copa_Sudamericana_final_stages', 'https://en.wikipedia.org/wiki/2026_Copa_Sudamericana_first_stage'],
    plain: {
      qualifying: [
        'There is 1 round before the groups: 32 teams, 16 games.',
        'Each team plays just one game, against a team from its own country.',
        'More goals wins and goes through.',
        'A draw after 90 minutes? No extra time: they take penalties straight away.',
        'The 16 winners go into the groups. 12 teams are already there, and 4 more come from the Libertadores (the teams that lost its round 3).',
      ],
      groups: GROUPS_PLAIN,
      places: ['1st: through to the round of 16.', '2nd: the play-offs. Two games against a team that came 3rd in a Libertadores group. The winner goes to the round of 16.', '3rd and 4th: out.'],
    },
  },
];

// ---- 2027 (FK-143), researched 2026-12-24 from Wikipedia's 2027 pages ----
// Found: the qualifying rounds, the dates, the finals' days, the Sudamericana final's ground, the third-placed teams'
// move to the Sudamericana. Not found: how teams level on points in a group are split, whether the bracket is made as
// in 2026, the Libertadores final's ground. The group order below (2026's) is only what the table sorts by until then.

const NOT_KNOWN = { groupRulesText: [], bracketText: '', tieText: '' };
const [LIB_2026, SULA_2026] = CUPS as [CupConfig, CupConfig];

const LIB_2027: CupConfig = {
  ...LIB_2026, ...NOT_KNOWN,
  notKnown: 'groups',
  groupDraw: '2027-03-17',
  final: { day: '2027-11-27' },
  sources: ['https://en.wikipedia.org/wiki/2027_Copa_Libertadores', 'https://en.wikipedia.org/wiki/2027_Copa_Libertadores_qualifying_stages'],
  plain: {
    qualifying: [
      'There are 3 rounds before the groups.',
      'In each round two teams play each other twice: once at each team\'s ground.',
      'Add up the goals from both games. The team with more goals goes through.',
      'Same number of goals? No extra time: they take penalties straight away.',
      'Round 1: 3 ties. The 3 winners go to round 2.',
      'Round 2: 8 ties. The 8 winners go to round 3.',
      'Round 3: 4 ties. The 4 winners go into the groups.',
      'The 4 teams that lose in round 3 are not out: they move to the Copa Sudamericana groups.',
    ],
    groups: ['32 teams play in the groups.'],
    places: ['3rd: moves to the Copa Sudamericana, into its play-offs.'],
  },
};

const SULA_2027: CupConfig = {
  ...SULA_2026, ...NOT_KNOWN,
  notKnown: 'groups',
  singleLeg: [],
  groupDraw: '2027-03-17',
  final: { day: '2027-11-20', venue: 'Estadio Ramón Tahuichi Aguilera, Santa Cruz de la Sierra' },
  sources: ['https://en.wikipedia.org/wiki/2027_Copa_Sudamericana', 'https://en.wikipedia.org/wiki/2027_Copa_Sudamericana_first_stage'],
  plain: {
    qualifying: [
      'There is 1 round before the groups: 32 teams, 16 ties.',
      'New in 2027: two teams play each other twice, once at each team\'s ground. In 2026 it was just one game.',
      'Both teams are from the same country.',
      'Add up the goals from both games. The team with more goals goes through.',
      'Same number of goals? They take penalties.',
      'The 16 winners go into the groups. 4 more teams come from the Libertadores (the teams that lost its round 3).',
    ],
    groups: ['32 teams play in the groups.'],
    places: ['After the groups come the play-offs: the 8 teams that came 3rd in the Libertadores groups join there.'],
  },
};

/** The two cups as they are in `year`. A year nobody has researched yet has no rules, no final's day and no sources of
 * another year: the page says they are not written yet. */
export function cupsOf(year: number): CupConfig[] {
  if (year <= 2026) return CUPS;
  if (year === 2027) return [LIB_2027, SULA_2027];
  return [LIB_2027, SULA_2027].map((c) => ({
    ...c, notKnown: 'all', final: undefined, groupDraw: undefined, plain: { qualifying: [], groups: [], places: [] },
    sources: [`https://en.wikipedia.org/wiki/${year}_${c.slug === 'conmebol.libertadores' ? 'Copa_Libertadores' : 'Copa_Sudamericana'}`],
  }));
}
