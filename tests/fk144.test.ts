// FK-144: Leagues › List: the round a league opens on, a postponed game in its own round, the rounds read from ESPN's ids.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { approxRounds, leagueDays } from '../src/data/compLabel';
import { idRounds, matchdays } from '../src/data/leagueRounds';
import { buildModel } from '../src/data/model';
import { openRound, playsToday, roundDays, roundOn, roundSpan, shownRound } from '../src/data/schedule';
import type { Match, Snapshot } from '../src/data/snapshot';

const real = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(real, 'America/Sao_Paulo');
const dayOf = (m: Match) => m.t.slice(0, 10);
const g = (id: string, day: string, h: string, a: string, st: Match['st'] = 'pre'): Match => ({ id, t: `2026-${day}T15:00Z`, c: 'eng.1', st, h, a });

// three rounds, Saturday and Sunday; round 1's B v D was moved to a Wednesday after round 2
const rounds = [
  [g('1', '08-01', 'A', 'C'), g('2', '08-02', 'E', 'F'), g('3', '08-12', 'B', 'D')],
  [g('4', '08-08', 'A', 'B'), g('5', '08-09', 'C', 'E'), g('6', '08-09', 'D', 'F')],
  [g('7', '08-15', 'A', 'D'), g('8', '08-15', 'B', 'E'), g('9', '08-16', 'C', 'F')],
];

describe('the round the List opens on', () => {
  it('mid-round: that round, from its first day to its last', () => {
    expect(['2026-08-01', '2026-08-02', '2026-08-08', '2026-08-09'].map((d) => roundOn(rounds, dayOf, d))).toEqual([1, 1, 2, 2]);
  });
  it('between rounds: the next one, also on the day of a game moved out of an old round', () => {
    expect(['2026-08-05', '2026-08-10', '2026-08-12'].map((d) => roundOn(rounds, dayOf, d))).toEqual([2, 3, 3]);
  });
  it('before the season the first, after it the last; no games: none', () => {
    expect([roundOn(rounds, dayOf, '2026-07-01'), roundOn(rounds, dayOf, '2026-09-01'), roundOn([], dayOf, '2026-09-01')]).toEqual([1, 3, 0]);
  });
  it('the recorded Premier League: round 11 on Nov 21 and in the break before it, 12 after it', () => {
    expect(['2026-11-14', '2026-11-21', '2026-11-24', '2027-08-01'].map((d) => openRound(model, 'eng.1', d))).toEqual([11, 11, 12, 38]);
    expect([shownRound(model, 'eng.1', 17, '2026-11-21'), shownRound(model, 'ger.1', 38, '2026-11-21')]).toEqual([17, 34]);
    expect([playsToday(model, 'eng.1', undefined, '2026-11-21'), playsToday(model, 'eng.1', 17, '2026-11-21')]).toEqual([true, false]);
  });
});

describe('a postponed game', () => {
  it('stays in its round, under its real day, marked as moved; the round keeps its own days', () => {
    const s = roundSpan(rounds[0]!, dayOf)!;
    expect([s.from, s.to, [...s.moved]]).toEqual(['2026-08-01', '2026-08-02', ['3']]);
    expect(roundDays(rounds[0]!, dayOf).map((d) => [d.day, d.list.map((m) => m.id)])).toEqual([['2026-08-01', ['1']], ['2026-08-02', ['2']], ['2026-08-12', ['3']]]);
  });
  it('the recorded LaLiga: the stopped game set for December 9 is in its own round, marked as moved', () => {
    const days = leagueDays(real, 'esp.1');
    const susp = real.matches.find((m) => m.c === 'esp.1' && m.st === 'susp')!;
    const n = days.roundOf.get(susp.id)!;
    expect(roundSpan(days.rounds[n - 1]!, model.dayOf)!.moved.has(susp.id)).toBe(true);
  });
});

describe("the real rounds, read from ESPN's game ids", () => {
  const league = (l: string) => { const t = real.tables[l]![0]!.rows.map((r) => r.team); return [t, real.matches.filter((m) => m.c === l)] as const; };
  it('LaLiga: 38 rounds of 10, each team once (by the dates it came out as 40), so no "~"', () => {
    const [t, ms] = league('esp.1');
    expect(matchdays(t, ms).rounds).toHaveLength(40);
    const r = idRounds(t, ms)!;
    expect(r.rounds.map((x) => x.length)).toEqual(Array(38).fill(10));
    for (const x of r.rounds) expect(new Set(x.flatMap((m) => [m.h, m.a])).size).toBe(20);
    expect(r.rounds[0]!.some((m) => m.t.startsWith('2026-08'))).toBe(true); // the ids run backwards: round 1 is still August
    expect(approxRounds(real, 'esp.1')).toBe(false);
  });
  it('ids that are not round by round (the Premier League, the 2026 Brasileirão) say nothing: the dates decide', () => {
    for (const l of ['eng.1', 'bra.1']) expect(idRounds(...league(l)), l).toBeUndefined();
    expect(approxRounds(real, 'bra.1')).toBe(true);
    expect(approxRounds(real, 'eng.1')).toBe(false);
  });
  it('where both work (Ligue 1) they agree', () => {
    const [t, ms] = league('fra.1');
    expect(idRounds(t, ms)!.roundOf).toEqual(matchdays(t, ms).roundOf);
  });
});
