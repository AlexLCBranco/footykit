// FK-94: the place a Slate card shows beside a team, in each position of the "Place" switch: a league match, a
// Champions League league-phase match, a cup group, a knockout match, a team with no table. On the recorded snapshot.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import { matchPlace, PLACE_MODES, placeTip } from '../src/data/position';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'UTC');
const match = (id: string) => snap.matches.find((m) => m.id === id)!;
const name = (c: string) => model.comp(c).name;
const rankIn = (comp: string, team: string) => snap.tables[comp]!.flatMap((t) => t.rows).find((r) => r.team === team)!.rank;
const ARSENAL = '359', PALMEIRAS = '2029';

describe('matchPlace (FK-94)', () => {
  it('a league match: the home league place in both positions, never marked as another competition', () => {
    const m = snap.matches.find((x) => x.c === 'eng.1' && (x.h === ARSENAL || x.a === ARSENAL))!;
    for (const how of ['comp', 'home'] as const) {
      const p = matchPlace(model, m, ARSENAL, how)!;
      expect(p).toMatchObject({ shown: { rank: 1, teams: 20, comp: 'eng.1' }, from: 'home', knockout: false });
      expect(p.comp).toBeUndefined();
      expect(placeTip('Arsenal', p, name)).toBe('Arsenal: 1st in the Premier League');
    }
  });
  it('a Champions League league-phase match: its place in that table, or the home league place', () => {
    const m = match('401915295'); // Arsenal v Borussia Dortmund, matchday 5
    const ucl = rankIn('uefa.champions', ARSENAL);
    expect(ucl).not.toBe(1);
    const inComp = matchPlace(model, m, ARSENAL, 'comp')!;
    expect(inComp).toMatchObject({ shown: { rank: ucl, teams: 36, comp: 'uefa.champions' }, from: 'comp', home: { rank: 1, comp: 'eng.1' } });
    expect(placeTip('Arsenal', inComp, name)).toBe(`Arsenal: 1st in the Premier League · ${ucl}rd in the Champions League\nThe number here is its place in the Champions League.`);
    const atHome = matchPlace(model, m, ARSENAL, 'home')!;
    expect(atHome).toMatchObject({ shown: { rank: 1, comp: 'eng.1' }, from: 'home', comp: { rank: ucl } });
    // the hover always says both, and which one the number is
    expect(placeTip('Arsenal', atHome, name)).toBe(`Arsenal: 1st in the Premier League · ${ucl}rd in the Champions League\nThe number here is its place in the Premier League.`);
  });
  it('a club with no home league table: its Champions League place, and nothing under "home league"', () => {
    const m = match('401915378'); // Sabah FK v Barcelona
    const p = matchPlace(model, m, m.h, 'comp')!;
    expect(p).toMatchObject({ shown: { rank: rankIn('uefa.champions', m.h), comp: 'uefa.champions' }, from: 'comp' });
    expect(p.home).toBeUndefined();
    expect(placeTip('Sabah FK', p, name)).toBe(`Sabah FK: ${p.shown.rank}${['th', 'st', 'nd', 'rd'][p.shown.rank % 10 < 4 && (p.shown.rank % 100 < 11 || p.shown.rank % 100 > 13) ? p.shown.rank % 10 : 0]} in the Champions League`);
    expect(matchPlace(model, m, m.h, 'home')).toBeUndefined();
  });
  it('a cup group match: the place in the team\'s own group, named', () => {
    const m = snap.matches.filter((x) => x.c === 'conmebol.libertadores' && x.r === 'Group Stage').pop()!;
    const p = matchPlace(model, m, m.h, 'comp')!;
    expect(p.from).toBe('comp');
    expect(p.shown).toMatchObject({ comp: 'conmebol.libertadores', teams: 4, rank: rankIn('conmebol.libertadores', m.h) });
    expect(p.shown.group).toMatch(/^Group [A-H]$/);
    expect(placeTip('X', p, name)).toContain(` in ${p.shown.group} of the Libertadores`);
  });
  it('a knockout match has no table: the home league place, and the hover says why', () => {
    const m = snap.matches.find((x) => x.c === 'conmebol.libertadores' && x.r === 'Final')!;
    const p = matchPlace(model, m, PALMEIRAS, 'comp')!;
    expect(p).toMatchObject({ shown: { comp: 'bra.1', rank: rankIn('bra.1', PALMEIRAS) }, from: 'home', knockout: true });
    expect(p.comp).toBeUndefined();
    expect(placeTip('Palmeiras', p, name)).toMatch(/^Palmeiras: \d+(st|nd|rd|th) in the Brasileirão\nThis is a knockout match\. A knockout match has no table, so the number is its home league place\.$/);
    expect(matchPlace(model, m, PALMEIRAS, 'home')!.shown).toEqual(p.shown);
  });
  it('a team with no table at all: nothing', () => {
    const m = snap.matches.find((x) => x.c === 'conmebol.libertadores' && x.r === 'Final')!;
    const other = m.h === PALMEIRAS ? m.a : m.h; // Estudiantes: no followed league
    expect(matchPlace(model, m, other, 'comp')).toBeUndefined();
    expect(matchPlace(model, m, other, 'home')).toBeUndefined();
  });
  it('the switch: "this competition" first (what a first visit sees), each choice explained in plain words', () => {
    expect(PLACE_MODES.map(([k, word]) => `${k}=${word}`)).toEqual(['comp=this competition', 'home=home league']);
    for (const [, , tip] of PLACE_MODES) expect(tip.length).toBeGreaterThan(40);
  });
  it('"in LaLiga", "in Serie A": no "the" where nobody says it', () => {
    const p = { shown: { rank: 2, teams: 20, comp: 'esp.1' }, from: 'home' as const, home: { rank: 2, teams: 20, comp: 'esp.1' }, knockout: false };
    expect(placeTip('Barcelona', p, name)).toBe('Barcelona: 2nd in LaLiga');
  });
});
