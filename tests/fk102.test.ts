// FK-102: the streak and last 5 of every team shown. The job reads each other team's own schedule and keeps only the
// played games a shown match reaches back to; the app merges them; a team the source gives nothing for has no line.
import { describe, expect, it } from 'vitest';
import { formExtras, lineDepth } from '../scripts/snapshot/formExtras';
import type { EspnEvent } from '../src/data/espn';
import { formAt, noResults, noResultsText, playedUpTo } from '../src/data/form';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { streakAt, streakGames } from '../src/data/streak';

const day = (n: number) => `2026-0${1 + Math.floor(n / 28)}-${String(1 + (n % 28)).padStart(2, '0')}T18:00Z`;
const M = (id: string, n: number, h: string, a: string, hs?: number, as?: number, c = 'uefa.europa'): Match =>
  ({ id, t: day(n), c, st: hs === undefined ? 'pre' : 'post', h, a, ...(hs === undefined ? {} : { hs, as }) });

/** An ESPN event as a team's schedule gives it. */
function ev(id: string, n: number, h: string, a: string, hs: number, as: number, slug = 'aze.1'): EspnEvent {
  const side = (t: string, homeAway: string, score: number) => ({ homeAway, score: { value: score, displayValue: String(score) }, team: { id: t, abbreviation: t.toUpperCase(), displayName: `Team ${t}` } });
  return { id, date: day(n), league: { slug, name: `League ${slug}` }, competitions: [{ id, date: day(n), status: { type: { state: 'post', completed: true, name: 'STATUS_FULL_TIME' } }, competitors: [side(h, 'home', hs), side(a, 'away', as)] }] } as unknown as EspnEvent;
}

describe('lineDepth: a line needs its last 5 and its whole streak run', () => {
  it('5 when the run is shorter, the run when longer', () => {
    const wins = Array.from({ length: 8 }, (_, i) => M(`w${i}`, i, 'x', 'y', 2, 0));
    expect(lineDepth(wins.slice(0, 3), 'x')).toBe(5);
    expect(lineDepth(wins, 'x')).toBe(8);
    expect(lineDepth([], 'x')).toBe(0);
  });
});

describe('formExtras: the job keeps only the games a shown match reaches back to', () => {
  // Sabah ('sab') plays one shown match (a Europa League game, in the snapshot) on day 20; its schedule gives 12
  // league games before it, a qualifier already in the snapshot, and one game after it
  const shown = M('e1', 20, 'sab', 'arsenal', 1, 1);
  const inSnap = M('q1', 3, 'sab', 'zzz', 0, 2, 'uefa.europa_qual');
  const league = Array.from({ length: 12 }, (_, i) => ev(`L${i}`, 5 + i, 'sab', `o${i}`, i < 9 ? 0 : 3, 1));
  const after = ev('L99', 25, 'sab', 'o99', 1, 0);
  const feeds = [{ id: 'sab', events: [...league, ev('q1', 3, 'sab', 'zzz', 0, 2, 'uefa.europa_qual'), after, ev('F1', 4, 'sab', 'fr', 5, 0, 'club.friendly')] }];
  const x = formExtras([inSnap, shown], new Set(['arsenal']), feeds);

  it('keeps the last 5 before the shown match (through it: it is played), none after it, no friendlies, nothing already in the snapshot', () => {
    // through e1 (a draw): L8 (loss) … L11 (wins x3), e1 → last 5 = L8 L9 L10 L11 e1; the run is 1 (one draw)
    expect(x.more.map((m) => m.id)).toEqual(['L8', 'L9', 'L10', 'L11']);
    expect(x.more.every((m) => m.v === undefined && m.city === undefined)).toBe(true);
  });
  it('names the opponents and competitions it brings in', () => {
    expect(x.teams.map((t) => t.id).sort()).toEqual(['o10', 'o11', 'o8', 'o9', 'sab']);
    expect(x.comps).toEqual([{ slug: 'aze.1', code: '1', name: 'League aze.1', kind: 'cup' }]);
  });
  it('a long streak keeps every game of the run', () => {
    const wins = Array.from({ length: 9 }, (_, i) => ev(`W${i}`, i + 1, 'sab', `o${i}`, 2, 0));
    const y = formExtras([M('e2', 15, 'sab', 'arsenal')], new Set(['arsenal']), [{ id: 'sab', events: wins }]);
    expect(y.more).toHaveLength(9);
  });
  it('a schedule that could not be read: the team goes in noForm, nothing is kept for it', () => {
    const z = formExtras([shown], new Set(['arsenal']), [{ id: 'sab', events: null }]);
    expect(z).toMatchObject({ more: [], noForm: ['sab'] });
  });
  it('followed clubs are skipped (their own feeds are read in full already)', () => {
    expect(formExtras([shown], new Set(['arsenal']), [{ id: 'arsenal', events: [ev('A1', 1, 'arsenal', 'b', 1, 0)] }]).more).toEqual([]);
  });
});

describe('the app: every team has a line, merged from the snapshot and the extra results', () => {
  const club = { id: 'arsenal', abbr: 'ARS', name: 'Arsenal', short: 'Arsenal', league: 'eng.1', region: 'europe' } as const;
  const snapOf = (matches: Match[], more: Match[], noForm: string[] = []): Snapshot => ({
    v: 1, generatedAt: '', season: '', clubs: [club], teams: {}, comps: {}, matches, tables: {}, more, noForm,
  });
  const shown = M('e1', 20, 'arsenal', 'sab');
  const more = [M('x1', 10, 'sab', 'p', 0, 1), M('x2', 11, 'q', 'sab', 0, 2), M('x3', 12, 'sab', 'r', 3, 0), M('x4', 13, 's', 'sab', 1, 1), M('x5', 14, 'sab', 't', 2, 1), M('x6', 15, 'sab', 'u', 4, 0)];

  it('a team that is not followed gets its last 5 and streak, going into the match', () => {
    const model = buildModel(snapOf([shown], more));
    expect(formAt(model, 'sab', shown)).toMatchObject({ last5: ['W', 'W', 'D', 'W', 'W'], streak: 'W2' });
    expect(streakAt(model, 'sab', shown)).toEqual({ kind: 'W', n: 2 });
    expect(streakGames(model, 'sab', shown).map((g) => g.m.id)).toEqual(['x6', 'x5']);
    expect(noResults(model, 'sab')).toBe(false);
  });
  it('a team with no played game anywhere: no line, and it says why', () => {
    const model = buildModel(snapOf([shown], []));
    expect(formAt(model, 'sab', shown).last5).toEqual([]);
    expect(streakAt(model, 'sab', shown)).toBeUndefined();
    expect(noResults(model, 'sab')).toBe(true);
  });
  it('a team whose schedule could not be read: no line even with some games in the snapshot (never a partial one)', () => {
    const model = buildModel(snapOf([M('c1', 5, 'sab', 'arsenal', 1, 0), shown], [], ['sab']));
    expect(playedUpTo(model, 'sab', shown)).toEqual([]);
    expect(noResults(model, 'sab')).toBe(true);
  });
  it('the hover: an open cup slot (ESPN\'s "TBD Home") is no team yet; any other team has no results from the source', () => {
    const model = buildModel({ ...snapOf([shown], []), teams: { tbd: { id: 'tbd', abbr: 'TBD Home', name: 'TBD Home', short: 'TBD Home' }, sab: { id: 'sab', abbr: 'SAB', name: 'Sabah FK', short: 'Sabah' } } });
    expect(noResultsText(model, 'tbd')).toBe('Team not known yet');
    expect(noResultsText(model, 'sab')).toBe('Sabah FK: no results from the source');
  });
  it('a followed club is unchanged', () => {
    const model = buildModel(snapOf([M('c1', 5, 'sab', 'arsenal', 1, 0), shown], more));
    expect(formAt(model, 'arsenal', shown)).toMatchObject({ last5: ['L'], streak: 'L1' });
    expect(noResults(model, 'arsenal')).toBe(false);
  });
});
