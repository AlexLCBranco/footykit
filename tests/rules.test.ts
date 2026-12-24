// FK-128: the Rules box. Every competition and edition footykit offers has rules or is on the printed "not written yet"
// list; each written edition has sources and a checked date; two-match competitions say what away goals do; and where
// a simulator holds a rule, the box's text is built from the same data (one test per simulator).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CUPS } from '../config/conmebol';
import { DOMESTIC_CUPS } from '../config/domesticCups';
import { LEAGUES } from '../config/leagues';
import { RULES } from '../config/rules';
import { UCL_PLAYOFF_PAIRS, UCL_TIEBREAKERS } from '../config/ucl';
import { currentEdition, editionLabel, editionOn } from '../src/data/edition';
import { koBlocks } from '../src/data/uclKoSim';
import { PLAIN_TIEBREAK } from '../src/data/relegationRules';
import { allLines, compRules, cupRoundLegs, RULE_QUESTIONS, UCL_PLAIN_TIEBREAK } from '../src/data/rules';
import { rulesFor, THIRDS_THROUGH } from '../src/data/worldcup';
import { CUP_WHAT, rulesTargetOf } from '../src/components/nav';
import { LEAGUE_SLUGS, UCL_SLUG, WC_SLUG, WC_YEARS, type Page } from '../src/components/page';
import type { Snapshot } from '../src/data/snapshot';

const history = JSON.parse(readFileSync('public/history/index.json', 'utf8')) as Record<string, { seasons: { year: number }[] }>;
const snap = JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as Snapshot;
/** FK-143: Brazil's and CONMEBOL's part of the snapshot of 2026-12-24, their 2027 seasons */
const snap27 = JSON.parse(readFileSync('tests/fixtures/snapshot-2027.json', 'utf8')) as Snapshot;

/** Every (competition, edition) a page offers: the competitions' pages now, each World Cup, each History season, and
 * each competition's Slate (any competition in the snapshot). */
function offered(): string[] {
  const out = new Set<string>();
  for (const c of [...LEAGUE_SLUGS, ...CUP_WHAT]) if (c !== WC_SLUG) out.add(`${c}@${currentEdition(c, snap)}`);
  for (const y of WC_YEARS) out.add(`${WC_SLUG}@${y}`);
  for (const [c, h] of Object.entries(history)) for (const s of h.seasons) out.add(`${c}@${editionLabel(c, s.year)}`);
  for (const m of [...snap.matches, ...snap27.matches]) out.add(`${m.c}@${editionOn(m.c, m.t.slice(0, 10))}`);
  return [...out].sort();
}

describe('FK-128 rules: coverage', () => {
  it('every competition page has the rules of the edition being played; the rest is printed as "not written yet"', () => {
    const all = offered();
    const missing = all.filter((k) => !RULES[k]);
    console.log(`FK-128 rules written: ${all.length - missing.length} of ${all.length} editions offered. Not written yet:\n${missing.join(', ')}`);
    const pages = [...LEAGUE_SLUGS, ...CUP_WHAT.filter((c) => c !== WC_SLUG)].map((c) => `${c}@${currentEdition(c, snap)}`);
    expect(pages.filter((k) => !RULES[k])).toEqual([]);
    expect(RULES[`${WC_SLUG}@2026`]).toBeTruthy();
    // nothing written for an edition no page offers (a typo in a key)
    expect(Object.keys(RULES).filter((k) => !all.includes(k))).toEqual([]);
  });

  it('every written edition has its sources and the day it was checked, and answers "how it works"', () => {
    for (const [key, e] of Object.entries(RULES)) {
      expect(e.sources.length, key).toBeGreaterThan(0);
      for (const s of e.sources) expect(s, key).toMatch(/^https:\/\//);
      expect(e.checked, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const [comp, edition] = key.split('@') as [string, string];
      const r = compRules(comp, edition)!;
      expect(r.lines.shape?.length, key).toBeGreaterThan(0);
      for (const q of Object.keys(r.lines)) expect(RULE_QUESTIONS, key).toContain(q);
      // one short line per answer: no line runs on
      for (const l of allLines(r)) expect(l.text.length, `${key}: ${l.text}`).toBeLessThan(240);
    }
  });

  it('every competition with two-match ties says what away goals do', () => {
    const twoMatch = [
      ...DOMESTIC_CUPS.filter((c) => c.twoLeg.length).map((c) => c.slug),
      UCL_SLUG, ...CUPS.map((c) => c.slug),
      ...LEAGUE_SLUGS.filter((l) => LEAGUES[l].zones.some((z) => z.kind === 'relpo')), 'ita.1',
    ];
    for (const c of twoMatch) {
      const r = compRules(c, currentEdition(c, snap))!;
      expect(r.lines.away?.length, c).toBeGreaterThan(0);
      expect(r.lines.away!.map((l) => l.text).join(' '), c).toMatch(/away goals/i);
    }
  });

  it('a competition with no rules written shows none (the box says "not written yet")', () => {
    expect(compRules('eng.1', '2005-06')).toBeUndefined();
    expect(compRules(WC_SLUG, '1930')).toBeUndefined();
  });
});

describe('FK-128 rules: the text and the simulators read the same data', () => {
  it('cup simulator: a round is "2 games" exactly when the bracket and simulator treat it as two legs', () => {
    for (const cup of DOMESTIC_CUPS) {
      const e = RULES[`${cup.slug}@${currentEdition(cup.slug, snap)}`]!;
      const rounds = e.cupRounds ?? [];
      // every two-leg round of the config is named in the box, and a line never mixes one-game and two-game rounds
      for (const two of cup.twoLeg) expect(rounds.some((r) => r.espn?.includes(two)), `${cup.slug} ${two}`).toBe(true);
      for (const r of rounds) {
        const legs = (r.espn ?? []).map((x) => cupRoundLegs(cup.twoLeg, [x]));
        expect(new Set(legs).size, `${cup.slug} ${r.name}`).toBeLessThanOrEqual(1);
      }
      const lines = compRules(cup.slug, currentEdition(cup.slug, snap))!.lines.rounds!.map((l) => l.text);
      for (const r of rounds) {
        const line = lines.find((l) => l.startsWith(`${r.name}:`))!;
        expect(line, r.name).toBeTruthy();
        expect(line.includes('2 games'), `${cup.slug} ${r.name}`).toBe(cupRoundLegs(cup.twoLeg, r.espn) === 2);
      }
      // the final is one game everywhere
      expect(lines.find((l) => l.startsWith('Final:'))).toMatch(/^Final: 1 game\./);
    }
  });

  it('Libertadores / Sudamericana simulator: the qualifying rounds and group rules are the simulator config\'s own', () => {
    for (const cfg of CUPS) {
      const r = compRules(cfg.slug, currentEdition(cfg.slug, snap))!;
      const text = allLines(r).map((l) => l.text);
      for (const l of [...cfg.plain.qualifying, ...cfg.plain.groups, ...cfg.plain.places]) expect(text).toContain(l);
      const n = cfg.qualifying.length;
      expect(text.join(' ')).toContain(n === 1 ? 'There is 1 round before the groups' : `There are ${n} rounds before the groups`);
    }
  });

  it('Champions League knockout simulator: the play-off pairs in the box are its sections', () => {
    const r = compRules(UCL_SLUG, currentEdition(UCL_SLUG, snap))!;
    const draw = r.lines.draw!.map((l) => l.text);
    expect(koBlocks()).toHaveLength(UCL_PLAYOFF_PAIRS.length);
    for (const b of koBlocks()) {
      const want = `${b.seeded[0]}`;
      const line = draw.find((l) => l.startsWith(`Play-offs: ${want}`))!;
      expect(line, want).toBeTruthy();
      for (const p of [...b.unseeded, ...b.r16]) expect(line).toMatch(new RegExp(`\\b${p}(st|nd|rd|th)\\b`));
    }
    // the table's tie-breakers, every one in plain words
    for (const t of UCL_TIEBREAKERS) expect(UCL_PLAIN_TIEBREAK[t], t).toBeTruthy();
    expect(r.lines.tiebreak).toHaveLength(UCL_TIEBREAKERS.length + 1);
  });

  it('World Cup simulator: the group order and best thirds are the ones it ranks with', () => {
    const r = compRules(WC_SLUG, '2026')!;
    const rule = rulesFor(2026)!;
    expect(rule.rule).toBe('h2h');
    expect(r.lines.tiebreak).toHaveLength(rule.text.length);
    // head-to-head first, as the simulator ranks 2026
    expect(r.lines.tiebreak![1]!.text).toMatch(/games between the level teams/);
    expect(r.lines.places!.map((l) => l.text).join(' ')).toContain(`the ${THIRDS_THROUGH} best 3rd-placed teams`);
  });

  it('league tables: the box\'s "same points" list is the table\'s own order', () => {
    for (const l of LEAGUE_SLUGS) {
      const r = compRules(l, currentEdition(l, snap))!;
      const want = LEAGUES[l].tiebreakText.map((t) => PLAIN_TIEBREAK[t]).filter(Boolean);
      expect(r.lines.tiebreak!.slice(1).map((x) => x.text)).toEqual(want);
    }
  });
});

describe('FK-128: Serie A play-off for 17th is 2 games (FIGC CU 244/A, 2026-27)', () => {
  it('the plain words no longer say "one more game" for 17th', () => {
    const text = PLAIN_TIEBREAK['A tie on points for 1st or 17th at the end is settled by a play-off match']!;
    expect(text).toMatch(/17th place.*2 more games/);
    expect(text).not.toMatch(/17th place after the last game\? They play one more game/);
  });
});

describe('FK-128: which edition a page is about', () => {
  const base = { day: '2026-12-16', span: 2, week: '2026-12-14', month: '2026-12', listFrom: '2026-12' } as const;
  const p = (x: Partial<Page>): Page => ({ ...base, view: 'day', ...x } as Page);
  it('pages about one competition', () => {
    expect(rulesTargetOf(p({ view: 'table', league: 'bra.1' }), snap)).toEqual({ comp: 'bra.1', edition: '2026' });
    expect(rulesTargetOf(p({ view: 'table', league: 'eng.1' }), snap)).toEqual({ comp: 'eng.1', edition: '2026-27' });
    expect(rulesTargetOf(p({ view: 'ucl' }), snap)).toEqual({ comp: UCL_SLUG, edition: '2026-27' });
    expect(rulesTargetOf(p({ view: 'cups', cup: 'eng.fa' }), snap)).toEqual({ comp: 'eng.fa', edition: '2026-27' });
    expect(rulesTargetOf(p({ view: 'wc', wcYear: 2022 }), snap)).toEqual({ comp: WC_SLUG, edition: '2022' });
    expect(rulesTargetOf(p({ view: 'history', hcomp: 'eng.1', hseason: 2010 }), snap)).toEqual({ comp: 'eng.1', edition: '2010-11' });
    expect(rulesTargetOf(p({ view: 'history', hcomp: 'conmebol.libertadores' }), snap)).toEqual({ comp: 'conmebol.libertadores', edition: '2025' });
    // FK-143: in December 2026 the pages already show 2027's season, so its rules; History's newest is 2026
    for (const view of ['table', 'relegation'] as const) expect(rulesTargetOf(p({ view, league: 'bra.1' }), snap27)).toEqual({ comp: 'bra.1', edition: '2027' });
    expect(rulesTargetOf(p({ view: 'league', lcomp: 'bra.1', day: '2026-12-24' }), snap27)).toEqual({ comp: 'bra.1', edition: '2027' });
    expect(rulesTargetOf(p({ view: 'history', hcomp: 'bra.1' }), snap27)).toEqual({ comp: 'bra.1', edition: '2026' });
    expect(rulesTargetOf(p({ view: 'slate', scomp: 'esp.1', day: '2027-03-01' }), snap)).toEqual({ comp: 'esp.1', edition: '2026-27' });
    expect(rulesTargetOf(p({ view: 'league', lcomp: 'ger.1', day: '2026-08-30' }), snap)).toEqual({ comp: 'ger.1', edition: '2026-27' });
  });
  it('pages about no one competition have no Rules button', () => {
    expect(rulesTargetOf(p({ view: 'day' }), snap)).toBeUndefined();
    expect(rulesTargetOf(p({ view: 'slate' }), snap)).toBeUndefined();
    expect(rulesTargetOf(p({ view: 'cal', team: '364' }), snap)).toBeUndefined();
  });
  it('a match\'s edition: European seasons run July to June', () => {
    expect(editionOn('eng.1', '2027-05-20')).toBe('2026-27');
    expect(editionOn('eng.1', '2026-07-01')).toBe('2026-27');
    expect(editionOn('eng.1', '2026-06-30')).toBe('2025-26');
    expect(editionOn('bra.1', '2026-12-06')).toBe('2026');
  });
});
