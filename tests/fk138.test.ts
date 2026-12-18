// FK-138: the player list built from saved ESPN rosters (tests/fixtures/rosters.json: Flamengo, Arsenal, Manchester
// City, from scripts/make-players-fixture.ts), the search, the line about a player, his ESPN links, Recent, and the
// Player page's address and title.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildPlayers, playerOf, type RawRoster } from '../scripts/snapshot/players';
import { espnLinks, lineParts, pushRecent, readRecent, RECENT_KEY, searchPlayers, seasonText, type Player } from '../src/data/players';
import { pageFromSearch, pagePart, pageSearch, playerPage, rememberPlayerName, defaultPage, isPage } from '../src/components/page';
import { sectionOf, subItems, TOOLS } from '../src/components/nav';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const rosters = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/rosters.json'), 'utf8')) as RawRoster[];
const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const clubName = (id: string) => { const t = snap.teams[id]; return t && { n: t.name, a: t.abbr }; };
const { file, report } = buildPlayers(rosters, '2026-12-18T00:00:00Z', clubName);
const byName = (n: string) => file.players.find((p) => p.n === n)!;

class MemStorage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe('FK-138 the job: rosters → the player list', () => {
  it('keeps every player of every roster, with his club and league', () => {
    expect(report.skipped).toEqual([]);
    expect(report.clubs).toBe(3);
    expect(file.players.length).toBeGreaterThan(90);
    expect(byName('Agustín Rossi')).toMatchObject({ i: '215388', t: '819', l: 'bra.1', p: 'G', c: 'Argentina', j: '1', h: 76, b: '1995-08-21' });
    expect(byName('Erling Haaland')).toMatchObject({ t: '382', l: 'eng.1', p: 'F' });
    expect(file.clubs['819']).toEqual({ n: 'Flamengo', a: 'FLA' });
  });
  it('skips a club ESPN gives no roster for (an error or an empty list) and lists it, never guessing', () => {
    const r = buildPlayers([...rosters, { league: 'eng.1', team: '349', json: null }, { league: 'bra.1', team: '3454', json: { athletes: [] } }], 'x', clubName);
    expect(r.report.skipped).toEqual([`eng.1 ${snap.teams['349']!.name}`, `bra.1 ${snap.teams['3454']!.name}`]);
    expect(r.file.players.length).toBe(file.players.length);
    expect(r.file.clubs['349']).toBeUndefined();
  });
  it('keeps a player listed by two clubs once', () => {
    const r = buildPlayers([rosters[0]!, { ...rosters[0]!, team: '6086' }], 'x', clubName);
    expect(r.file.players.length).toBe(new Set(r.file.players.map((p) => p.i)).size);
    expect(r.file.players.every((p) => p.t === '819')).toBe(true);
  });
  it('leaves out what ESPN does not give', () => {
    const p = playerOf({ id: '1', displayName: 'Nobody Known' }, '819', 'bra.1')!;
    expect(p).toEqual({ i: '1', n: 'Nobody Known', t: '819', l: 'bra.1' });
    expect(playerOf({ displayName: 'No Id' }, '819', 'bra.1')).toBeUndefined();
  });
});

describe('FK-138 search', () => {
  it('finds by part of a name, any case, without accents', () => {
    expect(searchPlayers(file.players, 'rossi').map((p) => p.n)).toContain('Agustín Rossi');
    expect(searchPlayers(file.players, 'AGUSTIN')[0]!.n).toBe('Agustín Rossi');
    expect(searchPlayers(file.players, 'vitao')[0]!.n).toBe('Vitão');
    expect(searchPlayers(file.players, 'haal')[0]!.n).toBe('Erling Haaland');
    expect(searchPlayers(file.players, 'erling haa')[0]!.n).toBe('Erling Haaland');
  });
  it('needs 2 letters; nothing found is an empty list', () => {
    expect(searchPlayers(file.players, 'a')).toEqual([]);
    expect(searchPlayers(file.players, 'xyzq')).toEqual([]);
  });
  it('a name starting with the text comes first', () => {
    const mk = (i: string, n: string, l = 'eng.1'): Player => ({ i, n, t: '359', l });
    const list = [mk('1', 'Carlos Alberto'), mk('2', 'Alberto Moleiro', 'bra.1'), mk('3', 'Gilberto')];
    expect(searchPlayers(list, 'albert').map((p) => p.n)).toEqual(['Alberto Moleiro', 'Carlos Alberto']);
    // equally good matches: footykit's league order, then the name
    expect(searchPlayers(list, 'berto').map((p) => p.n)).toEqual(['Carlos Alberto', 'Gilberto', 'Alberto Moleiro']);
    expect(searchPlayers(file.players, 'andrew')[0]!.n).toBe('Andrew');
  });
  it('two players of the same name are both listed, each with his own club and league', () => {
    const twin: Player = { ...byName('Agustín Rossi'), i: '999', t: '359', l: 'eng.1' };
    const r = searchPlayers([...file.players, twin], 'agustin rossi');
    expect(r.map((p) => [p.i, p.t, p.l])).toEqual([['999', '359', 'eng.1'], ['215388', '819', 'bra.1']]);
  });
});

describe('FK-138 the line about him', () => {
  const text = (p: Player) => lineParts(p).map((x) => x.text).join(' · ');
  it('an outfield player: position, age, country, shirt, height, games, goals, assists', () => {
    const p = byName('Erling Haaland');
    expect(text(p)).toBe('Forward · 26 years old · Norway · #9 · 1.96 m · this season: 15 games, 13 goals, 0 assists');
    expect(lineParts(p).find((x) => x.key === 'age')!.tip).toBe('Born 21 July 2000');
  });
  it('a goalkeeper: games, saves, goals let in', () => {
    expect(seasonText(byName('Agustín Rossi'))).toBe('this season: 37 games, 100 saves, 31 goals let in');
    expect(seasonText({ ...byName('Andrew'), st: { gp: 1, sv: 1, ga: 1 } })).toBe('this season: 1 game, 1 save, 1 goal let in');
  });
  it('missing fields are left out: nothing invented, never "undefined"', () => {
    const p: Player = { i: '1', n: 'Only Name', t: '819', l: 'bra.1', a: 19 };
    expect(text(p)).toBe('19 years old');
    expect(lineParts(p)[0]!.tip).toBeUndefined();
    expect(text({ i: '2', n: 'X', t: '819', l: 'bra.1' })).toBe('');
    for (const q of file.players) expect(text(q)).not.toMatch(/undefined|NaN|null/);
  });
  it('the ESPN links are the addresses ESPN\'s roster lists for him', () => {
    expect(espnLinks(byName('Agustín Rossi')).map((l) => [l.label, l.href])).toEqual([
      ['Overview', 'https://www.espn.com/soccer/player/_/id/215388/agustin-rossi'],
      ['Stats', 'https://www.espn.com/soccer/player/stats/_/id/215388/agustin-rossi'],
      ['Matches', 'https://www.espn.com/soccer/player/matches/_/id/215388/agustin-rossi'],
      ['Transfers', 'https://www.espn.com/soccer/player/transfers/_/id/215388/agustin-rossi'],
      ['News', 'https://www.espn.com/soccer/player/news/_/id/215388/agustin-rossi'],
    ]);
  });
});

describe('FK-138 Recent', () => {
  it('keeps the last 12 opened, newest first, no repeats', () => {
    const s = new MemStorage() as unknown as Storage;
    for (let i = 1; i <= 14; i++) pushRecent(String(i), s);
    pushRecent('10', s);
    const r = readRecent(s);
    expect(r).toHaveLength(12);
    expect(r[0]).toBe('10');
    expect(r).not.toContain('1');
    expect(r).not.toContain('2');
    expect(r.filter((x) => x === '10')).toHaveLength(1);
  });
  it('a broken value reads as empty', () => {
    const s = new MemStorage() as unknown as Storage;
    s.setItem(RECENT_KEY, '{oops');
    expect(readRecent(s)).toEqual([]);
  });
});

describe('FK-138 the page', () => {
  const model = buildModel(snap, 'America/Sao_Paulo');
  const base = defaultPage('2026-11-21');
  it('each player has his own address, read back on a reload', () => {
    const p = playerPage(base, '215388');
    expect(pageSearch(p)).toBe('?view=player&id=215388');
    expect(pageFromSearch('?view=player&id=215388', '2026-11-21', model)).toMatchObject({ view: 'player', pid: '215388' });
    expect(pageFromSearch('?view=player', '2026-11-21', model).pid).toBeUndefined();
    expect(pageFromSearch('?view=player&id=abc', '2026-11-21', model).pid).toBeUndefined();
    expect(isPage(p)).toBe(true);
  });
  it('tab title: "Player", then his name once known', () => {
    expect(pagePart(playerPage(base), model)).toBe('Player');
    rememberPlayerName('215388', 'Agustín Rossi');
    expect(pagePart(playerPage(base, '215388'), model)).toBe('Player · Agustín Rossi');
  });
  it('is under Tools', () => {
    expect(TOOLS.map((t) => t[0])).toContain('player');
    const p = playerPage(base, '1');
    expect(sectionOf(p)).toBe('tools');
    expect(subItems(p, model, '2026-11-21').find((x) => x.value === 'player')).toMatchObject({ on: true, label: 'Player' });
  });
});
