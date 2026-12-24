// FK-143: a calendar-year competition's season (Brazil's, CONMEBOL's) is worked out from ESPN's games: the new one shows
// as soon as ESPN has it and the old one is over, the old one's games are out of the live pages, and nothing of an old
// edition's rules passes for the new one's.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { BRA_RULES_YEAR } from '../config/leagues';
import { cupsOf } from '../config/conmebol';
import { domesticCup } from '../config/domesticCups';
import { FIFA_WINDOWS } from '../config/fifa-windows';
import { RULES } from '../config/rules';
import { buildSnapshot, type RawInput } from '../scripts/snapshot/build';
import { currentSeason } from '../scripts/snapshot/season';
import { pageFromSearch } from '../src/components/page';
import { cupGroups, openTies, isPlaceholder } from '../src/data/cups';
import { currentYear } from '../src/data/edition';
import type { EspnEvent } from '../src/data/espn';
import { teamEvents, teamFifaOn } from '../src/data/eventFor';
import { leagueTable } from '../src/data/leagueTable';
import { buildModel } from '../src/data/model';
import { pastSeason } from '../src/data/pastSeries';
import { leaguePosition } from '../src/data/position';
import { compRules } from '../src/data/rules';
import { pickSeason } from '../src/data/seasonYear';
import type { Snapshot } from '../src/data/snapshot';

const read = (f: string) => JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')) as Snapshot;
const s26 = read('snapshot.json'), s27 = read('snapshot-2027.json');
const at = (iso: string) => Date.parse(iso);
const FLA = '819', FOR = '6272', CUPS4 = ['bra.1', 'bra.copa_do_brazil', 'conmebol.libertadores', 'conmebol.sudamericana'];

const ev = (id: string, year: number, t: string, state: 'pre' | 'post', h = FLA, a = '2029', name = `STATUS_${state === 'pre' ? 'SCHEDULED' : 'FULL_TIME'}`): EspnEvent => ({
  id, date: t, season: { year, slug: `${year}-brasileiro-serie-a` }, league: { slug: 'bra.1' },
  competitions: [{ status: { type: { name, state, completed: state === 'post' } }, competitors: [
    { homeAway: 'home', team: { id: h, displayName: h, abbreviation: h }, ...(state === 'post' ? { score: '1' } : {}) },
    { homeAway: 'away', team: { id: a, displayName: a, abbreviation: a }, ...(state === 'post' ? { score: '0' } : {}) }] }],
} as unknown as EspnEvent);

describe('FK-143 which season is on', () => {
  const g26 = { year: 2026, t: '2026-12-03T00:30Z' }, g27 = { year: 2027, t: '2027-01-27T20:00Z' };
  it('the new season once ESPN has it and the old one is over; never before', () => {
    expect(pickSeason([g26, g27], at('2026-12-24'))).toBe(2027);
    expect(pickSeason([g26, g27], at('2026-12-02'))).toBe(2026); // the old one still has a game
    expect(pickSeason([g26, g27], at('2026-12-03T02:00Z'))).toBe(2026); // its last game is on
    expect(pickSeason([g26], at('2026-12-24'))).toBe(2026); // ESPN has no new season yet
    expect(pickSeason([g26, { year: 2026, t: '2027-02-01T00:00Z', off: true }, g27], at('2026-12-24'))).toBe(2027); // a postponed copy left behind
    expect(pickSeason([], at('2026-12-24'))).toBeUndefined();
  });

  it('the job turns by itself, also next year, and keeps last season until ESPN has the new one', async () => {
    const boards: Record<number, EspnEvent[]> = { 2027: [ev('b', 2027, '2027-12-01T20:00Z', 'post')], 2028: [ev('c', 2028, '2028-01-26T20:00Z', 'pre')] };
    const board = async (y: number) => boards[y] ?? [];
    expect((await currentSeason(board, at('2027-11-30'))).year).toBe(2027);
    expect(await currentSeason(board, at('2027-12-20'))).toMatchObject({ year: 2028, events: [{ id: 'c' }] });
    delete boards[2028];
    expect((await currentSeason(board, at('2027-12-20'))).year).toBe(2027);
    expect(await currentSeason(board, at('2028-01-05'))).toMatchObject({ year: 2027, events: [{ id: 'b' }] });
  });

  it('the snapshot keeps a 2027 game and drops a 2026 one, from a board or a club feed', () => {
    const raw = JSON.parse(gunzipSync(readFileSync('tests/fixtures/raw-subset.json.gz')).toString()) as RawInput;
    const state = { ...ev('old-state', 2026, '2026-03-01T20:00Z', 'post'), league: { slug: 'bra.camp.carioca' } } as EspnEvent;
    const { snapshot } = buildSnapshot({ ...raw, boards: [{ slug: 'bra.1', year: 2027, events: [ev('new', 2027, '2027-01-27T20:00Z', 'pre')] }],
      feeds: [ev('old', 2026, '2026-12-02T20:00Z', 'post'), ev('new2', 2027, '2027-02-03T20:00Z', 'pre'), state], teamFeeds: undefined, leaders: undefined });
    expect(snapshot.matches.map((m) => m.id)).toEqual(['new', 'new2']);
  });
});

describe('FK-143 the 2027 seasons in the app', () => {
  const model = buildModel(s27, 'America/Sao_Paulo');
  it('every page reads the season from the snapshot', () => {
    for (const c of CUPS4) { expect(currentYear(c, s26), c).toBe(2026); expect(currentYear(c, s27), c).toBe(2027); }
    expect(currentYear('eng.1', s27)).toBe(2026);
    expect(s27.matches.every((m) => m.t.startsWith('2027'))).toBe(true);
    expect(pastSeason(model, FLA, FOR, 1)).toEqual({ year: 2026, label: '2026' });
  });

  it('20 clubs at zero, the promoted ones in, the relegated ones out, all 380 games, and nobody has a place yet', () => {
    const t = leagueTable(s27, 'bra.1');
    expect(t.rows).toHaveLength(20);
    expect(t.rows.every((r) => r.pts === 0 && r.p === 0 && r.next.length === 3)).toBe(true);
    const names = t.rows.map((r) => s27.teams[r.team]!.name);
    for (const n of ['Fortaleza', 'Juventude', 'Novorizontino', 'Vila Nova']) expect(names).toContain(n);
    for (const n of ['Botafogo', 'Internacional', 'Remo', 'Chapecoense']) expect(names).not.toContain(n);
    expect(new Set(s27.clubs.map((c) => c.id))).toEqual(new Set(t.rows.map((r) => r.team)));
    expect(s27.matches.filter((m) => m.c === 'bra.1')).toHaveLength(380);
    expect(leaguePosition(model, FLA)).toBeUndefined();
    expect(leaguePosition(buildModel(s26), FLA)).toBeDefined();
  });

  it('2026 is in History, with its champion', () => {
    const idx = JSON.parse(readFileSync('public/history/index.json', 'utf8')) as Record<string, { seasons: { year: number; complete: boolean; champion?: string }[] }>;
    for (const c of CUPS4) {
      expect(idx[c]!.seasons.at(-1), c).toMatchObject({ year: 2026, complete: true });
      expect((JSON.parse(readFileSync(`public/history/${c}/2026.json`, 'utf8')) as { year: number }).year).toBe(2026);
    }
    expect(idx['bra.1']!.seasons.at(-1)!.champion).toBe(FLA);
  });

  it("a History address opens its own competition, also one with a number or two dots in its name", () => {
    for (const c of ['bra.1', 'eng.1', 'bra.copa_do_brazil', 'uefa.europa.conf']) expect(pageFromSearch(`?view=history&comp=${c}&season=2026`, '2026-12-24', buildModel(s27))).toMatchObject({ view: 'history', hcomp: c, hseason: 2026 });
    expect(pageFromSearch('?view=history&comp=<x>', '2026-12-24', buildModel(s27)).hcomp).toBe('eng.1');
  });

  it("the FIFA windows stop the league, and the Women's World Cup stops only the Brasileirão", () => {
    const fla = teamEvents(model, FLA);
    for (const d of ['2027-03-25', '2027-06-10', '2027-09-25', '2027-11-10', '2027-07-01']) expect(teamFifaOn(fla, d), d).toBeDefined();
    expect(teamFifaOn(fla, '2027-06-20')).toBeUndefined();
    expect(teamFifaOn(teamEvents(buildModel(s26), '359'), '2027-07-01')).toBeUndefined();
    const stop = FIFA_WINDOWS.find((w) => w.leagues)!;
    expect(s27.matches.filter((m) => m.c === 'bra.1' && m.t.slice(0, 10) >= stop.from && m.t.slice(0, 10) <= stop.to)).toEqual([]);
  });
});

describe('FK-143 rules belong to their year', () => {
  it('2027 never repeats a 2026 day, ground or unconfirmed rule', () => {
    const text = JSON.stringify([cupsOf(2027), domesticCup('bra.copa_do_brazil', 2027)]);
    for (const old of ['2026-11-28', '2026-11-21', '2026-12-06', 'Centenario', 'Meléndez', 'Garrincha', 'Head-to-head']) expect(text, old).not.toContain(old);
    expect(cupsOf(2026)[0]!.final).toEqual({ day: '2026-11-28', venue: 'Estadio Centenario, Montevideo' });
    for (const c of CUPS4) expect(RULES[`${c}@2027`], c).toBeTruthy();
    expect(compRules('conmebol.libertadores', '2027')!.lines.tiebreak!.some((l) => l.unsure)).toBe(true);
  });

  it('the Sudamericana first round is two games in 2027, one in 2026', () => {
    expect([cupsOf(2026)[1]!.singleLeg, cupsOf(2027)[1]!.singleLeg]).toEqual([['First Stage'], []]);
  });

  it('a year nobody has researched shows no rules, no final day', () => {
    for (const c of cupsOf(BRA_RULES_YEAR + 1)) expect(c).toMatchObject({ notKnown: 'all', final: undefined, plain: { qualifying: [], groups: [], places: [] } });
    expect(domesticCup('bra.copa_do_brazil', 2028)!.final).toBeUndefined();
    expect(domesticCup('eng.fa', 2026)!.final!.day).toBe('2027-05-22');
  });

  it("groups not drawn yet are empty; a tie whose other team isn't known is listed once", () => {
    const lib = cupsOf(2027)[0]!;
    expect(cupGroups(s27, lib)).toEqual([]);
    const open = openTies(s27.matches.filter((m) => m.c === lib.slug), 'Second Stage', (id) => isPlaceholder(s27.teams[id]?.name));
    expect(open.map((id) => s27.teams[id]!.short).sort()).toEqual(['Athletico-PR', 'Libertad', 'Táchira'].sort());
  });
});
