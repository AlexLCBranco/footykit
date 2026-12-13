// FK-126: a team's own Calendar and List show a special-event tag only when the event is about a competition the team
// plays in; a FIFA window only when the team's league stops for it, or for a national team. On the recorded snapshot.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIFA_WINDOWS } from '../config/fifa-windows';
import { bigDayOf, bigDays } from '../src/data/bigDays';
import { eventMatters, teamEvents, teamFifaOn } from '../src/data/eventFor';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const LIV = '364', PAL = '2029';
const all = [...bigDays(model).values()].flat();
const one = (kind: string, comp: string) => all.find((d) => d.kind === kind && d.comps.includes(comp))!;
const NOV = FIFA_WINDOWS.find((w) => w.from === '2026-11-09')!;

describe('FK-126: which events a team sees', () => {
  const liv = teamEvents(model, LIV), pal = teamEvents(model, PAL);
  const nat = teamEvents(model, 'BRA', true);

  it('an English club: its league, cups and Champions League; never the Brasileirão', () => {
    expect(eventMatters(liv, one('last-round', 'bra.1'))).toBe(false);
    expect(eventMatters(liv, one('ucl', 'uefa.champions'))).toBe(true);
    expect(eventMatters(liv, { comps: ['eng.1'] })).toBe(true);
    expect(eventMatters(liv, { comps: ['bra.copa_do_brazil'] })).toBe(false);
  });

  it('a Brazilian club: the Brasileirão and its cups; not the Champions League or the Premier League deadline', () => {
    expect(eventMatters(pal, one('last-round', 'bra.1'))).toBe(true);
    expect(eventMatters(pal, one('ucl', 'uefa.champions'))).toBe(false);
    expect(eventMatters(pal, { comps: ['eng.1', 'esp.1'] })).toBe(false);
    expect(eventMatters(pal, { comps: ['bra.copa_do_brazil'] })).toBe(true);
  });

  it('a national team: no club event, every FIFA window', () => {
    expect(eventMatters(nat, one('last-round', 'bra.1'))).toBe(false);
    expect(eventMatters(nat, one('ucl', 'uefa.champions'))).toBe(false);
    expect(teamFifaOn(nat, '2026-11-12')).toBe(NOV);
  });

  it('FIFA windows: shown when the team\'s league stops for it, not when it plays on', () => {
    // November 2026: the Premier League and the Brasileirão both stopped (2 Brasileirão games, fewer than a round)
    expect(teamFifaOn(liv, '2026-11-12')).toBe(NOV);
    expect(teamFifaOn(pal, '2026-11-12')).toBe(NOV);
    expect(teamFifaOn(liv, '2026-11-20')).toBeUndefined(); // outside every window
    // a window over days the Brasileirão played a full round on: not shown for Palmeiras, still for a national team
    const played = { from: '2026-11-19', to: '2026-11-23', label: 'test window', source: 'test' };
    expect(snap.matches.filter((m) => m.c === 'bra.1' && model.dayOf(m) >= played.from && model.dayOf(m) <= played.to).length).toBeGreaterThanOrEqual(10);
    expect(teamFifaOn(pal, '2026-11-21', [played])).toBeUndefined();
    expect(teamFifaOn(nat, '2026-11-21', [played])).toBe(played);
  });

  it('a day with the Brasileirão\'s last round: Liverpool\'s page has no tag, Palmeiras\'s has it, the league-wide label keeps it', () => {
    const day = one('last-round', 'bra.1').date;
    expect(bigDayOf(model, day, liv)).toBeUndefined();
    expect(bigDayOf(model, day, pal)?.label).toMatch(/^Brasileirão last round/);
    expect(bigDayOf(model, day)?.label).toMatch(/^Brasileirão last round/);
  });
});
