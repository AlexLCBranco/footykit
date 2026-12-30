// FK-152: a shared link opens the same page, day, club and competition on a later day, and carries nothing personal.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allMatchesPage, compSlatePage, defaultPage, gamesFromSearch, matchDaySearch, pageFromSearch, pageSearch, SHARE_GAMES_MAX, shareSearch, teamPage, type Page } from '../src/components/page';
import { pictureName, shareUrl, siteAddress } from '../src/components/share';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const model = buildModel(JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot, 'America/Sao_Paulo');
const made = '2026-11-21';
const later = '2026-12-22'; // the day somebody opens the link
const base = defaultPage(made);
const open = (search: string) => pageFromSearch(search, later, model);
/** the page the link opens, as the app would write it: the same address means the same view */
const same = (p: Page) => expect(pageSearch(open(shareSearch(p)))).toBe(pageSearch(p));

describe('FK-152: a shared link', () => {
  it('a Slate day', () => {
    const p = allMatchesPage(base, '2026-11-28');
    expect(shareSearch(p)).toBe('?view=slate&day=2026-11-28');
    expect(open(shareSearch(p))).toMatchObject({ view: 'slate', day: '2026-11-28' });
    same(p);
    same(compSlatePage(base, 'eng.1', '2026-12-05'));
  });
  it('a club\'s calendar, in each span, and its list', () => {
    const cal: Page = { ...teamPage(base, '359', '2026-10-14'), span: 'month' };
    expect(shareSearch(cal)).toBe('?view=cal&team=359&span=month&day=2026-10-01');
    expect(open(shareSearch(cal))).toMatchObject({ view: 'cal', team: '359', span: 'month', month: '2026-10' });
    same(cal);
    for (const span of [1, 2] as const) same({ ...cal, span });
    const list: Page = { ...teamPage(base, '359', '2026-11-14', 'list'), listFrom: '2026-09' };
    expect(open(shareSearch(list))).toMatchObject({ view: 'list', month: '2026-11', listFrom: '2026-09' });
    same({ ...cal, vs: '360' });
    same({ ...cal, zoom: { from: '2026-11-03', to: '2026-11-09' } });
  });
  it('a league table: its league, lit rows and order; no day', () => {
    const p: Page = { ...base, view: 'table', league: 'esp.1', lit: { league: 'esp.1', teams: ['83', '86'] }, rank: { league: 'esp.1', by: 'away' } };
    expect(shareSearch(p)).toBe('?view=table&league=esp.1&team=83-86&by=away');
    same(p);
  });
  it('the day list, a league\'s List, Calendar and Grid, a cup', () => {
    expect(shareSearch(base)).toBe('?day=2026-11-21');
    same(base);
    same({ ...base, view: 'league', lcomp: 'ita.1', league: 'ita.1', lmode: 'cal' });
    same({ ...base, view: 'grid', league: 'ita.1' });
    same({ ...base, view: 'rounds', league: 'ita.1', round: 7 });
    same({ ...base, view: 'cups', cup: 'eng.fa' });
  });
  it('outlines matches, only ones the data has; the focus is not in it', () => {
    const [a, b] = model.byDay.get(made)!;
    const s = shareSearch({ ...base, focus: 'eu' as Page['focus'] }, [a!.id, b!.id]);
    expect(new URLSearchParams(s).get('games')).toBe(`${a!.id},${b!.id}`);
    expect(s).not.toMatch(/focus/);
    expect(gamesFromSearch(s, model).sort()).toEqual([a!.id, b!.id].sort());
    expect(gamesFromSearch('?games=99999999,<script>,', model)).toEqual([]);
    expect(new URLSearchParams(shareSearch(base, Array.from({ length: 99 }, (_, i) => String(100000 + i)))).get('games')!.split(',')).toHaveLength(SHARE_GAMES_MAX);
  });
  it('a match: its day\'s Slate, it outlined, on a Slate that has it', () => {
    const m = model.byDay.get(made)![0]!;
    expect(matchDaySearch(base, m, model)).toBe(`?view=slate&day=${made}&games=${m.id}`);
    const other = model.snap.matches.find((x) => x.c === 'uefa.champions' && !model.followed.has(x.h) && !model.followed.has(x.a));
    if (other) expect(matchDaySearch(base, other, model)).toContain('comp=uefa.champions');
  });
  it('the whole address, the picture\'s file name and the line under it', () => {
    expect(shareUrl('?view=clubs', { origin: 'https://x.app', pathname: '/football/' })).toBe('https://x.app/football/?view=clubs');
    expect(pictureName('Brasileirão table', new Date(2026, 10, 21))).toBe('footykit-brasileirao-table-2026-11-21.png');
    expect(siteAddress({ host: 'x.app', pathname: '/football/' })).toBe('x.app/football');
  });
});
