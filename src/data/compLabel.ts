// FK-46: what a match's competition icon says on hover: the competition and where in it the match is. A league match:
// its round, worked out from the schedule (FK-43; ESPN gives none), with "~" where those rounds are a best guess
// ("Brasileirão · ~Round 35"). A cup or continental match: ESPN's stage in plain words and the leg ("Copa do Brasil ·
// Semi-final, 1st leg"). Pure; the rounds are worked out once per snapshot.

import { compInfo } from '../../config/competitions.ts';
import { APPROX_ROUNDS, idRounds, matchdays, type Matchdays } from './leagueRounds.ts';
import type { Match, Snapshot } from './snapshot.ts';

/** ESPN's stage names (plural, title case) as one tie's stage. Any other name is shown as ESPN gives it. */
const STAGES: Record<string, string> = {
  Final: 'Final',
  Finals: 'Final',
  Semifinals: 'Semi-final',
  Quarterfinals: 'Quarter-final',
  'Round of 16': 'Round of 16',
  'Round of 32': 'Round of 32',
  'Knockout Round Playoffs': 'Knockout play-off',
  'Playoff Round': 'Play-off round',
  Playoffs: 'Play-offs',
  'League Phase': 'League phase',
  'Group Stage': 'Group stage',
  'Regular Season': 'Regular season',
  'Qualifying Round': 'Qualifying round',
  'Preliminary Round': 'Preliminary round',
  'First Round': 'First round',
  'Second Round': 'Second round',
  'Third Round': 'Third round',
  'Fourth Round': 'Fourth round',
  'Fifth Round': 'Fifth round',
  'Sixth Round': 'Sixth round',
  'Seventh Round': 'Seventh round',
  'Eighth Round': 'Eighth round',
  'First Stage': 'First stage',
  'Second Stage': 'Second stage',
  'Third Stage': 'Third stage',
};

const LEG = ['', '1st', '2nd', '3rd'];

/** "Semi-final, 1st leg"; undefined when ESPN gives no stage. Parts after " - " are mapped one by one. */
export function stageText(r: string | undefined, leg?: number): string | undefined {
  if (!r) return leg ? `${LEG[leg] ?? `${leg}th`} leg` : undefined;
  const stage = r.split(' - ').map((p) => STAGES[p] ?? p).join(' – ');
  return leg ? `${stage}, ${LEG[leg] ?? `${leg}th`} leg` : stage;
}

const cache = new WeakMap<object, Map<string, Matchdays>>();

/** A league's rounds, worked out once per snapshot (also the Leagues tab's List, FK-144): the real ones when ESPN's ids
 * give them, else from the dates. The table after round N (matchdays.ts) always goes by the dates: a game brought
 * forward from a far round would make that round the table's latest. */
export function leagueDays(snap: Pick<Snapshot, 'matches' | 'tables'>, league: string): Matchdays {
  let byLeague = cache.get(snap);
  if (!byLeague) cache.set(snap, (byLeague = new Map()));
  let days = byLeague.get(league);
  if (!days) {
    // the league's members from its table, its matches among them (leagueTable.ts's leagueMatches, without the rules)
    const members = (snap.tables[league]?.[0]?.rows ?? []).map((r) => r.team);
    const inLeague = new Set(members);
    const matches = snap.matches.filter((x) => x.c === league && inLeague.has(x.h) && inLeague.has(x.a));
    days = idRounds(members, matches) ?? matchdays(members, matches);
    byLeague.set(league, days);
  }
  return days;
}

/** Whether league `league`'s rounds are a best guess (shown with "~"). */
export const approxRounds = (snap: Pick<Snapshot, 'matches' | 'tables'>, league: string): boolean => APPROX_ROUNDS.includes(league) && !leagueDays(snap, league).exact;

/** A league match's round (1-based) and whether that league's rounds are a best guess. */
export function leagueRound(snap: Pick<Snapshot, 'matches' | 'tables'>, m: Match): { n: number; approx: boolean } | undefined {
  if (compInfo(m.c).kind !== 'league') return undefined;
  const n = leagueDays(snap, m.c).roundOf.get(m.id);
  return n ? { n, approx: approxRounds(snap, m.c) } : undefined;
}

/** "Premier League · Round 12", "Brasileirão · ~Round 35", "Copa do Brasil · Semi-final, 1st leg", FK-134's
 * "Champions League · League phase, round 6" and "Libertadores · Group B, round 2", or just the name. */
export function compLabel(snap: Pick<Snapshot, 'matches' | 'tables'>, m: Match, name: string): string {
  const round = leagueRound(snap, m);
  const phase = round ? undefined : phaseRound(snap, m);
  const where = round ? `${round.approx ? '~' : ''}Round ${round.n}`
    : phase ? `${phase.group ?? stageText(m.r)}, round ${phase.n}` : stageText(m.r, m.leg);
  return where ? `${name} · ${where}` : name;
}

// FK-134: the round on a match's row, after the competition's name. A league: "R17" ("~R35" where the rounds are a best
// guess, FK-46). A cup: the stage in plain words and, for a two-game tie, which game ("Semi-final, game 1"). A league
// phase or a group: its matchday, worked out from the schedule like a league's ("League phase R6", "Group B R2").
// Each has a short form ("SF 1", "LP R6", "Gr B R2") for a list too narrow for the full text; the hover (compLabel)
// says it in words. Nothing when the data has no round: never a guess.

/** Short forms of the stage names stageText gives. Any other part is shortened to its words' first letters. */
const SHORT: Record<string, string> = {
  Final: 'Final',
  'Semi-final': 'SF',
  'Quarter-final': 'QF',
  'Round of 16': 'R16',
  'Round of 32': 'R32',
  'Knockout play-off': 'KPO',
  'Play-off round': 'PO',
  'Play-offs': 'PO',
  'League phase': 'LP',
  'Group stage': 'GS',
  'Regular season': 'RS',
  'Qualifying round': 'Qual',
  'Preliminary round': 'Prel',
  'First round': 'Rd 1',
  'Second round': 'Rd 2',
  'Third round': 'Rd 3',
  'Fourth round': 'Rd 4',
  'Fifth round': 'Rd 5',
  'Sixth round': 'Rd 6',
  'Seventh round': 'Rd 7',
  'Eighth round': 'Rd 8',
  'First stage': 'St 1',
  'Second stage': 'St 2',
  'Third stage': 'St 3',
};
const stagePart = (p: string) => STAGES[p] ?? p;
const shortPart = (p: string) => SHORT[p] ?? p.split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('');

/** Rounds played as a table: a matchday number is worked out for them. */
const TABLE_STAGES = new Set(['League Phase', 'Group Stage', 'Regular Season']);

const phaseCache = new WeakMap<object, Map<string, Map<string, number>>>();

/** A league-phase or group match's matchday (1-based) and its group's name when the stage has more than one table. */
export function phaseRound(snap: Pick<Snapshot, 'matches' | 'tables'>, m: Match): { n: number; group?: string } | undefined {
  if (!m.r || !TABLE_STAGES.has(m.r)) return undefined;
  const tables = snap.tables[m.c] ?? [];
  const table = tables.find((t) => t.rows.some((r) => r.team === m.h) && t.rows.some((r) => r.team === m.a));
  if (!table) return undefined;
  let byTable = phaseCache.get(snap);
  if (!byTable) phaseCache.set(snap, (byTable = new Map()));
  const key = `${m.c}|${m.r}|${table.name}`;
  let roundOf = byTable.get(key);
  if (!roundOf) {
    const members = table.rows.map((r) => r.team);
    const set = new Set(members);
    roundOf = matchdays(members, snap.matches.filter((x) => x.c === m.c && x.r === m.r && set.has(x.h) && set.has(x.a))).roundOf;
    byTable.set(key, roundOf);
  }
  const n = roundOf.get(m.id);
  return n ? { n, group: tables.length > 1 ? table.name : undefined } : undefined;
}

export interface RoundText {
  /** "R17", "Semi-final, game 1", "League phase R6", "Group B R2" */
  full: string;
  /** "R17", "SF 1", "LP R6", "Gr B R2" */
  short: string;
}

/** The round shown after a match's competition name; undefined when the data has none. */
export function roundText(snap: Pick<Snapshot, 'matches' | 'tables'>, m: Match): RoundText | undefined {
  const league = leagueRound(snap, m);
  if (league) {
    const t = `${league.approx ? '~' : ''}R${league.n}`;
    return { full: t, short: t };
  }
  if (!m.r) return undefined;
  const phase = phaseRound(snap, m);
  if (phase) {
    const stage = stagePart(m.r);
    if (phase.group) {
      const letter = phase.group.replace(/^Group\s+/i, '');
      return { full: `${phase.group} R${phase.n}`, short: `Gr ${letter} R${phase.n}` };
    }
    return { full: `${stage} R${phase.n}`, short: `${shortPart(stage)} R${phase.n}` };
  }
  const parts = m.r.split(' - ').map(stagePart);
  const full = parts.join(' – ');
  const short = parts.map(shortPart).join(' ');
  if (!m.leg) return { full, short };
  return { full: `${full}, game ${m.leg}`, short: `${short} ${m.leg}` };
}
