// FK-65: the shared layout's navigation — every old address lands on the right page and round-trips, each page sits
// in the right place with the right What / How, the sections and their parts (FK-106) jump sideways, and "Go anywhere"
// finds things.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { bracket, type WcEdition } from '../src/data/worldcup';
import { LEAGUE_HOWS, SCHEDULE_HOWS, scheduleHowOf, schedulePage, controlsInHeader, CUP_WHAT, dayChangePage, cupOptions, HEADER_CONTROLS_MIN, leagueOptions, toolCompOptions, trailingComps, fitParts, sectionOf, sectionTarget, SECTIONS, subItems, cupHowOf, cupHowPage, cupOf, leagueHowOf, leagueOf, leaguePage, searchEntries, searchFind, whereOf, whereTarget, type WcTeamEdition } from '../src/components/nav';
import { LEAGUE_SLUGS, pageFromSearch, pageSearch, WC_NO_BRACKET, WC_YEARS, type Page } from '../src/components/page';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-20';
const team = model.clubs[0]!.id;
const open = (search: string) => pageFromSearch(search, today, model);

describe('FK-120: the Slate line lists only the competitions that play on the day shown', () => {
  const at = (q: string, day: string) => ({ ...open(q), day });
  const values = (q: string, day: string) => subItems(at(q, day), model, today).map((x) => x.value);
  it('a day with games in two leagues lists exactly those two, in the usual order', () => {
    expect(values('?view=slate', '2026-11-30')).toEqual(['all', 'mine', 'notes', 'spots', 'esp.1', 'ita.1']);
    expect(values('?view=slate&mine=1', '2026-11-19')).toEqual(['all', 'mine', 'notes', 'spots', 'bra.1']);
    expect(values('?view=slate', '2026-12-01')).toEqual(['all', 'mine', 'notes', 'spots', 'eng.1', 'ita.coppa_italia', 'ger.dfb_pokal']);
  });
  it('the open competition stays lit on a day it does not play (its Slate opened from Tables on such a day)', () => {
    expect(values('?view=slate&comp=eng.1', '2026-11-30')).toEqual(['all', 'mine', 'notes', 'spots', 'eng.1', 'esp.1', 'ita.1']);
  });
  it('a day change the open competition does not play on goes to "All matches"; one it plays on stays', () => {
    const from = at('?view=slate&comp=eng.1', '2026-11-29');
    expect(pageSearch(dayChangePage(from, { ...from, day: '2026-11-30' }, model))).toBe('?view=slate&date=2026-11-30');
    expect(pageSearch(dayChangePage(from, { ...from, day: '2026-12-01' }, model))).toBe('?view=slate&comp=eng.1&date=2026-12-01');
    // not a day change (a Slate opened on an empty day) or not a competition's Slate: unchanged
    const empty = at('?view=slate&comp=eng.1', '2026-11-30');
    expect(dayChangePage(empty, empty, model)).toBe(empty);
    const all = at('?view=slate', '2026-11-29');
    expect(dayChangePage(all, { ...all, day: '2026-11-30' }, model).scomp).toBeUndefined();
  });
});

describe('every old address form lands on the right page (FK-65 redirects)', () => {
  const cases: [string, string, Partial<Page>, string][] = [
    ['', 'today', { view: 'day' }, '?date=2026-11-20'],
    ['?view=slate', 'all', { view: 'slate' }, '?view=slate&date=2026-11-20'],
    ['?view=slate&comp=eng.1', 'leagues', { view: 'slate', scomp: 'eng.1' }, '?view=slate&comp=eng.1&date=2026-11-20'],
    ['?view=slate&comp=uefa.champions', 'cups', { view: 'slate', scomp: 'uefa.champions' }, '?view=slate&comp=uefa.champions&date=2026-11-20'],
    ['?view=slate&comp=nope', 'all', { view: 'slate' }, '?view=slate&date=2026-11-20'],
    [`?view=cal&team=${team}&span=2`, 'clubs', { view: 'cal', team, span: 2 }, ''],
    [`?view=list&team=${team}`, 'clubs', { view: 'list', team }, ''],
    [`?view=cal&team=${team}&on=2026-12-03`, 'clubs', { view: 'cal', team, span: 'month' }, ''],
    ['?view=ucl', 'cups', { view: 'ucl' }, '?view=ucl'],
    ['?view=ucl&tab=pots', 'cups', { view: 'ucl', uclTab: 'pots' }, '?view=ucl&tab=pots'],
    ['?view=whatif', 'cups', { view: 'whatif' }, '?view=whatif'],
    ['?view=whatif&league=bra.1', 'leagues', { view: 'whatif', league: 'bra.1' }, '?view=whatif&league=bra.1'],
    ['?view=table&league=ger.1', 'leagues', { view: 'table', league: 'ger.1' }, '?view=table&league=ger.1'],
    ['?view=cups&cup=eng.fa', 'cups', { view: 'cups', cup: 'eng.fa' }, '?view=cups&cup=eng.fa'],
    ['?view=cups&cup=uefa.champions', 'cups', { view: 'ucl' }, '?view=ucl'],
    ['?view=cups&cup=fifa.world', 'cups', { view: 'wc', wcYear: 2026 }, '?view=wc&year=2026'],
    ['?view=trailing&comp=uefa.champions', 'tools', { view: 'trailing', comp: 'uefa.champions' }, '?view=trailing&comp=uefa.champions'],
    ['?view=league&comp=eng.1&mode=cal', 'leagues', { view: 'league', lcomp: 'eng.1', lmode: 'cal' }, '?view=league&comp=eng.1&mode=cal&date=2026-11-20'],
    ['?view=league&comp=conmebol.libertadores', 'cups', { view: 'league', lcomp: 'conmebol.libertadores' }, '?view=league&comp=conmebol.libertadores&date=2026-11-20'],
    ['?view=wc&year=2002&team=BRA', 'cups', { view: 'wc', wcYear: 2002, wcTeam: 'BRA' }, '?view=wc&year=2002&team=BRA'],
    ['?view=wc&year=2014&sim=1', 'cups', { view: 'wc', wcYear: 2014, wcSim: true }, '?view=wc&year=2014&sim=1'],
    ['?view=history&comp=eng.1&season=2004', 'leagues', { view: 'history', hcomp: 'eng.1', hseason: 2004 }, '?view=history&comp=eng.1&season=2004'],
    ['?view=history&comp=uefa.champions', 'cups', { view: 'history', hcomp: 'uefa.champions' }, '?view=history&comp=uefa.champions'],
    // the new forms
    ['?view=clubs', 'clubs', { view: 'clubs' }, '?view=clubs'],
    ['?view=cups&cup=eng.fa&sim=1', 'cups', { view: 'cups', cup: 'eng.fa', cupSim: true }, '?view=cups&cup=eng.fa&sim=1'],
    ['?view=wc&year=2002&how=groups', 'cups', { view: 'wc', wcYear: 2002, wcHow: 'groups' }, '?view=wc&year=2002&how=groups'],
  ];
  it.each(cases)('%s → %s', (search, where, want, canonical) => {
    const p = open(search);
    expect(p).toMatchObject(want);
    expect(whereOf(p)).toBe(where);
    if (canonical) expect(pageSearch(p)).toBe(canonical);
    // the canonical address opens the same page again
    expect(open(pageSearch(p))).toMatchObject(want);
  });
});

describe('What and How', () => {
  it('Leagues: a league chip keeps the How, a How keeps the league', () => {
    const sim = leaguePage(open('?view=table&league=eng.1'), 'eng.1', 'sim', today);
    expect([leagueOf(sim), leagueHowOf(sim)]).toEqual(['eng.1', 'sim']);
    const bra = leaguePage(sim, 'bra.1', leagueHowOf(sim), today);
    expect(pageSearch(bra)).toBe('?view=whatif&league=bra.1');
    expect(leagueHowOf(leaguePage(bra, 'bra.1', 'history', today))).toBe('history');
  });
  it('Cups: switching competition keeps the How it has, else its first', () => {
    const fa = cupHowPage(open('?view=ucl'), 'eng.fa', 'sim', today);
    expect(pageSearch(fa)).toBe('?view=cups&cup=eng.fa&sim=1');
    expect(cupHowOf(cupHowPage(fa, 'uefa.champions', 'sim', today))).toBe('sim');
    // Pots exist only for the Champions League
    expect(cupHowOf(cupHowPage(open('?view=ucl&tab=pots'), 'eng.fa', 'pots', today))).toBe('main');
    // the World Cup's default is the bracket, Groups for 1950
    expect(cupHowOf(cupHowPage(fa, 'fifa.world', 'main', today))).toBe('bracket');
    expect(cupHowOf(open('?view=wc&year=1950'))).toBe('groups');
    expect(cupHowOf(cupHowPage(open('?view=wc&year=2002&how=groups'), 'eng.fa', 'groups', today))).toBe('main');
  });
  it('the Where tabs go back to the last league and cup', () => {
    const wc = open('?view=wc&year=2002');
    const away = whereTarget(wc, 'today', today);
    expect(cupOf(whereTarget(away, 'cups', today))).toBe('fifa.world');
    expect(leagueOf(whereTarget(open('?view=table&league=ita.1'), 'leagues', today))).toBe('ita.1');
    expect(whereTarget(open('?'), 'clubs', today).view).toBe('clubs');
    expect(whereTarget(open('?'), 'tools', today).view).toBe('trailing');
  });
  it('WC_NO_BRACKET is exactly the editions whose data has no knockout bracket', () => {
    const none = WC_YEARS.filter((y) => !bracket(JSON.parse(readFileSync(join(import.meta.dirname, `../public/worldcup/${y}.json`), 'utf8')) as WcEdition).length);
    expect(none).toEqual(WC_NO_BRACKET);
  });
});

describe('FK-106: the four main sections and their parts', () => {
  const on = (p: Page) => subItems(p, model, today).filter((x) => x.on).map((x) => x.value);
  it('the sections, in order, and the one each page sits in', () => {
    expect(SECTIONS.map(([, l]) => l)).toEqual(['Slate', 'Matches', 'Leagues', 'Tables', 'Tools']);
    const cases: [string, string][] = [['', 'matches'], ['?view=clubs', 'matches'], [`?view=list&team=${team}`, 'matches'], ['?view=slate', 'slate'], ['?view=slate&mine=1', 'slate'],
      ['?view=slate&comp=eng.1', 'slate'], ['?view=table&league=eng.1', 'tables'], ['?view=ucl', 'tables'], ['?view=wc&year=2002', 'tables'], ['?view=history&comp=eng.1', 'tables'], ['?view=trailing', 'tools']];
    for (const [q, sec] of cases) expect(sectionOf(open(q)), q).toBe(sec);
  });
  it('one click on "Slate" opens a Slate from a club page, a league table and Tools', () => {
    for (const q of [`?view=cal&team=${team}`, '?view=table&league=eng.1', '?view=trailing']) expect(sectionTarget(open(q), 'slate', today).view, q).toBe('slate');
  });
  it('Slate: All matches · ★ My Slate · each league · each cup, the open one lit', () => {
    const items = subItems({ ...open('?view=slate'), day: '2026-11-22' }, model, today);
    expect(items.slice(0, 4).map((x) => x.label)).toEqual(['All matches', '★ My Slate', 'Notes', 'Spots']);
    expect(items.slice(4, 10).map((x) => x.value)).toEqual([...LEAGUE_SLUGS]);
    expect(items.some((x) => x.value === 'fifa.world')).toBe(false);
    expect(on(open('?view=slate'))).toEqual(['all']);
    expect(on(open('?view=slate&mine=1'))).toEqual(['mine']);
    expect(on(open('?view=slate&comp=eng.fa'))).toEqual(['eng.fa']);
    expect(pageSearch(items.find((x) => x.value === 'eng.1')!.page)).toBe('?view=slate&comp=eng.1&date=2026-11-22');
  });
  it('Matches: Today · Clubs, and a picked club lit with an × back to every club', () => {
    expect(subItems(open(''), model, today).map((x) => x.label)).toEqual(['Today', 'Clubs']);
    const items = subItems(open(`?view=list&team=${team}`), model, today);
    expect(items.map((x) => x.label)).toEqual(['Today', 'Clubs', model.team(team).name]);
    expect(items[2]).toMatchObject({ on: true, club: team });
    expect(items[2]!.close).toMatchObject({ view: 'clubs', team: undefined });
  });
  it('Tables: each league, then each cup and the World Cup; picking another keeps the way of looking where it has it', () => {
    const p = open('?view=history&comp=eng.1');
    const items = subItems(p, model, today);
    expect(items.map((x) => x.value)).toEqual([...LEAGUE_SLUGS, ...CUP_WHAT]);
    expect(on(p)).toEqual(['eng.1']);
    expect(on(open('?view=wc&year=2002'))).toEqual(['fifa.world']);
    expect(on(open('?view=ucl&tab=pots'))).toEqual(['uefa.champions']);
    expect(pageSearch(items.find((x) => x.value === 'ita.1')!.page)).toBe('?view=history&comp=ita.1');
    expect(items.find((x) => x.value === 'eng.fa')!.page).toMatchObject({ view: 'history', hcomp: 'eng.fa' });
    // a league's table → a cup's main page, and back
    const t = subItems(open('?view=table&league=eng.1'), model, today);
    expect(pageSearch(t.find((x) => x.value === 'uefa.champions')!.page)).toBe('?view=ucl');
    expect(pageSearch(subItems(open('?view=ucl'), model, today).find((x) => x.value === 'esp.1')!.page)).toBe('?view=table&league=esp.1');
  });
  it('a competition\'s Slate → "Tables" opens that competition', () => {
    expect(pageSearch(sectionTarget(open('?view=slate&comp=ita.1'), 'tables', today))).toBe('?view=table&league=ita.1');
    expect(pageSearch(sectionTarget(open('?view=slate&comp=uefa.champions'), 'tables', today))).toBe('?view=ucl');
  });
  it('every part of every section opens a page in that section, and the lit part is the page itself', () => {
    for (const q of ['', '?view=slate', '?view=slate&comp=eng.1', '?view=clubs', `?view=cal&team=${team}`, '?view=table&league=eng.1', '?view=whatif', '?view=cups&cup=eng.fa&sim=1', '?view=trailing', '?view=history&comp=eng.1', '?view=wc&year=2002']) {
      const p = open(q);
      for (const it of subItems(p, model, today)) {
        expect(sectionOf(it.page), `${q} → ${it.label}`).toBe(sectionOf(p));
        if (it.on) expect(pageSearch(it.page), q).toBe(pageSearch(p));
      }
    }
  });
  it('the parts that fit: all, else the first ones beside "More", the lit one always kept', () => {
    expect(fitParts([100, 100, 100], 50, 400, 0)).toEqual([0, 1, 2]);
    expect(fitParts([100, 100, 100, 100], 50, 300, 0)).toEqual([0, 1]);
    expect(fitParts([100, 100, 100, 100], 50, 300, 3)).toEqual([0, 3]);
    expect(fitParts([100, 100, 100, 100], 50, 160, 2)).toEqual([2]);
    expect(fitParts([], 50, 100, -1)).toEqual([]);
  });
});

describe('Go anywhere', () => {
  const wc: WcTeamEdition[] = [
    { code: 'BRA', name: 'Brazil', year: 2002, reached: 'Winner' },
    { code: 'BRA', name: 'Brazil', year: 1998, reached: 'Runner-up' },
    { code: 'GER', name: 'Germany', year: 2002, reached: 'Runner-up' },
  ];
  const entries = searchEntries(open('?'), model, today, wc);
  it('"brazil 2002" → Brazil at the 2002 World Cup', () => {
    const [top] = searchFind(entries, 'brazil 2002');
    expect(top!.label).toBe('Brazil at the 2002 World Cup');
    expect(pageSearch(top!.page)).toBe('?view=wc&year=2002&team=BRA');
  });
  it('a club by name, accents and case ignored; a competition; an edition; a page', () => {
    const club = model.clubs.find((c) => /[À-ÿ]/.test(c.name)) ?? model.clubs[0]!;
    const plain = club.name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    expect(searchFind(entries, plain)[0]!.page).toMatchObject({ view: 'cal', team: club.id });
    expect(pageSearch(searchFind(entries, 'premier league')[0]!.page)).toBe('?view=table&league=eng.1');
    expect(pageSearch(searchFind(entries, 'world cup 1970')[0]!.page)).toBe('?view=wc&year=1970');
    expect(searchFind(entries, 'slate')[0]!.page.view).toBe('slate');
    expect(pageSearch(searchFind(entries, 'fa cup simulator')[0]!.page)).toBe('?view=cups&cup=eng.fa&sim=1');
  });
  it('nothing typed: the main sections', () => {
    expect(searchFind(entries, '').map((e) => e.label)).toEqual(['Slate', 'Matches', 'Leagues', 'Tables', 'Tools']);
  });
});

describe('FK-144: the Leagues section', () => {
  it("a league's List and Calendar are in Leagues, a cup's Calendar stays in Tables; an old address of the league Calendar lands there", () => {
    expect(sectionOf(open('?view=rounds&league=ger.1'))).toBe('leagues');
    const old = open('?view=league&comp=ger.1&mode=cal');
    expect([sectionOf(old), scheduleHowOf(old), leagueOf(old)]).toEqual(['leagues', 'cal', 'ger.1']);
    expect(sectionOf(open('?view=league&comp=uefa.champions'))).toBe('tables');
    expect(LEAGUE_HOWS.map(([, l]) => l)).toEqual(['Table', 'Relegation', 'Slate', 'Simulator', 'History']);
    expect(SCHEDULE_HOWS.map(([, l]) => l)).toEqual(['List', 'Calendar', 'Grid']);
  });
  it('its second line: the six leagues, the way of looking kept, the open round only for its own league', () => {
    const p = open('?view=rounds&league=eng.1&round=17');
    expect(p).toMatchObject({ view: 'rounds', league: 'eng.1', round: 17 });
    expect(pageSearch(p)).toBe('?view=rounds&league=eng.1&round=17');
    const items = subItems(p, model, today);
    expect(items.map((x) => x.value)).toEqual([...LEAGUE_SLUGS]);
    expect(items.filter((x) => x.on).map((x) => pageSearch(x.page))).toEqual([pageSearch(p)]);
    expect(pageSearch(items.find((x) => x.value === 'ita.1')!.page)).toBe('?view=rounds&league=ita.1');
    const cal = subItems(schedulePage(p, 'eng.1', 'cal', today), model, today);
    expect(cal.find((x) => x.value === 'bra.1')!.page).toMatchObject({ view: 'league', lcomp: 'bra.1' });
  });
  it('one league for Leagues and Tables: from one to the other stays on it, also after a page of neither', () => {
    const cal = open('?view=league&comp=ita.1');
    expect(pageSearch(sectionTarget(cal, 'tables', today))).toBe('?view=table&league=ita.1');
    expect(pageSearch(sectionTarget(open('?view=table&league=bra.1'), 'leagues', today))).toBe('?view=rounds&league=bra.1');
    const away = sectionTarget(cal, 'matches', today);
    expect(pageSearch(sectionTarget(away, 'tables', today))).toBe('?view=table&league=ita.1');
    expect(pageSearch(sectionTarget(away, 'leagues', today))).toBe('?view=rounds&league=ita.1');
  });
  it('from a cup\'s Calendar a league on the Tables row opens its table (its Calendar is in Leagues)', () => {
    expect(pageSearch(subItems(open('?view=league&comp=eng.fa'), model, today).find((x) => x.value === 'eng.1')!.page)).toBe('?view=table&league=eng.1');
  });
  it('the search box finds them', () => {
    const all = searchEntries(open('?'), model, today);
    expect(pageSearch(searchFind(all, 'bundesliga list')[0]!.page)).toBe('?view=rounds&league=ger.1');
    expect(searchFind(all, 'laliga calendar')[0]!.page).toMatchObject({ view: 'league', lcomp: 'esp.1' });
    expect(pageSearch(searchFind(all, 'premier league')[0]!.page)).toBe('?view=table&league=eng.1');
  });
});

describe("FK-75: whose controls sit in the header's second row", () => {
  const at = (search: string, width = 1840) => controlsInHeader(open(search), width);
  const EVERY = ['', '?view=slate', '?view=slate&comp=eng.1', '?view=slate&comp=uefa.champions', '?view=clubs', `?view=cal&team=${team}`, `?view=list&team=${team}`, '?view=table&league=eng.1', '?view=league&comp=eng.1', '?view=rounds&league=eng.1', '?view=grid&league=eng.1', '?view=relegation&league=eng.1',
    '?view=whatif&league=eng.1', '?view=history&comp=eng.1', '?view=ucl', '?view=cups&cup=eng.fa', '?view=wc&year=2022', '?view=trailing'];
  it('every place at a full-size window (the widget is 1840 px wide in a 1912 px window)', () => {
    for (const s of EVERY) expect(at(s), s).toBe(true);
  });
  it('a window too narrow for one line keeps them under the header', () => {
    expect(at('?view=clubs', 1200)).toBe(false);
    for (const s of EVERY) expect(at(s, 390), s).toBe(false);
  });
  it('one answer per section, whatever its page: the controls never jump when a part or a view is picked', () => {
    for (const w of [1150, 1250, 1310, 1550, 1840]) {
      expect(new Set(['?view=rounds&league=eng.1', '?view=league&comp=eng.1'].map((s) => at(s, w))).size, `Leagues at ${w}`).toBe(1);
      expect(new Set(['?view=table&league=eng.1', '?view=league&comp=eng.fa', '?view=relegation&league=eng.1', '?view=whatif&league=eng.1', '?view=history&comp=eng.1', '?view=ucl', '?view=cups&cup=eng.fa', '?view=wc&year=2022', '?view=wc&year=2022&sim=1'].map((s) => at(s, w))).size, `Tables at ${w}`).toBe(1);
      expect(new Set(['?view=slate', '?view=slate&mine=1', '?view=slate&comp=eng.1', '?view=slate&comp=eng.fa'].map((s) => at(s, w))).size, `Slate at ${w}`).toBe(1);
      expect(new Set(['', '?view=clubs', `?view=cal&team=${team}`, `?view=list&team=${team}`].map((s) => at(s, w))).size, `Matches at ${w}`).toBe(1);
    }
    expect(Math.max(...Object.values(HEADER_CONTROLS_MIN))).toBeLessThanOrEqual(1840);
  });
});

describe('FK-75: the league / competition boxes list what the buttons they replaced listed, in the same order', () => {
  it('Leagues: the six leagues', () => {
    expect(leagueOptions(model).map((o) => o.value)).toEqual([...LEAGUE_SLUGS]);
    expect(leagueOptions(model).map((o) => o.name)).toEqual(LEAGUE_SLUGS.map((l) => model.comp(l).name));
    expect(leagueOptions(model)).toHaveLength(6);
  });
  // FK-136 / FK-137: the Europa League and the Conference League right after the Champions League
  it('Cups: the Champions, Europa and Conference Leagues, the nine cups, the World Cup', () => {
    expect(cupOptions(model).map((o) => o.value)).toEqual(CUP_WHAT);
    expect(cupOptions(model)).toHaveLength(13);
    expect(cupOptions(model).slice(0, 3).map((o) => o.name)).toEqual(['Champions League', 'Europa League', 'Conference League']);
    expect(cupOptions(model).at(-1)).toEqual({ value: 'fifa.world', name: 'World Cup' });
  });
  it("Tools: every competition Trailing covers", () => {
    expect(toolCompOptions(model).map((o) => o.value)).toEqual(trailingComps(model));
    expect(toolCompOptions(model)).toHaveLength(15);
    for (const o of toolCompOptions(model)) expect(o.name).toBe(model.comp(o.value).name);
  });
});

describe('FK-123: a place chip\'s marked team is in the address', () => {
  it('the League view keeps one marked team through the address, and drops a two-team mark', () => {
    const p = open('?view=league&comp=uefa.champions&team=359');
    expect(p.lmark).toEqual({ comp: 'uefa.champions', mark: { kind: 'rows', teams: ['359', '359'] } });
    expect(pageSearch(p)).toContain('team=359');
    expect(pageSearch({ ...p, lmark: { comp: 'uefa.champions', mark: { kind: 'rows', teams: ['359', '360'] } } })).not.toContain('team=');
    expect(open('?view=league&comp=uefa.champions').lmark).toBeUndefined();
  });
  it('the league table keeps its marked team', () => {
    const p = open('?view=table&league=eng.1&team=366');
    expect(p.lit).toEqual({ league: 'eng.1', teams: ['366'] });
    expect(pageSearch(p)).toBe('?view=table&league=eng.1&team=366');
  });
});
