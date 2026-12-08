// FK-93: how a played square on the Slate's last / next games strip shows its result. Three looks the owner is
// choosing between (the two he drops are deleted in a follow-up), kept in this browser once picked.
//   score: the score under the crest, in green / grey / red
//   bar:   a thin green / grey / red bar along the square's bottom edge; the score is in the hover
//   tint:  the square filled green / grey / red, the score under the crest
// The border is never used: it says the competition (FK-86).

import { localPick } from './localPick.ts';
import type { StripGame } from './strip.ts';

export type StripLook = 'score' | 'bar' | 'tint';

/** The looks in the switch's order: the value, the button's word, what it does in plain words. */
export const STRIP_LOOKS: readonly (readonly [StripLook, string, string])[] = [
  ['score', 'Score', 'The score sits under the badge. Green is a win, grey is a draw, red is a defeat.'],
  ['bar', 'Bar', 'A thin line under the badge. Green is a win, grey is a draw, red is a defeat. Point at a square to see the score.'],
  ['tint', 'Colour', 'The whole square is coloured. Green is a win, grey is a draw, red is a defeat. The score sits under the badge.'],
];
export const DEFAULT_STRIP_LOOK: StripLook = 'score';
export const STRIP_LOOK_KEY = 'fk:strip-result:v1';

const pick = localPick<StripLook>(STRIP_LOOK_KEY, STRIP_LOOKS.map(([k]) => k), DEFAULT_STRIP_LOOK);
/** The look last picked (saved only when picked: no default is ever written). */
export const savedStripLook = pick.saved;
export const setStripLook = pick.set;
/** The look every strip on the page draws with; a pick re-draws them all at once. */
export const useStripLook = pick.use;

const WORD = { W: 'won', D: 'drew', L: 'lost' } as const;

/** What a played square says: the letter, the score (the team's own goals first, home or away), and the same in plain
 * words for the hover ("won 2-1"). A shootout does not change the result (the match ended level, as on the form line
 * and the streak): the words add who won it ("drew 1-1, then won 4-3 on penalties"). Undefined for a match to come. */
export function squareResult(g: StripGame): { r: 'W' | 'D' | 'L'; score: string; words: string } | undefined {
  if (!g.r || g.gf === undefined || g.ga === undefined) return undefined;
  const score = `${g.gf}-${g.ga}`;
  const pens = g.pens && g.pens[0] !== g.pens[1] ? `, then ${g.pens[0] > g.pens[1] ? 'won' : 'lost'} ${Math.max(...g.pens)}-${Math.min(...g.pens)} on penalties` : '';
  return { r: g.r, score, words: `${WORD[g.r]} ${score}${pens}` };
}
