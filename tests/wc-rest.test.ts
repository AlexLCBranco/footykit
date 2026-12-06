// FK-83: each team's rest and travel before a World Cup knockout match. The 2026 values below were checked by hand:
// the previous match read from public/worldcup/2026.json, the km against the published great-circle distance between
// the two cities (e.g. Atlanta → Mexico City about 2,150 km, Kansas City → Vancouver about 2,520 km).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appearances, hasRestData, prepFor, realAppearances, restText, tiePreps } from '../src/data/wcRest';
import type { WcVenues } from '../src/data/wcVenues';
import type { WcEdition, WcMatch } from '../src/data/worldcup';

const DIR = join(import.meta.dirname, '..', 'public', 'worldcup');
const ed = JSON.parse(readFileSync(join(DIR, '2026.json'), 'utf8')) as WcEdition;
const venues = JSON.parse(readFileSync(join(DIR, '2026-venues.json'), 'utf8')) as WcVenues;
const match = (n: number) => ed.matches.find((m) => m.n === n)!;
const tie = (n: number) => { const m = match(n); return tiePreps(realAppearances(ed), venues, m, [m.h, m.a]); };

describe('2026 knockout: rest and travel, checked by hand', () => {
  // [match, home: previous match, days, km (about), away: previous match, days, km (about), better rested side]
  const cases: [number, number, number, number, number, number, number, 0 | 1 | undefined][] = [
    // Round of 16, Philadelphia: Paraguay from Foxborough (29 Jun), France from East Rutherford (30 Jun)
    [89, 74, 5, 408, 77, 4, 137, 0],
    // Round of 16, Mexico City: Mexico stayed at the Azteca (30 Jun), England from Atlanta (1 Jul)
    [92, 79, 5, 0, 80, 4, 2171, 0],
    // Round of 16, Arlington: Portugal from Toronto, Spain from Inglewood, both on 2 Jul: level
    [93, 83, 4, 1955, 84, 4, 1974, undefined],
    // Round of 16, Seattle: USA from Santa Clara, Belgium stayed in Seattle, both on 1 Jul: level
    [94, 81, 5, 1134, 82, 5, 0, undefined],
    // Quarter-final, Kansas City: Argentina from Atlanta, Switzerland from Vancouver, both on 7 Jul
    [100, 95, 4, 1076, 96, 4, 2530, undefined],
    // Final, East Rutherford: Spain from its semi on 14 Jul, Argentina from its semi on 15 Jul
    [104, 101, 5, 2229, 102, 4, 1203, 0],
  ];
  it.each(cases)('match %i', (n, hPrev, hDays, hKm, aPrev, aDays, aKm, more) => {
    const t = tie(n);
    const [h, a] = t.preps;
    expect([h!.prev.n, h!.days, a!.prev.n, a!.days]).toEqual([hPrev, hDays, aPrev, aDays]);
    // the hand values are rounded great-circle distances: allow 2%
    for (const [got, want] of [[h!.km!, hKm], [a!.km!, aKm]] as const) {
      if (want === 0) expect(got).toBe(0);
      else expect(Math.abs(got - want) / want).toBeLessThan(0.02);
    }
    expect(t.more?.side).toBe(more);
    if (more !== undefined) expect(t.more!.days).toBe(Math.abs(hDays - aDays));
  });

  it('every knockout match has both teams’ rest and travel', () => {
    for (const m of ed.matches.filter((x) => !x.group)) {
      const t = tie(m.n);
      expect(t.preps.every((p) => p && p.days >= 1 && p.km !== undefined), `match ${m.n}`).toBe(true);
    }
  });
});

describe('rules', () => {
  it('an edition without stadium data gets nothing', () => {
    expect(hasRestData(undefined)).toBe(false);
    expect(hasRestData({ stadiums: {}, matches: {}, weatherSource: '' })).toBe(false);
    expect(hasRestData(venues)).toBe(true);
  });
  it('"more rest" only for a full day or more; level days mark no one', () => {
    const m = (n: number, date: string, h: string, a: string, city = 'Seattle'): WcMatch => ({ n, stage: 'x', date, city, h, a, s: [0, 0] });
    const apps = appearances({ matches: [m(1, '2026-07-01', 'AAA', 'X'), m(2, '2026-07-01', 'BBB', 'Y'), m(3, '2026-07-03', 'CCC', 'Z')] });
    const at = m(9, '2026-07-05', 'AAA', 'BBB');
    expect(tiePreps(apps, venues, at, ['AAA', 'BBB']).more).toBeUndefined();
    expect(tiePreps(apps, venues, at, ['AAA', 'CCC']).more).toEqual({ side: 0, days: 2 });
    expect(tiePreps(apps, venues, at, ['CCC', 'AAA']).more).toEqual({ side: 1, days: 2 });
    // a team with no earlier match, or no team yet: nothing
    expect(prepFor(apps, venues, 'NEW', at)).toBeUndefined();
    expect(prepFor(apps, venues, undefined, at)).toBeUndefined();
  });
  it('an unknown stadium leaves the km off, never guessed', () => {
    const apps = appearances({ matches: [{ n: 1, stage: 'x', date: '2026-07-01', city: 'Nowhere', h: 'AAA', a: 'X', s: [0, 0] }] });
    const p = prepFor(apps, venues, 'AAA', { n: 2, stage: 'x', date: '2026-07-04', city: 'Seattle', h: 'AAA', a: 'B', s: [0, 0] })!;
    expect(p.days).toBe(3);
    expect(p.km).toBeUndefined();
  });
  it('the simulator: the knockout teams as picked, the group matches as scheduled', () => {
    // Spain sent to match 89 instead of Paraguay: its previous match is its own round of 32 (84, 2 Jul, Inglewood)
    const ko = ed.matches.filter((x) => !x.group).map((x) => ({ m: x, h: x.n === 89 ? 'ESP' : x.h, a: x.a }));
    const apps = appearances(ed, ko);
    const p = prepFor(apps, venues, 'ESP', match(89))!;
    expect([p.prev.n, p.days]).toEqual([84, 2]);
    // the group matches stay: before the round of 32 the previous match is the last group match
    const g = prepFor(appearances(ed, []), venues, 'MEX', match(79))!;
    expect(g.prev.group).toBe('Group A');
  });
  it('plain words', () => {
    expect(restText(1)).toBe("1 day's rest");
    expect(restText(4)).toBe("4 days' rest");
  });
});
