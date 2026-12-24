// FK-128: the "Rules" box. Every competition footykit shows answers one fixed list of questions, in the same order
// everywhere, one line per answer, in words a 5-year-old reads once (CLAUDE.md). Rules belong to an edition (a season,
// a World Cup year), because they change. The researched facts are in config/rules.ts, each edition with its sources and
// the day they were checked; a line the sources did not confirm is marked `unsure` and shown grey as "not confirmed".
// Where a simulator already holds a rule (which cup rounds are two games, the Libertadores' qualifying rounds, the
// Champions League's play-off pairs, the World Cup's group rules and best thirds), the line is built here from that same
// data, so the text and the simulator can never disagree (tests/rules.test.ts checks each one).

import { CUPS, cupsOf } from '../../config/conmebol.ts';
import { DOMESTIC_CUPS, domesticCup } from '../../config/domesticCups.ts';
import { LEAGUES, type LeagueZone } from '../../config/leagues.ts';
import { RELEGATION } from '../../config/relegation.ts';
import { RULES, type RuleLine, type RulesEntry } from '../../config/rules.ts';
import type { LeagueSlug } from '../../config/season.ts';
import { UCL_ZONES } from '../../config/ucl.ts';
import { LP_SPECS, lpSpec } from './lpComps.ts';
import { PLAIN_TIEBREAK } from './relegationRules.ts';
import { ordinal } from './tags.ts';
import { THIRDS_THROUGH, WC_RULES } from './worldcup.ts';

/** The questions, in the order every box asks them. */
export const RULE_QUESTIONS = ['shape', 'rounds', 'level', 'away', 'tiebreak', 'places', 'draw', 'unusual'] as const;
export type RuleQ = (typeof RULE_QUESTIONS)[number];
export const RULE_HEADINGS: Record<RuleQ, string> = {
  shape: 'How it works',
  rounds: 'The rounds',
  level: 'Level at the end of a game?',
  away: 'Away goals',
  tiebreak: 'Same points in a table?',
  places: 'What each place gets',
  draw: 'Who plays who',
  unusual: 'Special this time',
};

export interface CompRules {
  comp: string;
  edition: string;
  lines: Partial<Record<RuleQ, RuleLine[]>>;
  sources: string[];
  checked: string;
}

const WC = 'fifa.world';

const say = (text: string): RuleLine => ({ text });
const places = (from: number, to: number) => (from === to ? ordinal(from) : `${ordinal(from)} to ${ordinal(to)}`);

/** A league's size: its last relegation place is its last place. */
export const leagueSize = (l: LeagueSlug) => Math.max(...LEAGUES[l].zones.map((z) => z.to));

const ZONE_WORDS: Record<LeagueZone['kind'], string> = {
  ucl: 'play in the Champions League next season',
  uclq: 'play in the Champions League qualifying rounds next season (one more round to win to get in)',
  uel: 'play in the Europa League next season',
  uecl: 'play in the Conference League qualifying play-off next season (one more round to win to get in)',
  lib: 'play in the Copa Libertadores groups next year',
  libq: 'play in the Copa Libertadores qualifying rounds next year (rounds to win before the groups)',
  sula: 'play in the Copa Sudamericana next year',
  relpo: 'plays 2 more games against a team from the league below to stay up',
  rel: 'go down to the league below',
};

const plainMaybe = (m: string) => m
  .replace(/^Champions League if England \/ Italy \/ Spain \/ Germany earns a European Performance Spot$/, 'get a Champions League place: UEFA gives one more place to the 2 countries whose clubs do best in Europe this season')
  .replace(/^if the (.+) winners finish in the top 5, 6th goes to the Europa League$/, 'get a Europa League place: when the $1 winners already finish in the top 5')
  .replace(/^if the (.+) winners finish in the top 6, the Conference League place passes to 7th$/, 'get a Conference League place: when the $1 winners already finish in the top 6');

function leagueLines(l: LeagueSlug): CompRules['lines'] {
  const n = leagueSize(l), rule = LEAGUES[l];
  const tiebreak = rule.tiebreakText.map((t) => PLAIN_TIEBREAK[t]).filter((t): t is string => !!t).map(say);
  const placeLines = rule.zones.map((z) => say(`${places(z.from, z.to)}: ${z.to - z.from ? ZONE_WORDS[z.kind] : ZONE_WORDS[z.kind].replace(/^play /, 'plays ').replace(/^go down/, 'goes down')}.`));
  const r = RELEGATION[l];
  for (const z of rule.zones) if (z.maybe) placeLines.push(say(`${places(z.from, z.to)} can also ${plainMaybe(z.maybe)}.`));
  return {
    shape: [
      say(`A league: ${n} teams, no knockout games.`),
      say(`Each team plays every other team twice: once at home, once away. That is ${2 * (n - 1)} games each.`),
      say('A win gives 3 points. A draw gives 1 point. A defeat gives 0.'),
      say(`The team with the most points after the last game is the champion. The bottom ${r.direct} go down.`),
    ],
    tiebreak: [say('More points is higher.'), ...tiebreak],
    places: placeLines,
  };
}

/** 2 when every ESPN round of the line is in the cup's two-game list, else 1 (tests check a line never mixes them). */
export const cupRoundLegs = (twoLeg: string[], espn: string[] = []) => (espn.length && espn.every((x) => x !== 'Final' && twoLeg.includes(x)) ? 2 : 1);

function domesticCupRounds(comp: string, e: RulesEntry, year: number): RuleLine[] {
  const cup = domesticCup(comp, year)!;
  return (e.cupRounds ?? []).map((r) => {
    // the same list the bracket and the simulator use for how many games a round has (src/data/cups.ts cupRounds)
    const legs = cupRoundLegs(cup.twoLeg, r.espn);
    const games = legs === 2 ? '2 games, one at each club\'s ground.' : '1 game.';
    return { text: `${r.name}: ${games}${r.home ? ` ${r.home}` : ''}`, ...(r.unsure ? { unsure: true as const } : {}) };
  });
}

const UCL_ZONE_WORDS: Record<(typeof UCL_ZONES)[number]['id'], string> = {
  'r16': 'straight to the round of 16',
  'po-seeded': 'the play-offs, and the second game at home',
  'po-unseeded': 'the play-offs, and the second game away',
  'out': 'out. No place in the Europa League either',
};
/** config/ucl.ts UCL_TIEBREAKERS (the order the table applies) in plain words; a test fails on a line without one. */
export const UCL_PLAIN_TIEBREAK: Record<string, string> = {
  'goal difference': 'Better goal difference (goals scored minus goals let in).',
  'goals scored': 'More goals scored.',
  'away goals scored': 'More goals scored away from home.',
  'wins': 'More wins.',
  'away wins': 'More wins away from home.',
  'points of league-phase opponents (together)': 'The points of the 8 clubs it played, added up: more is higher.',
  'goal difference of league-phase opponents (together)': 'The goal difference of the 8 clubs it played, added up.',
  'goals scored by league-phase opponents (together)': 'The goals scored by the 8 clubs it played, added up.',
  'fewer disciplinary points (yellow 1, red 3, two yellows 3)': 'Fewer cards: a yellow card counts 1, a red card 3.',
  'club coefficient': "UEFA's club ranking from the last 5 seasons.",
};
/** FK-136 / FK-137: the Europa and Conference Leagues' lines come from their own config (src/data/lpComps.ts). */
export function uclLines(comp = 'uefa.champions'): CompRules['lines'] {
  const spec = lpSpec(comp);
  // the Champions League's out places say there is no Europa League place either; the other two drop into nothing
  const words = (id: (typeof UCL_ZONES)[number]['id']) => (id === 'out' && comp !== 'uefa.champions' ? 'out. No place in another competition either' : UCL_ZONE_WORDS[id]);
  return {
    tiebreak: [say('More points is higher. Same points? Then, in this order:'), ...spec.tiebreakers.map((x, i) => say(`${i + 1}. ${comp === 'uefa.champions' ? UCL_PLAIN_TIEBREAK[x] ?? x : (UCL_PLAIN_TIEBREAK[x] ?? x).replace('the 8 clubs it played', 'all the clubs it played')}`))],
    places: spec.zones.map((z) => say(`${places(z.from, z.to)}: ${words(z.id)}.`)),
    draw: uclPairLines(comp),
  };
}

/** A league-phase competition's play-off pairs and round-of-16 places, from the list its simulator uses. */
export function uclPairLines(comp = 'uefa.champions'): RuleLine[] {
  return [
    ...lpSpec(comp).pairs.map((p) => say(`Play-offs: ${ordinal(p.seeded[0])} or ${ordinal(p.seeded[1])} plays ${ordinal(p.unseeded[0])} or ${ordinal(p.unseeded[1])}. The winner meets ${ordinal(p.r16[0])} or ${ordinal(p.r16[1])} in the round of 16.`)),
  ];
}

function conmebolLines(comp: string, year: number): CompRules['lines'] {
  const cfg = cupsOf(year).find((c) => c.slug === comp)!;
  return {
    rounds: [...cfg.plain.qualifying.map(say)],
    tiebreak: cfg.plain.groups.map(say),
    places: cfg.plain.places.map(say),
  };
}

/** The World Cup's group order and best thirds, from the rules its simulator ranks with. */
export function wcLines(year: number): CompRules['lines'] {
  const r = year >= 2026 ? WC_RULES['2026']! : WC_RULES['1998-2022']!;
  const plain: Record<string, string> = {
    'Points (3 a win, 1 a draw)': 'More points is higher. A win gives 3 points, a draw 1, a defeat 0.',
    'Points in the matches between the teams level': 'Level on points? Look only at the games between the level teams. More points in those games is higher.',
    'Goal difference in those matches': 'Still level? Better goal difference in those games (goals scored minus goals let in).',
    'Goals scored in those matches (a–c again for teams still level)': 'Still level? More goals scored in those games. If only some teams are now apart, do these three steps again for the ones still level.',
    'Goals scored in those matches': 'Still level? More goals scored in those games.',
    'Goal difference in all group matches': 'Still level? Better goal difference in all 3 group games.',
    'Goals scored in all group matches': 'Still level? More goals scored in all 3 group games.',
    'Fair play, then the FIFA ranking (not in the data: a shared place)': 'Still level? Fewer yellow and red cards, then the better FIFA world ranking. footykit has no card counts, so those teams share a place.',
    'Fair play, then drawing of lots (not in the data: a shared place)': 'Still level? Fewer yellow and red cards, then a name picked by luck. footykit has no card counts, so those teams share a place.',
  };
  return {
    tiebreak: r.text.map((t) => say(plain[t] ?? t)),
    ...(year >= 2026 ? { places: [say('1st and 2nd in each group: through to the round of 32.'), say(`3rd: the ${THIRDS_THROUGH} best 3rd-placed teams of the 12 groups also go through. They are compared by points, then goal difference, then goals scored, then fewer cards, then FIFA's world ranking.`), say('4th: out.')] } : {}),
  };
}

/** The rules of `comp`'s `edition`, or undefined when they are not written yet. */
export function compRules(comp: string, edition: string): CompRules | undefined {
  const e = RULES[`${comp}@${edition}`];
  if (!e) return undefined;
  const built: CompRules['lines'] =
    comp in LEAGUES ? leagueLines(comp as LeagueSlug)
    : LP_SPECS.some((s) => s.slug === comp) ? uclLines(comp)
    : CUPS.some((c) => c.slug === comp) ? conmebolLines(comp, Number(edition))
    : comp === WC ? wcLines(Number(edition))
    : DOMESTIC_CUPS.some((c) => c.slug === comp) ? { rounds: domesticCupRounds(comp, e, Number(edition.slice(0, 4))) }
    : {};
  const lines: CompRules['lines'] = {};
  for (const q of RULE_QUESTIONS) {
    // what is built from shared data first, then the config's own lines for the same question
    const all = [...(built[q] ?? []), ...(e.lines[q] ?? [])];
    if (all.length) lines[q] = all;
  }
  return { comp, edition, lines, sources: e.sources, checked: e.checked };
}

/** Every line of a box, in order (tests, and the box's "not confirmed" count). */
export const allLines = (r: CompRules) => RULE_QUESTIONS.flatMap((q) => r.lines[q] ?? []);
