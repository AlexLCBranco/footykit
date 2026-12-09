// FK-103: how a game square says whether the team played at home or away. The owner leans to the letter ("D") and
// wants to try the icon ("A") too (2026-12-09), so both are on a switch on the Slate's top line until he picks one;
// the other look and the switch then go (a later item). The words "vs" and "@" beside the squares are gone.

import { localPick } from './localPick.ts';

export type HaLook = 'letter' | 'icon';

/** The looks in the switch's order: the value, the button's word, what it does in plain words. */
export const HA_LOOKS: readonly (readonly [HaLook, string, string])[] = [
  ['letter', 'D · Letter', 'A small letter in the corner of each game square. H means the team played at home. A means it played away.'],
  ['icon', 'A · Icon', 'A tiny picture in the corner of each game square. A house means the team played at home. A plane means it played away.'],
];
export const HA_LOOK_KEY = 'fk:homeaway:v1';

const pick = localPick<HaLook>(HA_LOOK_KEY, HA_LOOKS.map(([k]) => k), 'letter');
export const setHaLook = pick.set;
export const useHaLook = pick.use;

/** The words a hover uses for the place ("won 2-1 at home to Corinthians", "next away at Grêmio"). */
export const haWords = (home: boolean) => (home ? 'at home to' : 'away at');
