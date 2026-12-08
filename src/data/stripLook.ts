// FK-93: how a played square on the Slate's last / next games strip shows its result. The owner is comparing two
// looks live (2026-12-08; the one he drops is deleted after), picked on the Slate's header line and kept in this
// browser once picked:
//   pill:  the square as it always was (badge, competition border), and under it a solid green / grey / red pill
//          with the score in dark numbers ("C" in the drawings)
//   score: a taller square, the score under the badge in green / grey / red numbers ("E", the first version's look)
// The border is never used for the result: it says the competition (FK-86).

import { localPick } from './localPick.ts';
import type { StripGame } from './strip.ts';

export type StripLook = 'pill' | 'score';

/** The looks in the switch's order: the value, the button's word, what it does in plain words. */
export const STRIP_LOOKS: readonly (readonly [StripLook, string, string])[] = [
  ['pill', 'C · Pill', 'The score sits on a small coloured pill under the badge. Green is a win, grey is a draw, red is a defeat.'],
  ['score', 'E · Score', 'The score sits under the badge in coloured numbers. Green is a win, grey is a draw, red is a defeat.'],
];
export const DEFAULT_STRIP_LOOK: StripLook = 'pill';
/** v2: the first version's key held looks that are gone ("bar", "tint"). */
export const STRIP_LOOK_KEY = 'fk:strip-result:v2';

const pick = localPick<StripLook>(STRIP_LOOK_KEY, STRIP_LOOKS.map(([k]) => k), DEFAULT_STRIP_LOOK);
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
