// FK-79: certain tags and "can settle" chips, on recorded end-of-season data (public/history/, ESPN's past seasons).
// Checks: the tags appear on the day each became certain (the real 2024-25 Premier League dates) and never earlier;
// every claim made on any day holds at the end of the season and in random completions of the matches left.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LeagueSlug } from '../config/season';
import type { HistSeason } from '../src/data/history';
import { claimsFor, leagueState, matchStakes, surelyBelow, surelyTop, type LeagueState } from '../src/data/stakes';

const dir = join(import.meta.dirname, '..', 'public', 'history');
const season = (c: string, y: number) => JSON.parse(readFileSync(join(dir, c, `${y}.json`), 'utf8')) as HistSeason;

function setup(comp: LeagueSlug, year: number) {
  const s = season(comp, year);
  const members = s.tables[0]!.rows.map((r) => r.team);
  const league = s.matches.filter((m) => !m.r);
  const byName = (n: string) => Object.values(s.teams).find((t) => t.short === n || t.name === n)!.id;
  const name = (id: string) => s.teams[id]?.short ?? id;
  const days = [...new Set(league.map((m) => m.t.slice(0, 10)))].sort();
  /** the state after every match of `day` (UTC) and before the next day */
  const after = (day: string) => leagueState(members, league, Date.parse(`${day}T23:59:59Z`));
  return { s, members, league, byName, name, days, after };
}

describe('the 2024-25 Premier League: each tag on the day it became certain, never earlier', () => {
  const { byName, name, after } = setup('eng.1', 2024);
  const tags = (day: string, team: string) => claimsFor(after(day), 'eng.1', byName(team), name).map((c) => c.tag);
  it('Southampton relegated on 6 April 2025 (7 matches left), not the day before', () => {
    expect(tags('2025-04-05', 'Southampton')).not.toContain('Relegated');
    expect(tags('2025-04-06', 'Southampton')).toContain('Relegated');
  });
  it('Leicester relegated on 20 April, Ipswich on 26 April', () => {
    expect(tags('2025-04-19', 'Leicester')).not.toContain('Relegated');
    expect(tags('2025-04-20', 'Leicester')).toContain('Relegated');
    expect(tags('2025-04-25', 'Ipswich')).not.toContain('Relegated');
    expect(tags('2025-04-26', 'Ipswich')).toContain('Relegated');
  });
  it('Liverpool champions on 27 April (beat Spurs 5-1), not the day before', () => {
    expect(tags('2025-04-26', 'Liverpool')).not.toContain('Champions');
    expect(tags('2025-04-27', 'Liverpool')).toEqual(['Champions']);
  });
  it('Liverpool v Spurs could settle the title: a win or a draw, not a loss', () => {
    const st = after('2025-04-26');
    const s = matchStakes(st, 'eng.1', byName('Liverpool'), byName('Spurs'), name)!;
    expect(s.byResult.map((r) => [r.res, r.claims.map((c) => `${name(c.team)}: ${c.claim.tag}`)])).toEqual([
      ['H', ['Liverpool: Champions']],
      ['D', ['Liverpool: Champions']],
    ]);
  });
});

/** Points at the end of a completion of the matches left (each a random win, draw or loss). */
function complete(st: LeagueState, rnd: () => number): Map<string, number> {
  const pts = new Map(st.pts);
  for (const [h, a] of st.left) {
    const r = rnd();
    if (r < 0.4) pts.set(h, pts.get(h)! + 3); else if (r < 0.7) { pts.set(h, pts.get(h)! + 1); pts.set(a, pts.get(a)! + 1); } else pts.set(a, pts.get(a)! + 3);
  }
  return pts;
}
/** Does the claim hold in these final points (points only: a tie counts against "top", in favour of "below")? */
function holds(pts: Map<string, number>, team: string, k: number, top: boolean): boolean {
  const mine = pts.get(team)!;
  const others = [...pts].filter(([t]) => t !== team);
  return top ? others.filter(([, p]) => p >= mine).length < k : others.filter(([, p]) => p > mine).length >= k;
}
function seeded(seed: number) { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }

const SEASONS: [LeagueSlug, number][] = [['eng.1', 2024], ['eng.1', 2023], ['esp.1', 2023], ['ita.1', 2024], ['ger.1', 2023], ['fra.1', 2024], ['bra.1', 2025]];

describe('never wrong: every claim on every day holds at the real end and in random completions', () => {
  for (const [comp, year] of SEASONS) {
    it(`${comp} ${year}`, () => {
      const { members, days, after, name } = setup(comp, year);
      const final = after(days[days.length - 1]!).pts;
      const rnd = seeded(year);
      let made = 0;
      // the last third of the season, where claims appear (earlier days: a sample)
      for (const [i, day] of days.entries()) {
        if (i < days.length * 0.6 && i % 5) continue;
        const st = after(day);
        const sims = Array.from({ length: 20 }, () => complete(st, rnd));
        for (const t of members) {
          for (const c of claimsFor(st, comp, t, name)) {
            made++;
            const top = c.good;
            const k = c.kind === 'champion' ? 1 : c.k;
            expect(holds(final, t, k, top), `${day} ${name(t)} ${c.tag}`).toBe(true);
            for (const p of sims) expect(holds(p, t, k, top), `${day} ${name(t)} ${c.tag} (simulated)`).toBe(true);
          }
        }
      }
      expect(made).toBeGreaterThan(20);
    }, 120_000);
  }
});

describe('the search: linked matches between the other teams', () => {
  // A, B, C and X: X has 8 points with no match left; A, B and C have 4 and play each other once (A-B, B-C, C-A).
  // Each of A, B, C could reach 10 on its own, but they can't all reach 8: that needs 12 more points and 3 matches give at most 9.
  const st: LeagueState = { members: ['X', 'A', 'B', 'C'], pts: new Map([['X', 8], ['A', 4], ['B', 4], ['C', 4]]), left: [['A', 'B'], ['B', 'C'], ['C', 'A']] };
  it('X is surely in the top 3 (at most two of A, B, C reach 8), though each could pass it', () => {
    expect(surelyTop(st, 'X', 3)).toBe(true);
    expect(surelyTop(st, 'X', 2)).toBe(false);
  });
  it('surelyBelow: A can\'t be top 1 only if two teams surely end above 10: never here', () => {
    expect(surelyBelow(st, 'A', 1)).toBe(false);
  });
});

describe('league table tags now', () => {
  it('a finished season: the champion is tagged Champions, the relegated Relegated', () => {
    const { s, after, days, name } = setup('eng.1', 2024);
    const st = after(days[days.length - 1]!);
    const rows = s.tables[0]!.rows;
    expect(claimsFor(st, 'eng.1', rows[0]!.team, name).map((c) => c.tag)).toEqual(['Champions']);
    for (const r of rows.slice(-3)) expect(claimsFor(st, 'eng.1', r.team, name).map((c) => c.tag)).toContain('Relegated');
  });
});
