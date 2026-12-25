// FK-145: Leagues › Grid: each club's matches of every competition on their days, the count, the clubs known in part.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gridTip } from '../src/components/LeagueGrid';
import { schedulePage, scheduleHowOf, sectionOf } from '../src/components/nav';
import { pageFromSearch, pagePart, pageSearch, stepPage } from '../src/components/page';
import { buildModel } from '../src/data/model';
import { gridRows } from '../src/data/schedule';
import type { Match, Snapshot } from '../src/data/snapshot';

const team = (id: string, short: string) => ({ id, abbr: id, name: `${short} FC`, short });
const m = (id: string, t: string, c: string, h: string, a: string, x: Partial<Match> = {}): Match => ({ id, t, c, h, a, st: 'pre', ...x });
// Zeta is followed; Alfa and Mid are not (only their league is known); Cup is a club of another league
const small = {
  v: 1, generatedAt: '2026-11-14T00:00Z', clubs: [{ ...team('Z', 'Zeta'), league: 'esp.1' }],
  teams: { Z: team('Z', 'Zeta'), A: team('A', 'Alfa'), M: team('M', 'Mid'), C: team('C', 'Cup') },
  comps: { 'esp.1': { slug: 'esp.1', code: 'LL', name: 'LaLiga', kind: 'league' }, 'uefa.champions': { slug: 'uefa.champions', code: 'UCL', name: 'Champions League', kind: 'continental' } },
  tables: { 'esp.1': [{ name: 'x', rows: ['Z', 'A', 'M'].map((t, i) => ({ team: t, rank: i + 1 })) }] }, leaders: {},
  matches: [
    m('1', '2026-11-21T20:00Z', 'esp.1', 'Z', 'A', { v: 'Zeta Park', city: 'Zeta' }),
    m('2', '2026-11-25T20:00Z', 'uefa.champions', 'C', 'Z'),
    // 23:30 in São Paulo on the 28th, already the 29th in UTC
    m('3', '2026-11-29T02:30Z', 'esp.1', 'M', 'Z', { st: 'post', hs: 1, as: 2 }),
    m('4', '2026-12-05T20:00Z', 'esp.1', 'Z', 'M'), // the 15th day
    m('5', '2026-11-28T20:00Z', 'esp.1', 'A', 'M', { st: 'ppd' }),
    m('6', '2026-11-24T20:00Z', 'esp.1', 'A', 'M', { st: 'can' }),
  ],
} as unknown as Snapshot;
const model = buildModel(small, 'America/Sao_Paulo');
const rows = gridRows(model, 'esp.1', '2026-11-21', 14);
const at = (t: string) => rows.find((r) => r.team === t)!;
const days = (t: string) => at(t).cells.flatMap((c, i) => c.map((x) => [i, x.id]));

describe('gridRows', () => {
  it('the clubs by short name, A to Z', () => expect(rows.map((r) => r.team)).toEqual(['A', 'M', 'Z']));
  it('a midweek cup match and two league matches: three cells on the right (local) days, and "3"', () => {
    expect(days('Z')).toEqual([[0, '1'], [4, '2'], [7, '3']]);
    expect([at('Z').n, at('Z').full]).toEqual([3, true]);
  });
  it('a club known only in its league: league cells, marked as known in part; a postponed match is drawn but not counted, a cancelled one is not there', () => {
    expect(days('A')).toEqual([[0, '1'], [7, '5']]);
    expect([at('A').n, at('A').full]).toEqual([1, false]);
  });
  it('the hover: day and time, home × away, competition and round, stadium', () => {
    const tip = gridTip(small.matches[0]!, model, 'America/Sao_Paulo').split('\n');
    expect([tip[0], tip[1], tip[3]]).toEqual(['Sat, Nov 21 · 17:00', 'Zeta FC × Alfa FC', 'Zeta Park, Zeta']);
    expect(tip[2]).toMatch(/^LaLiga · ~Round \d+$/);
    expect(gridTip(small.matches[2]!, model, 'America/Sao_Paulo')).toContain('Mid FC 1 × 2 Zeta FC');
    expect(gridTip(small.matches[1]!, model)).toContain('Stadium not known yet');
  });
});

describe('the page', () => {
  const real = buildModel(JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot, 'America/Sao_Paulo');
  it('its address, title and place; ‹ › move seven days', () => {
    const p = schedulePage(pageFromSearch('?view=rounds&league=ger.1', '2026-11-21', real), 'ger.1', 'grid', '2026-11-21');
    expect(pageSearch(p)).toBe('?view=grid&league=ger.1&date=2026-11-21');
    expect([sectionOf(p), scheduleHowOf(p), pagePart(p, real)]).toEqual(['leagues', 'grid', 'Bundesliga grid · Nov 21 – Dec 4']);
    expect(pageFromSearch(pageSearch(p), '2026-11-21', real)).toMatchObject({ view: 'grid', league: 'ger.1', day: '2026-11-21' });
    expect([stepPage(p, 1, real).day, stepPage(p, -1, real).day]).toEqual(['2026-11-28', '2026-11-14']);
  });
  it('20 clubs, 18 in the Bundesliga and Ligue 1', () => {
    expect(['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'].map((l) => gridRows(real, l, '2026-11-21', 14).length)).toEqual([20, 20, 20, 18, 18, 20]);
  });
});
