// FK-93: what a played square on the Slate's last / next games strip says. The owner picked the look on 2026-12-08
// ("score tab": a solid green / grey / red tab along the square's bottom with the score in dark numbers on it, the
// badge above on plain grey); the three looks tried before it and their switch are gone. The border is never used
// for the result: it says the competition (FK-86).

import type { StripGame } from './strip.ts';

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
