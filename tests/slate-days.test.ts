// FK-95: which matches each Slate shows, the days a competition's Slate stops on, and where the new menu entry and
// the Slate views sit in the navigation. On the recorded fixture (São Paulo days).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import { compMatchDays, slateMatchesOn, stepDay } from '../src/data/slateDays';
import type { Snapshot } from '../src/data/snapshot';
import { cupHowOf, cupHowPage, cupHows, cupOf, LEAGUE_HOWS, leagueHowOf, leagueOf, leaguePage, schedulePage, WHERE, whereOf, whereTarget } from '../src/components/nav';
import { ALL_MATCHES, pageFromSearch, pagePart, pageSearch, stepPage } from '../src/components/page';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-21';
const open = (search: string) => pageFromSearch(search, today, model);

describe('stepDay: the nearest day with matches, never an empty one', () => {
  const days = ['2026-11-21', '2026-11-23', '2026-11-27'];
  it('forward and back from a day in the list, and from an empty day between two', () => {
    expect(stepDay(days, '2026-11-21', 1)).toBe('2026-11-23');
    expect(stepDay(days, '2026-11-23', 1)).toBe('2026-11-27');
    expect(stepDay(days, '2026-11-27', -1)).toBe('2026-11-23');
    expect(stepDay(days, '2026-11-25', 1)).toBe('2026-11-27');
    expect(stepDay(days, '2026-11-25', -1)).toBe('2026-11-23');
  });
  it('nothing before the first day or after the last', () => {
    expect(stepDay(days, '2026-11-21', -1)).toBeUndefined();
    expect(stepDay(days, '2026-11-27', 1)).toBeUndefined();
    expect(stepDay([], '2026-11-21', 1)).toBeUndefined();
  });
});

describe('the matches on each Slate', () => {
  it('"All matches": every followed club\'s match of the day, whatever the competition', () => {
    const all = slateMatchesOn(model, today);
    expect(all).toHaveLength(20);
    expect(new Set(all.map((m) => m.c)).size).toBeGreaterThan(1);
    expect(all.every((m) => model.followed.has(m.h) || model.followed.has(m.a))).toBe(true);
  });
  it("a league's Slate: only that league, every match of it (also the clubs that are not followed)", () => {
    const pl = slateMatchesOn(model, today, 'eng.1');
    expect(pl).toHaveLength(7);
    expect(pl.every((m) => m.c === 'eng.1')).toBe(true);
    const liga = slateMatchesOn(model, today, 'esp.1');
    expect(liga).toHaveLength(4);
    expect(liga.filter((m) => model.followed.has(m.h) || model.followed.has(m.a))).toHaveLength(2);
  });
  it("a cup's Slate on a day without a match of it is empty", () => {
    expect(slateMatchesOn(model, today, 'uefa.champions')).toEqual([]);
    expect(slateMatchesOn(model, '2026-11-24', 'uefa.champions')).toHaveLength(9);
  });
  it("a competition's days come in order, each with a match", () => {
    const days = compMatchDays(model, 'eng.1');
    expect(days).toEqual([...days].sort());
    expect(days.every((d) => slateMatchesOn(model, d, 'eng.1').length > 0)).toBe(true);
  });
});

describe("the arrows of a competition's Slate skip the empty days", () => {
  it('Premier League: Nov 23 → Nov 27 → back to Nov 23 (nothing on the 24th, 25th, 26th)', () => {
    const p = { ...open('?view=slate&comp=eng.1'), day: '2026-11-23' };
    const next = stepPage(p, 1, model);
    expect(next.day).toBe('2026-11-27');
    expect(stepPage(next, -1, model).day).toBe('2026-11-23');
  });
  it('Champions League: Nov 25 → Dec 8; from an empty day, the nearest day either side', () => {
    expect(stepPage({ ...open('?view=slate&comp=uefa.champions'), day: '2026-11-25' }, 1, model).day).toBe('2026-12-08');
    const empty = open('?view=slate&comp=uefa.champions'); // Nov 21: no match
    expect(stepPage(empty, 1, model).day).toBe('2026-11-24');
    expect(stepPage(empty, -1, model).day < today).toBe(true);
  });
  it("past the competition's last day the page stays as it is (the arrow is off)", () => {
    const last = { ...open('?view=slate&comp=eng.1'), day: compMatchDays(model, 'eng.1').at(-1)! };
    expect(stepPage(last, 1, model)).toBe(last);
  });
  it('"All matches" still steps one day at a time, empty days included', () => {
    expect(stepPage(open('?view=slate'), 1, model).day).toBe('2026-11-22');
  });
});

describe('where the Slates sit in the menu', () => {
  it('"All matches" is a place of its own, second in the menu, under that name', () => {
    expect(WHERE.map(([, label]) => label)).toEqual(['Today', 'All matches', 'Clubs', 'Leagues', 'Cups', 'Tools']);
    expect(ALL_MATCHES).toBe('All matches');
    expect(whereOf(open('?view=slate'))).toBe('all');
    expect(pagePart(open('?view=slate'), model)).toBe('All matches · Nov 21');
  });
  it('the tab opens the full Slate from any page: today, or the day already on screen in a day view', () => {
    for (const s of ['', '?view=clubs', '?view=table&league=eng.1', '?view=ucl', '?view=wc&year=2022', '?view=trailing', '?view=slate&comp=eng.1']) {
      const t = whereTarget(open(s), 'all', today);
      expect(pageSearch(t), s).toBe('?view=slate&date=2026-11-21');
    }
    expect(whereTarget({ ...open(''), day: '2026-11-25' }, 'all', today).day).toBe('2026-11-25');
    expect(whereTarget({ ...open('?view=slate&comp=eng.1'), day: '2026-11-28' }, 'all', today)).toMatchObject({ day: '2026-11-28', scomp: undefined });
    expect(whereTarget({ ...open('?view=table&league=eng.1'), day: '2026-11-28' }, 'all', today).day).toBe(today);
  });
  it('every league has a Slate among its views; it belongs to Leagues and keeps the league', () => {
    expect(LEAGUE_HOWS.map(([h]) => h)).toContain('slate');
    const p = leaguePage(open('?view=table&league=bra.1'), 'bra.1', 'slate', today);
    expect(pageSearch(p)).toBe('?view=slate&comp=bra.1&date=2026-11-21');
    expect([whereOf(p), leagueOf(p), leagueHowOf(p)]).toEqual(['leagues', 'bra.1', 'slate']);
    expect(pagePart(p, model)).toBe(`${model.comp('bra.1').name} Slate · Nov 21`);
    // another league picked: still its Slate; the calendar and the Slate share the day on screen
    expect(pageSearch(leaguePage({ ...p, day: '2026-11-29' }, 'eng.1', 'slate', today))).toBe('?view=slate&comp=eng.1&date=2026-11-29');
    expect(pageSearch(schedulePage({ ...p, day: '2026-11-29' }, 'bra.1', 'cal', today))).toBe('?view=league&comp=bra.1&date=2026-11-29');
  });
  it('every cup with matches in the app has a Slate (the World Cup page shows past editions: none)', () => {
    for (const cup of ['uefa.champions', 'conmebol.libertadores', 'eng.fa', 'bra.copa_do_brazil']) expect(cupHows(cup).map(([h]) => h), cup).toContain('slate');
    expect(cupHows('fifa.world').map(([h]) => h)).not.toContain('slate');
    const p = cupHowPage(open('?view=ucl'), 'uefa.champions', 'slate', today);
    expect(pageSearch(p)).toBe('?view=slate&comp=uefa.champions&date=2026-11-21');
    expect([whereOf(p), cupOf(p), cupHowOf(p)]).toEqual(['cups', 'uefa.champions', 'slate']);
    expect(cupHowOf(cupHowPage(p, 'eng.fa', 'slate', today))).toBe('slate');
    // the World Cup has no Slate: picking it from a cup's Slate lands on its first view
    expect(cupHowPage(p, 'fifa.world', 'slate', today).view).toBe('wc');
  });
});
