// FK-147: what the box beside a league table says about the teams whose rows are lit: how far apart they stand and the
// matches between them, or, for one team alone, its next games. Pure.

import { isPlayed } from './model.ts';
import type { Match } from './snapshot.ts';

export interface PickedRow {
  team: string;
  rank: number;
  pts: number;
  /** this team's points minus each picked team's, in the rows' order (0 at its own place) */
  gaps: number[];
}

/** The picked teams in the table's order, each with its points and its gap to every other picked one. */
export function pickedTable(rows: readonly { team: string; rank: number; pts: number }[], teams: readonly string[]): PickedRow[] {
  const mine = rows.filter((r) => teams.includes(r.team));
  return mine.map(({ team, rank, pts }) => ({ team, rank, pts, gaps: mine.map((o) => pts - o.pts) }));
}

/** Called off with no new day yet: its date in the data is the old one. */
export const isOff = (m: Match) => m.st === 'ppd' || m.st === 'abd' || m.st === 'susp';

/** Still to play, by kick-off; the ones with no new day last (their old date says nothing). */
const toCome = (matches: readonly Match[]) =>
  matches.filter((m) => !isPlayed(m) && m.st !== 'can').sort((a, b) => Number(isOff(a)) - Number(isOff(b)) || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));

/** The matches between any two of `teams`: the played ones and the ones to come, each in date order. */
export function meetings(matches: readonly Match[], teams: readonly string[]): { played: Match[]; toCome: Match[] } {
  const between = matches.filter((m) => teams.includes(m.h) && teams.includes(m.a));
  return { played: between.filter(isPlayed).sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0)), toCome: toCome(between) };
}

/** A team's next `n` games. */
export const nextGames = (matches: readonly Match[], team: string, n = 5): Match[] => toCome(matches.filter((m) => m.h === team || m.a === team)).slice(0, n);
