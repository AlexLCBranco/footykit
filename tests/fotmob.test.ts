// FK-167: the links to FotMob (config/fotmob.ts): a competition's page.
import { describe, expect, it } from 'vitest';
import { COMPETITIONS } from '../config/competitions';
import { FOTMOB_COMPETITIONS, fotmobComp } from '../config/fotmob';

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
