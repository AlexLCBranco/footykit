// FK-157: the Slate's big cards: how many columns, the free places of the last row, and the "This day" card's facts,
// checked against the matches themselves.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dayFacts } from '../src/data/dayCard';
import { buildModel, isOff } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { rivalryOf } from '../src/data/rivalry';
import { windowStreak } from '../src/data/windows';
import { slateCardsColumns, slateFreeCells } from '../src/slate/layout';

const model = buildModel(JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot, 'America/Sao_Paulo');
const DAY = model.byDay.get('2026-11-21')!;

describe('the grid', () => {
  it("three columns on the owner's screen, two with notes, never none", () => {
    expect([slateCardsColumns(1840, false), slateCardsColumns(1840, true), slateCardsColumns(100, false), slateCardsColumns(100, true)]).toEqual([3, 2, 1, 1]);
  });
  it('free places: 5, 8, 9 and 10 matches in 3 columns: 1, 1, 0, 2; none in one column or without matches', () => {
    expect([5, 8, 9, 10].map((n) => slateFreeCells(n, 3))).toEqual([1, 1, 0, 2]);
    expect([slateFreeCells(7, 1), slateFreeCells(0, 3)]).toEqual([0, 0]);
  });
});

describe('dayFacts', () => {
  it('counts the matches, the kick-offs and the competitions', () => {
    const f = dayFacts(model, DAY);
    expect(f.matches).toBe(20);
    expect([f.first, f.last]).toEqual([DAY[0]!.t, DAY.at(-1)!.t]);
    expect(f.comps[0]).toEqual({ comp: 'eng.1', n: 7 });
    for (const c of f.comps) expect(c.n).toBe(DAY.filter((m) => m.c === c.comp).length);
    expect(f.comps.map((c) => c.n)).toEqual(f.comps.map((c) => c.n).sort((a, b) => b - a));
  });
  it('old rivals and clubs without a rest are the ones the cards mark', () => {
    for (const day of ['2026-11-21', '2026-11-22', '2026-11-28', '2026-11-29'].map((d) => model.byDay.get(d)!)) {
      const f = dayFacts(model, day);
      expect(f.derbies.map((m) => m.id)).toEqual(day.filter((m) => !isOff(m) && rivalryOf(m)).map((m) => m.id));
      const busy = day.filter((m) => !isOff(m)).flatMap((m) => [m.h, m.a].filter((t) => (windowStreak(model, t, m) ?? 0) >= 3));
      expect(f.busy.map((b) => b.team).sort()).toEqual(busy.sort());
    }
  });
  it('a match called off, or without a time yet, is not a kick-off', () => {
    const [a, b, c] = DAY as [Match, Match, Match];
    const f = dayFacts(model, [{ ...a, st: 'ppd' }, { ...b, tbd: 1 }, c]);
    expect([f.matches, f.first, f.last]).toEqual([3, c.t, c.t]);
    expect(dayFacts(model, []).first).toBeUndefined();
  });
});
