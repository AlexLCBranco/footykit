// FK-82 (calendarkit CK-27 / CK-26): what a match's competition icon shows under its label on hover — the table the
// match counts in (a league, a league phase, a cup group: ESPN's table, the Quick standings layout) or the knockout tie
// it belongs to (both legs, the score over the legs, who is through). Nothing when the data has neither (a state
// championship's first phase has no table in the snapshot): never a guess. Pure.

import { compInfo } from '../../config/competitions.ts';
import { stageTies, type CupTie } from './cups.ts';
import type { Match, Snapshot, Table } from './snapshot.ts';

/** What the League view outlines after a click on the icon: the two teams' rows, or their tie. */
export interface LvMark { kind: 'rows' | 'tie'; teams: [string, string] }

export type CompContext =
  | { kind: 'table'; table: Table; /** more than one table in the competition (groups): the table's name is shown */ grouped: boolean }
  | { kind: 'tie'; tie: CupTie; /** legs the tie has in all, played or not */ legs: 1 | 2 };

/** Rounds played as a table (every team against the others of its league, phase or group). */
const TABLE_ROUNDS = new Set(['League Phase', 'Group Stage', 'Regular Season']);
/** A round's last part that makes it a knockout in any competition ("Playoffs - Semifinals", "Taça Rio - Final"). */
const KO_WORDS = new Set(['Final', 'Finals', 'Semifinals', 'Quarterfinals', 'Round of 16', 'Round of 32', 'Knockout Round Playoffs', 'Playoff Round', 'Playoffs']);

export function compContext(snap: Pick<Snapshot, 'matches' | 'tables'>, m: Match): CompContext | undefined {
  const info = compInfo(m.c);
  if (info.kind === 'league' || (m.r && TABLE_ROUNDS.has(m.r))) {
    const tables = snap.tables[m.c] ?? [];
    const table = tables.find((t) => t.rows.some((r) => r.team === m.h) && t.rows.some((r) => r.team === m.a));
    return table ? { kind: 'table', table, grouped: tables.length > 1 } : undefined;
  }
  const last = m.r?.split(' - ').pop();
  // a cup, a continental competition or a super cup plays every round outside a table as ties; a state championship
  // only its knockout rounds (its first phases are groups or a league)
  const knockout = info.kind === 'cup' || info.kind === 'continental' || info.kind === 'super' ? true : !!last && KO_WORDS.has(last);
  if (!knockout) return undefined;
  const pair = [m.h, m.a].sort().join('-');
  const legsOf = snap.matches.filter((x) => x.c === m.c && x.r === m.r && x.st !== 'can' && [x.h, x.a].sort().join('-') === pair);
  const legs: 1 | 2 = legsOf.length > 1 || m.leg ? 2 : 1;
  // stageTies groups by round name; matches without one (a super cup) share an empty one
  const tie = stageTies(legsOf.map((x) => ({ ...x, r: x.r ?? '' })), m.r ?? '', legs)[0];
  return tie && { kind: 'tie', tie: { ...tie, legs: legsOf.filter((x) => tie.legs.some((y) => y.id === x.id)) }, legs };
}

/** The League view's outline for a match: its two teams' rows when it counts in a table, else their tie. */
export function markFor(snap: Pick<Snapshot, 'matches' | 'tables'>, m: Match): LvMark | undefined {
  const ctx = compContext(snap, m);
  return ctx && { kind: ctx.kind === 'table' ? 'rows' : 'tie', teams: [m.h, m.a] };
}

export const rowMarked = (mark: LvMark | undefined, team: string) => mark?.kind === 'rows' && mark.teams.includes(team);
export const tieMarked = (mark: LvMark | undefined, a: string, b: string) => mark?.kind === 'tie' && mark.teams.includes(a) && mark.teams.includes(b);
