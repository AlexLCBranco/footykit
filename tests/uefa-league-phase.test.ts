// FK-136 / FK-137: the Europa League and the Conference League are full competitions, from the Champions League's code.
// On the recorded snapshot (2026-11-14). Expected values come from outside this code: ESPN's own tables (points, games
// played, the place notes) and UEFA's regulations (config/uefaLeaguePhase.ts).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UECL_RULES, UEL_RULES } from '../config/uefaLeaguePhase';
import { UCL_ZONES } from '../config/ucl';
import { compRules, allLines } from '../src/data/rules';
import { roundText } from '../src/data/compLabel';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { phaseFromData, PHASE, positionPath, uclTable, zoneOf } from '../src/data/ucl';
import { lpSpec, UCL_SPEC } from '../src/data/lpComps';
import { cupHowOf, cupHowPage, cupHows, cupOf, rulesTargetOf, subItems, sectionTarget } from '../src/components/nav';
import { cupPage, pageFromSearch, pagePart, pageSearch } from '../src/components/page';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-20';
const open = (search: string) => pageFromSearch(search, today, model);
const COMPS = [['uefa.europa', 8], ['uefa.europa.conf', 6]] as const;

describe.each(COMPS)('%s: the league phase from the schedule', (comp, games) => {
  const table = uclTable(snap, (id) => snap.teams[id]?.name ?? id, phaseFromData(snap, comp));
  const espn = snap.tables[comp]![0]!.rows;
  it('every team of the league phase, the games each plays read from the data', () => {
    expect(table.rows).toHaveLength(36);
    expect(new Set(table.rows.map((r) => r.team))).toEqual(new Set(espn.map((r) => r.team)));
    expect(table.games).toBe(games);
    expect(table.rows.every((r) => r.slots.length === games)).toBe(true);
    expect(table.comp).toBe(comp);
    // no pots: footykit has none for it
    expect(table.rows.every((r) => r.pot === undefined)).toBe(true);
  });
  it("each team's games played and points equal ESPN's table", () => {
    for (const e of espn) {
      const r = table.rows.find((x) => x.team === e.team)!;
      expect([r.p, r.pts, r.gf, r.ga]).toEqual([e.p, e.pts, e.gf, e.ga]);
    }
  });
  it("the order is ESPN's, up to teams sharing a place", () => {
    for (const e of espn) {
      const r = table.rows.find((x) => x.team === e.team)!;
      if (!r.level) expect(r.rank).toBe(e.rank);
    }
  });
  it("what each place means agrees with ESPN's own place notes", () => {
    const zones = lpSpec(comp).zones;
    const words: Record<string, RegExp> = { r16: /round of 16/i, 'po-seeded': /playoffs - seeded/i, 'po-unseeded': /playoffs - unseeded/i, out: /eliminated/i };
    for (const e of espn) expect(e.zone).toMatch(words[zoneOf(e.rank, zones).id]!);
  });
  it('its matches only, never the Champions League\'s', () => {
    expect(table.rows.flatMap((r) => r.slots).every((s) => s.m.c === comp)).toBe(true);
  });
});

describe('the rules config', () => {
  it("the zones, play-off pairs and tie-breakers are the Champions League's (UEFA 2026/27, Art. 17–19)", () => {
    for (const r of [UEL_RULES, UECL_RULES]) {
      expect(r.zones).toEqual(UCL_ZONES);
      expect(r.pairs).toEqual(UCL_SPEC.pairs);
      expect(r.tiebreakers).toEqual(UCL_SPEC.tiebreakers);
      expect(r.regs).toMatch(/^https:\/\/documents\.uefa\.com\//);
    }
  });
  it('a place out of the top 24 is plain elimination, with no Europa League place promised', () => {
    expect(positionPath(30, UEL_RULES.pairs, UEL_RULES.outWords).text).toBe('30th: eliminated (no place in another competition)');
    expect(positionPath(30).text).toBe('30th: eliminated (no Europa League place)');
  });
  it("the Champions League's phase is still its config's, with its pots", () => {
    expect(phaseFromData(snap, 'uefa.champions')).toBe(PHASE);
    expect(lpSpec('uefa.champions').pots).toHaveLength(4);
    expect(lpSpec('uefa.europa').pots).toBeUndefined();
  });
});

describe('Rules box', () => {
  it.each(['uefa.europa', 'uefa.europa.conf'])('%s 2026-27 has its rules: places, pairs, tie-breakers', (comp) => {
    const r = compRules(comp, '2026-27')!;
    expect(r).toBeDefined();
    const text = allLines(r).map((l) => l.text).join('\n');
    expect(text).toContain('25th to 36th: out. No place in another competition either.');
    expect(text).toContain('Play-offs: 9th or 10th plays 23rd or 24th. The winner meets 7th or 8th in the round of 16.');
    expect(text).not.toContain('Europa League');
    expect(text).not.toContain('8 clubs it played');
  });
  it('the Conference League: 6 clubs each, 3 at home', () => {
    expect(allLines(compRules('uefa.europa.conf', '2026-27')!).map((l) => l.text)).toContain('36 clubs in one big table. Each club plays 6 different clubs: 3 at home, 3 away.');
  });
  it("the Champions League's box is unchanged", () => {
    const text = allLines(compRules('uefa.champions', '2026-27')!).map((l) => l.text).join('\n');
    expect(text).toContain('No place in the Europa League either');
    expect(text).toContain('The points of the 8 clubs it played');
  });
});

describe('pages and addresses', () => {
  it.each(['uefa.europa', 'uefa.europa.conf'])('%s: its page, its simulator, a reload lands on the same page', (comp) => {
    const p = open(`?view=cups&cup=${comp}`);
    expect(p).toMatchObject({ view: 'ucl', cup: comp });
    expect(pageSearch(p)).toBe(`?view=ucl&cup=${comp}`);
    expect(open(pageSearch(p))).toMatchObject({ view: 'ucl', cup: comp });
    expect(pagePart(p, model)).toBe(model.comp(comp).name);
    const sim = cupHowPage(p, comp, 'sim', today);
    expect(sim).toMatchObject({ view: 'whatif', uclSim: true, cup: comp });
    expect(open(pageSearch(sim))).toMatchObject({ view: 'whatif', cup: comp });
    expect(cupOf(open(pageSearch(sim)))).toBe(comp);
    expect(pagePart(sim, model)).toBe(`${model.comp(comp).name} simulator`);
    expect(rulesTargetOf(p, snap)).toEqual({ comp, edition: '2026-27' });
    expect(rulesTargetOf(sim, snap)).toEqual({ comp, edition: '2026-27' });
  });
  it('no Pots and no History for them; League phase, Calendar, Slate, Simulator', () => {
    for (const c of ['uefa.europa', 'uefa.europa.conf']) expect(cupHows(c).map(([h]) => h)).toEqual(['main', 'cal', 'slate', 'sim']);
    expect(cupHows('uefa.champions').map(([h]) => h)).toEqual(['main', 'pots', 'cal', 'slate', 'sim', 'history']);
    // asking for Pots on the Europa League lands on its main page
    expect(cupHowPage(open('?view=ucl&tab=pots'), 'uefa.europa', 'pots', today)).toMatchObject({ view: 'ucl', cup: 'uefa.europa' });
    expect(open('?view=ucl&cup=uefa.europa&tab=pots').uclTab).toBeUndefined();
  });
  it("the Champions League's addresses are as they were", () => {
    expect(pageSearch(open('?view=ucl'))).toBe('?view=ucl');
    expect(pageSearch(open('?view=ucl&tab=pots'))).toBe('?view=ucl&tab=pots');
    expect(pageSearch(open('?view=whatif'))).toBe('?view=whatif');
    expect(pageSearch(open('?view=cups&cup=uefa.champions'))).toBe('?view=ucl');
    expect(cupOf(open('?view=whatif'))).toBe('uefa.champions');
    // a Champions League page opened from the Europa League's forgets nothing it shouldn't
    expect(cupPage(open('?view=ucl&cup=uefa.europa'), 'uefa.champions')).toMatchObject({ view: 'ucl', cup: 'uefa.champions' });
  });
  it('Tables opens the competition on its own page; the How is kept', () => {
    const p = open('?view=ucl&cup=uefa.europa.conf');
    expect(cupHowOf(p)).toBe('main');
    expect(sectionTarget(p, 'tables', today)).toMatchObject({ view: 'ucl', cup: 'uefa.europa.conf' });
  });
  it('the line of leagues (FK-120) lists them only on a day they play', () => {
    const on = (day: string) => subItems({ ...open('?view=slate'), day }, model, today).map((x) => x.value);
    // 2026-11-26: a Europa and a Conference League matchday; 2026-11-25: neither
    expect(on('2026-11-26')).toEqual(expect.arrayContaining(['uefa.europa', 'uefa.europa.conf']));
    expect(on('2026-11-25')).not.toContain('uefa.europa');
    expect(on('2026-11-25')).not.toContain('uefa.europa.conf');
  });
  it('their own Slate (FK-95) opens from the address', () => {
    expect(open('?view=slate&comp=uefa.europa')).toMatchObject({ view: 'slate', scomp: 'uefa.europa' });
  });
  it('Tables lists them right after the Champions League', () => {
    const vals = subItems(open('?view=ucl'), model, today).map((x) => x.value);
    expect(vals.slice(vals.indexOf('uefa.champions'), vals.indexOf('uefa.champions') + 3)).toEqual(['uefa.champions', 'uefa.europa', 'uefa.europa.conf']);
  });
});

describe('FK-134: the round next to the name', () => {
  it.each(['uefa.europa', 'uefa.europa.conf'])('%s: "League phase R<n>"', (comp) => {
    const m = snap.matches.find((x) => x.c === comp && x.r === 'League Phase')!;
    expect(roundText(snap, m)?.full).toMatch(/^League phase R\d$/);
  });
});

