// FK-138: ESPN's club rosters → the player list the Player page reads (src/data/players.ts). Pure, so it runs in unit
// tests on saved rosters. Only what ESPN gives is kept: a missing field stays missing, nothing is guessed.

import type { Player, PlayersFile, PlayerStats } from '../../src/data/players.ts';

type Stat = { name?: string; value?: number };
export type RosterAthlete = {
  id?: string;
  displayName?: string;
  slug?: string;
  age?: number;
  dateOfBirth?: string;
  citizenship?: string;
  jersey?: string;
  height?: number;
  position?: { name?: string; abbreviation?: string };
  statistics?: { splits?: { categories?: { name?: string; stats?: Stat[] }[] } };
};
export type RosterJson = { team?: { id?: string; displayName?: string; abbreviation?: string }; athletes?: RosterAthlete[] };

/** One club's roster as the job fetched it: `json` null = ESPN gave no roster (an error or an empty list). */
export interface RawRoster { league: string; team: string; json: RosterJson | null }

/** The fields the builder reads, so the raw file (--raw) keeps rosters small. */
export function slimRoster(j: RosterJson): RosterJson {
  const keep = ['general', 'offensive', 'goalKeeping'];
  const stats = ['appearances', 'totalGoals', 'goalAssists', 'saves', 'goalsConceded'];
  return {
    team: j.team && { id: j.team.id, displayName: j.team.displayName, abbreviation: j.team.abbreviation },
    athletes: j.athletes?.map((a) => ({
      id: a.id, displayName: a.displayName, slug: a.slug, age: a.age, dateOfBirth: a.dateOfBirth, citizenship: a.citizenship, jersey: a.jersey, height: a.height,
      position: a.position && { name: a.position.name, abbreviation: a.position.abbreviation },
      statistics: a.statistics?.splits && { splits: { categories: a.statistics.splits.categories?.filter((c) => keep.includes(c.name ?? '')).map((c) => ({ name: c.name, stats: c.stats?.filter((s) => stats.includes(s.name ?? '')).map((s) => ({ name: s.name, value: s.value })) })) } },
    })),
  };
}

const num = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
const str = (x: unknown): string | undefined => (typeof x === 'string' && x.trim() ? x.trim() : undefined);

function statsOf(a: RosterAthlete, keeper: boolean): PlayerStats | undefined {
  const cats = a.statistics?.splits?.categories;
  if (!cats) return undefined;
  const v = (cat: string, name: string) => num(cats.find((c) => c.name === cat)?.stats?.find((s) => s.name === name)?.value);
  const gp = v('general', 'appearances');
  if (gp === undefined) return undefined;
  const out: PlayerStats = { gp };
  if (keeper) {
    const sv = v('goalKeeping', 'saves'), ga = v('goalKeeping', 'goalsConceded');
    if (sv !== undefined) out.sv = sv;
    if (ga !== undefined) out.ga = ga;
  } else {
    const g = v('offensive', 'totalGoals'), as = v('offensive', 'goalAssists');
    if (g !== undefined) out.g = g;
    if (as !== undefined) out.as = as;
  }
  return out;
}

/** One roster entry → a Player, or undefined without an id or a name. */
export function playerOf(a: RosterAthlete, team: string, league: string): Player | undefined {
  const i = str(a.id), n = str(a.displayName);
  if (!i || !n) return undefined;
  const p: Player = { i, n, t: team, l: league };
  const slug = str(a.slug); if (slug) p.s = slug;
  const pos = str(a.position?.abbreviation);
  if (pos) p.p = pos;
  const posName = str(a.position?.name); if (posName && !['G', 'D', 'M', 'F'].includes(pos ?? '')) p.pn = posName;
  const age = num(a.age); if (age !== undefined && age > 0) p.a = age;
  const dob = str(a.dateOfBirth)?.slice(0, 10); if (dob && /^\d{4}-\d{2}-\d{2}$/.test(dob)) p.b = dob;
  const c = str(a.citizenship); if (c) p.c = c;
  const j = str(a.jersey); if (j) p.j = j;
  const h = num(a.height); if (h !== undefined && h > 0) p.h = h;
  const st = statsOf(a, pos === 'G'); if (st) p.st = st;
  return p;
}

export interface PlayersReport { clubs: number; players: number; /** "league team" of each club ESPN gave no roster for */ skipped: string[] }

/** Every roster → the one player file. A club whose roster is missing or empty is skipped and listed, never guessed. */
export function buildPlayers(rosters: RawRoster[], generatedAt: string, clubName: (id: string) => { n: string; a: string } | undefined): { file: PlayersFile; report: PlayersReport } {
  const players: Player[] = [];
  const clubs: PlayersFile['clubs'] = {};
  const skipped: string[] = [];
  const seen = new Set<string>();
  for (const r of rosters) {
    const list = r.json?.athletes ?? [];
    const got = list.map((a) => playerOf(a, r.team, r.league)).filter((p): p is Player => !!p);
    if (!got.length) { skipped.push(`${r.league} ${clubName(r.team)?.n ?? r.json?.team?.displayName ?? r.team}`); continue; }
    const name = clubName(r.team) ?? (r.json?.team?.displayName ? { n: r.json.team.displayName, a: r.json.team.abbreviation ?? r.json.team.displayName.slice(0, 3).toUpperCase() } : undefined);
    if (name) clubs[r.team] = name;
    // a player listed by two clubs (a loan both list) is kept once, at the first club met
    for (const p of got) if (!seen.has(p.i)) { seen.add(p.i); players.push(p); }
  }
  return { file: { v: 1, generatedAt, clubs, players }, report: { clubs: Object.keys(clubs).length, players: players.length, skipped } };
}
