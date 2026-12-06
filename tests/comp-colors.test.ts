// FK-86: a strip square's border colour by competition (config/compColors.ts, src/data/compColors.ts).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPETITIONS } from '../config/competitions';
import { COMP_COLORS, OTHER_COMP_COLOR, RESERVED_COLORS } from '../config/compColors';
import { colorDistance, compColor, compColorKey } from '../src/data/compColors';

const LEAGUES = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];
/** below this two colours are too alike to tell at a glance on a 21 px square (OKLab) */
const FAR = 0.1;
const cups = Object.keys(COMPETITIONS).filter((s) => !LEAGUES.includes(s));

describe('compColor', () => {
  it('the six leagues have none (they share the grey); every other competition has its own', () => {
    for (const l of LEAGUES) expect(compColor(l)).toBeUndefined();
    for (const c of cups) expect(COMP_COLORS[c], c).toMatch(/^#[0-9a-f]{6}$/);
    expect(Object.keys(COMP_COLORS).sort()).toEqual([...cups].sort());
  });
  it('no two competitions share a colour', () => {
    const all = [...Object.values(COMP_COLORS), OTHER_COMP_COLOR];
    expect(new Set(all).size).toBe(all.length);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(colorDistance(all[i]!, all[j]!), `${all[i]} ${all[j]}`).toBeGreaterThan(0.02);
  });
  it('none is close to the result colours, the accent, the league grey or the window hover', () => {
    for (const [slug, c] of [...Object.entries(COMP_COLORS), ['other', OTHER_COMP_COLOR] as const])
      for (const [name, r] of Object.entries(RESERVED_COLORS)) expect(colorDistance(c, r), `${slug} vs ${name}`).toBeGreaterThanOrEqual(FAR);
  });
  it('the cups one club can play in a season are easy to tell apart', () => {
    const groups = [
      ...['bra.camp.carioca', 'bra.camp.paulista', 'bra.camp.mineiro', 'bra.camp.gaucho'].map((state) => [state, 'bra.copa_do_brazil', 'conmebol.libertadores', 'conmebol.sudamericana']),
      ...[['eng.fa', 'eng.league_cup'], ['esp.copa_del_rey', 'esp.super_cup'], ['ita.coppa_italia', 'ita.super_cup'], ['ger.dfb_pokal', 'ger.super_cup'], ['fra.coupe_de_france', 'fra.super_cup']]
        .map((dom) => [...dom, 'uefa.champions', 'uefa.europa', 'uefa.europa.conf']),
    ];
    for (const g of groups) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++)
      expect(colorDistance(COMP_COLORS[g[i]!]!, COMP_COLORS[g[j]!]!), `${g[i]} vs ${g[j]}`).toBeGreaterThanOrEqual(0.12);
  });
  it('a competition not listed yet gets the shared fallback', () => {
    expect(compColor('xyz.new_cup')).toBe(OTHER_COMP_COLOR);
  });
  it('the reserved colours are the stylesheet\'s', () => {
    const css = readFileSync(join(import.meta.dirname, '../src/components/footy.css'), 'utf8');
    const v = (name: string) => css.match(new RegExp(`--fk-${name}: (#[0-9a-f]{6})`))?.[1];
    expect(v('win')).toBe(RESERVED_COLORS.win);
    expect(v('draw')).toBe(RESERVED_COLORS.draw);
    expect(v('loss')).toBe(RESERVED_COLORS.loss);
    expect(v('accent')).toBe(RESERVED_COLORS.accent);
    expect(v('muted')).toBe(RESERVED_COLORS.league);
    expect(v('hl-window')).toBe(RESERVED_COLORS.hover);
  });
  it('the key lists every cup by name', () => {
    expect(compColorKey().map((k) => k.name)).toContain('Libertadores');
    expect(compColorKey()).toHaveLength(cups.length);
  });
});
