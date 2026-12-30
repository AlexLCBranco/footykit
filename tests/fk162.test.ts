// FK-162: injury news: the Fantasy Premier League's answer (tests/fixtures/fpl.json: the real one of 2026-12-30, cut to
// Arsenal, Brighton, Coventry and Liverpool) → the snapshot, and what the app says about it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FPL_CLUBS } from '../config/injurySources.ts';
import { injuredPlayer, injuriesOf, keepLastNews, returnDay, slimFpl, type FplJson } from '../scripts/snapshot/injuries.ts';
import { agoText, chipText, clubInjuries, newsCounts, nextAgo, reasonText, returnText } from '../src/data/injuries';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';

const fpl = JSON.parse(readFileSync('tests/fixtures/fpl.json', 'utf8')) as FplJson;
const snap = JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as Snapshot;
const AT = '2026-12-30T07:33:00.000Z';
const { news, unknown } = injuriesOf({ at: AT, json: fpl })!;
const model = buildModel({ ...snap, injuries: { 'eng.1': news } }, 'UTC');
const ARS = '359', LIV = '364', COV = '388', CHE = '363', BARCELONA = '83';
const player = (status: string, text: string) => injuredPlayer({ team: 1, status, first_name: 'A', second_name: 'B', news: text }, AT);

describe('the source’s answer', () => {
  it('knows every Premier League club of the season', () => {
    expect(unknown).toEqual([]);
    expect(Object.keys(news.by).sort()).toEqual(snap.clubs.filter((c) => c.league === 'eng.1').map((c) => c.id).sort());
    expect(new Set(Object.values(FPL_CLUBS)).size).toBe(20);
    expect(snap.teams['359']!.name).toBe('Arsenal');
  });
  it('keeps the injured and the doubtful, out first; not the banned, the sold or the fit', () => {
    expect(news.by[ARS]).toEqual([{ n: 'Bukayo Saka', w: 'Thigh injury', b: '2027-01-02' }]);
    const liv = news.by[LIV]!;
    expect(liv.map((p) => p.d ?? 0)).toEqual([0, 0, 0, 0, 0, 1, 1, 1]);
    expect(liv).toContainEqual({ n: 'Virgil van Dijk', d: 1, w: 'Knee injury', c: 50 });
    expect(liv.map((p) => p.n).join()).not.toMatch(/Kerkez|Jones/);
    expect(news.by[CHE]).toEqual([]);
  });
  it('reads the words after the reason; words it does not know stay as they are', () => {
    expect(player('i', 'Hip injury - Unknown return date')).toEqual({ n: 'A B', w: 'Hip injury' });
    expect(player('d', 'Knock - 75% chance of playing')).toEqual({ n: 'A B', d: 1, w: 'Knock', c: 75 });
    expect(player('i', 'Away for the birth of a child')).toEqual({ n: 'A B', w: 'Away for the birth of a child' });
    expect(player('i', 'Back injury - Expected back soon')).toEqual({ n: 'A B', w: 'Back injury - Expected back soon' });
    expect(player('i', '')).toEqual({ n: 'A B' });
    expect(player('s', 'Suspended until 2 Jan')).toBeUndefined();
  });
  it('gives a return day its year, also over New Year', () => {
    expect(returnDay('2 Jan', AT)).toBe('2027-01-02');
    expect(returnDay('28 Dec', AT)).toBe('2026-12-28');
    expect(returnDay('28 Dec', '2027-01-03T00:00:00Z')).toBe('2026-12-28');
    expect(returnDay('31 Feb', AT)).toBeUndefined();
  });
  it('an answer that is not the whole game is no answer, never "nobody is injured"', () => {
    expect(slimFpl({})).toBeNull();
    expect(slimFpl({ teams: fpl.teams, elements: [] })).toBeNull();
    const all = { teams: fpl.teams, elements: [...fpl.elements!, ...Array.from({ length: 300 }, () => ({ team: 1, status: 'a' }))] };
    expect(injuriesOf({ at: AT, json: slimFpl(all) })!.news).toEqual(news);
    expect(injuriesOf({ at: AT, json: null })).toBeUndefined();
  });
  it('a club the config does not know is named, and has no news', () => {
    const x = injuriesOf({ at: AT, json: { teams: [...fpl.teams!, { id: 21, code: 999, name: 'Newtown' }], elements: [...fpl.elements!, { team: 21, status: 'i', web_name: 'X' }] } })!;
    expect(x.unknown).toEqual(['Newtown']);
    expect(x.news).toEqual(news);
  });
  it('no answer this time: the last news stays with its own time, a week at most', () => {
    const now = (t: string) => ({ ...snap, generatedAt: t }) as Snapshot;
    const last = { ...snap, injuries: { 'eng.1': news } };
    const soon = now('2026-12-30T10:33:00Z');
    expect(keepLastNews(soon, last)).toBe(true);
    expect(soon.injuries!['eng.1']!.at).toBe(AT);
    const late = now('2027-01-07T10:33:00Z');
    expect(keepLastNews(late, last)).toBe(false);
    expect(late.injuries).toBeUndefined();
    expect(keepLastNews(now(AT), undefined)).toBe(false);
  });
});

describe('what the app says', () => {
  it('nothing for a club whose league has no source, or without news', () => {
    expect(model.team(BARCELONA).name).toBe('Barcelona');
    expect(clubInjuries(model, BARCELONA)).toBeUndefined();
    expect(clubInjuries(buildModel(snap, 'UTC'), ARS)).toBeUndefined();
  });
  it('the chip counts who is out; only maybes are said as such; nobody: no chip', () => {
    expect(chipText(clubInjuries(model, COV)!)).toBe('4 out');
    expect(chipText(clubInjuries(model, CHE)!)).toBeUndefined();
    // back by the match's day: maybe there, out before it
    expect(chipText(clubInjuries(model, ARS, '2027-01-01')!)).toBe('1 out');
    expect(chipText(clubInjuries(model, ARS, '2027-01-02')!)).toBe('1 maybe');
  });
  it('only for a match still to be played, in the next 7 days', () => {
    const m = (t: string, st = 'pre') => ({ t, st }) as Match;
    const now = Date.parse(AT);
    expect(newsCounts(m('2027-01-05T20:00Z'), now)).toBe(true);
    expect(newsCounts(m('2027-01-09T20:00Z'), now)).toBe(false);
    expect(newsCounts(m('2026-12-30T07:00Z', 'in'), now)).toBe(false);
    expect(newsCounts(m('2026-12-29T07:00Z', 'post'), now)).toBe(false);
  });
  it('plain words', () => {
    expect(reasonText({ n: 'A', w: 'Thigh injury' })).toBe('thigh injury');
    expect(reasonText({ n: 'A', w: 'Knock' })).toBe('a knock (a small injury)');
    expect(returnText({ n: 'A', b: '2027-01-02' }, '2026-12-30')).toBe('should be back Jan 2');
    expect(returnText({ n: 'A', b: '2027-01-02' }, '2027-01-03')).toBe('should have been back Jan 2');
    expect(returnText({ n: 'A', d: 1, c: 75 }, '2026-12-30')).toBe('will probably play (75% chance)');
    expect(returnText({ n: 'A', d: 1, c: 25 }, '2026-12-30')).toBe('will probably not play (25% chance)');
    expect(returnText({ n: 'A' }, '2026-12-30')).toBe('no return date yet');
  });
  it('how long ago it was checked', () => {
    const now = (h: number) => Date.parse(AT) + h * 3_600_000;
    expect([0.5, 1, 3.9, 47, 50].map((h) => agoText(AT, now(h)))).toEqual(['less than 1 hour ago', '1 hour ago', '3 hours ago', '47 hours ago', '2 days ago']);
    expect(nextAgo(AT, now(3.75))).toBe(900_000);
  });
});
