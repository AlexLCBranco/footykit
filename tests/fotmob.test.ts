// FK-167, FK-168: the links to FotMob (config/fotmob.ts): a competition's page and a club's.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPETITIONS } from '../config/competitions';
import { FOTMOB_CLUBS, FOTMOB_COMPETITIONS, FOTMOB_NO_CLUB, fotmobClub, fotmobComp } from '../config/fotmob';
import type { Snapshot } from '../src/data/snapshot';

describe('FK-167 a competition on FotMob', () => {
  it('every competition footykit shows has its own number', () => {
    expect(Object.keys(FOTMOB_COMPETITIONS).sort()).toEqual(Object.keys(COMPETITIONS).sort());
    expect(new Set(Object.values(FOTMOB_COMPETITIONS)).size).toBe(Object.keys(COMPETITIONS).length);
  });
  it('the Brasileirão opens its stats', () => {
    expect(fotmobComp('bra.1')).toEqual({ url: 'https://www.fotmob.com/leagues/268/stats', tip: "FotMob: this competition's leaders in goals, expected goals, ratings and more." });
  });
  it('the Community Shield and the Supercopa de España have no stats there: the competition itself', () => {
    expect(fotmobComp('eng.charity')).toEqual({ url: 'https://www.fotmob.com/leagues/247', tip: "FotMob: this competition's matches." });
    expect(fotmobComp('esp.super_cup')!.url).toBe('https://www.fotmob.com/leagues/139');
  });
  it('a competition with no number gets no link', () => {
    expect(fotmobComp('xyz.new_cup')).toBeUndefined();
  });
});

describe('FK-168 a club on FotMob', () => {
  const snaps = ['snapshot.json', 'snapshot-2027.json'].map((f) => JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', f), 'utf8')) as Snapshot);
  it('every club of the six leagues has a number, or is named as having none', () => {
    let seen = 0;
    for (const s of snaps) for (const l of ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1']) for (const r of s.tables[l]?.[0]?.rows ?? []) {
      seen++;
      expect(!!FOTMOB_CLUBS[r.team] !== !!FOTMOB_NO_CLUB[r.team], `${l} ${r.team} ${s.teams[r.team]?.name}`).toBe(true);
    }
    expect(seen).toBe(136); // 116 clubs in 2026's snapshot, 20 in the 2027 Brasileirão
  });
  it('no number is used twice', () => {
    expect(new Set(Object.values(FOTMOB_CLUBS)).size).toBe(Object.keys(FOTMOB_CLUBS).length);
    expect(Object.keys(FOTMOB_CLUBS)).toHaveLength(116);
  });
  it("Flamengo's page and its matches; a club with no number has no address", () => {
    expect(fotmobClub('819')).toBe('https://www.fotmob.com/teams/9770');
    expect(fotmobClub('819', 'fixtures')).toBe('https://www.fotmob.com/teams/9770/fixtures');
    expect(fotmobClub('6086')).toBeUndefined();
    expect(fotmobClub('6086', 'fixtures')).toBeUndefined();
  });
});
