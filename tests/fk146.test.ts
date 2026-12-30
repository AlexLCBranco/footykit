// FK-146: the Focus switch: every competition has a side, and each list narrowed to one side keeps the rest counted.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPETITIONS, sideOf } from '../config/competitions';
import { CONTINENTAL, DOMESTIC_CUPS, LEAGUE_LIST } from '../config/season';
import { schedulePage, searchEntries, searchFind, sectionTarget, subHidden, subItems } from '../src/components/nav';
import { CUP_SLUGS, LP_SLUGS, pageFromSearch, pageSearch, WC_SLUG, type Page } from '../src/components/page';
import { bigDayOf } from '../src/data/bigDays';
import { teamEvents } from '../src/data/eventFor';
import { inFocus, moreText, type Focus } from '../src/data/focus';
import { buildModel } from '../src/data/model';
import { pickedDays } from '../src/data/slateDays';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-21';
const open = (q: string, focus?: Focus): Page => ({ ...pageFromSearch(q, today, model), focus });
const values = (p: Page) => subItems(p, model, today).map((x) => x.value);

describe('the sides', () => {
  it('every competition in the config has one, and so has every league and cup of the menus', () => {
    for (const [slug, c] of Object.entries(COMPETITIONS)) expect(['europe', 'south-america', 'both'], slug).toContain(c.side);
    for (const slug of [...LEAGUE_LIST, ...LP_SLUGS, ...CUP_SLUGS]) expect(['europe', 'south-america'], slug).toContain(sideOf(slug));
    // every competition of the recorded season is known: none shows on both sides by accident
    for (const slug of new Set(snap.matches.map((m) => m.c))) expect(COMPETITIONS[slug], slug).toBeDefined();
  });
  it('the right one', () => {
    for (const l of LEAGUE_LIST) for (const s of [l, ...DOMESTIC_CUPS[l]]) expect(sideOf(s), s).toBe(l === 'bra.1' ? 'south-america' : 'europe');
    for (const s of CONTINENTAL.europe) expect(sideOf(s), s).toBe('europe');
    for (const s of [...CONTINENTAL.southAmerica, 'bra.camp.paulista', 'conmebol.recopa']) expect(sideOf(s), s).toBe('south-america');
    for (const s of [WC_SLUG, 'fifa.cwc', 'fifa.intercontinental_cup']) expect(sideOf(s), s).toBe('both');
  });
});

describe('a day with both sides', () => {
  const day = model.byDay.get(today)!;
  const on = (f?: Focus) => day.filter((m) => inFocus(m.c, f));
  it('the three settings', () => {
    expect(on()).toHaveLength(day.length);
    expect(on('europe').length).toBeGreaterThan(0);
    expect(on('south-america').length).toBeGreaterThan(0);
    expect(on('europe').length + on('south-america').length).toBe(day.length);
    expect(on('south-america').every((m) => /^(bra|conmebol)\./.test(m.c))).toBe(true);
    expect([moreText(6, 'europe'), moreText(2, 'south-america')]).toEqual(['+ 6 in South America', '+ 2 in Europe']);
  });
  it("the Slate's row of leagues", () => {
    const all = values(open('?view=slate')), eu = values(open('?view=slate', 'europe')), sa = values(open('?view=slate', 'south-america'));
    expect(eu).not.toContain('bra.1');
    expect(eu).toContain('eng.1');
    expect(sa).toEqual(['all', 'mine', 'notes', 'spots', 'bra.1', 'conmebol.sudamericana']);
    expect(subHidden(open('?view=slate', 'europe'), model, today)).toBe(all.length - eu.length);
    expect(subHidden(open('?view=slate'), model, today)).toBe(0);
  });
  it('My Slate steps only to days with a pick of that side', () => {
    const eu = snap.matches.find((m) => m.c === 'eng.1')!, sa = snap.matches.find((m) => m.c === 'bra.1' && model.dayOf(m) !== model.dayOf(eu))!;
    const picked = new Set([eu.id, sa.id]);
    expect(pickedDays(model, picked)).toHaveLength(2);
    expect(pickedDays(model, picked, 'europe')).toEqual([model.dayOf(eu)]);
    expect(pickedDays(model, picked, 'south-america')).toEqual([model.dayOf(sa)]);
  });
});

describe('the menus', () => {
  it('Tables and Leagues: only that side, the World Cup on both; the open one always stays', () => {
    expect(values(open('?view=table&league=eng.1', 'south-america'))).toEqual(['eng.1', 'bra.1', 'conmebol.libertadores', 'conmebol.sudamericana', 'bra.copa_do_brazil', 'fifa.world']);
    const eu = values(open('?view=table&league=eng.1', 'europe'));
    expect(eu).toContain('fifa.world');
    expect(eu.filter((s) => sideOf(s) === 'south-america')).toEqual([]);
    expect(subHidden(open('?view=table&league=eng.1', 'europe'), model, today)).toBe(4);
    expect(values(open('?view=rounds&league=bra.1', 'south-america'))).toEqual(['bra.1']);
    expect(values(open('?view=slate&comp=bra.1', 'europe'))).toContain('bra.1');
    // no competitions there: nothing to hide
    expect(values(open('', 'europe'))).toEqual(['today', 'clubs']);
  });
  it("a section opens on a league of the focus, unless the page shows another side's league", () => {
    expect(sectionTarget(open('', 'south-america'), 'leagues', today)).toMatchObject({ view: 'rounds', league: 'bra.1', focus: 'south-america' });
    expect(sectionTarget(open('', 'south-america'), 'tables', today)).toMatchObject({ view: 'table', league: 'bra.1' });
    expect(sectionTarget(open('', 'europe'), 'tables', today)).toMatchObject({ view: 'table', league: 'eng.1' });
    expect(sectionTarget(open('?view=table&league=bra.1', 'europe'), 'leagues', today)).toMatchObject({ league: 'bra.1' });
  });
  it('the focus is a part of the page, not of the address', () => {
    const p = open('?view=slate', 'europe');
    expect(pageSearch(p)).toBe(pageSearch(open('?view=slate')));
    expect(schedulePage(p, 'bra.1', 'list', today).focus).toBe('europe');
  });
});

describe('Go anywhere', () => {
  const find = (q: string, f?: Focus) => searchFind(searchEntries(open('', f), model, today), q, f);
  it("the focus's side comes first, the other side's stay findable", () => {
    const sides = find('calendar', 'south-america').map((e) => !!e.comp && !inFocus(e.comp, 'south-america'));
    expect(sides[0]).toBe(false);
    expect(sides).toEqual([...sides].sort((a, b) => Number(a) - Number(b)));
    expect(find('brasileirao', 'europe')[0]!.label).toBe('Brasileirão');
    expect(find('premier league', 'south-america')[0]!.label).toBe('Premier League');
    expect(find('flamengo', 'europe')[0]!.label).toBe('Flamengo');
    expect(find('calendar').map((e) => e.label)).toEqual(searchFind(searchEntries(open(''), model, today), 'calendar').map((e) => e.label));
  });
});

describe('the big-day labels', () => {
  const day = '2026-11-26'; // Europa League and Conference League matchdays
  it("only the focus's; a competition's own page and a team's own keep theirs", () => {
    expect(bigDayOf(model, day, undefined, 'europe')!.label).toBe('Europa League matchday 5 +1');
    expect(bigDayOf(model, day, undefined, 'south-america')).toBeUndefined();
    expect(bigDayOf(model, day, undefined, 'south-america', 'uefa.europa')!.label).toBe('Europa League matchday 5');
    const club = model.clubs.find((c) => snap.matches.some((m) => m.c === 'uefa.champions' && (m.h === c.id || m.a === c.id)))!;
    const ucl = '2026-11-25';
    expect(bigDayOf(model, ucl, teamEvents(model, club.id), 'south-america')).toEqual(bigDayOf(model, ucl, teamEvents(model, club.id)));
  });
});
