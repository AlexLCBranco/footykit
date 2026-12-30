// Raw ESPN payloads → the Snapshot the app reads (src/data/snapshot.ts). Pure: the fetching lives in
// scripts/update-snapshot.ts, so this runs in unit tests on recorded payloads.

import { COMPETITIONS as COMPS_KNOWN, DROPPED, compInfo, type CompKind } from '../../config/competitions.ts';
import { EUROPE_SEASON_YEAR, FOLLOWED, SEASON_ID, type LeagueSlug } from '../../config/season.ts';
import { slimMatch, teamsOf, type EspnEvent } from '../../src/data/espn.ts';
import { isCalendarComp } from '../../src/data/seasonYear.ts';
import { formExtras } from './formExtras.ts';
import { injuriesOf, type RawInjuries } from './injuries.ts';
import { yearOfEvent } from './season.ts';
import type { Club, Comp, Leader, Leaders, Match, Snapshot, Table, Team } from '../../src/data/snapshot.ts';

export interface TeamLite { id: string; abbreviation: string; displayName: string; shortDisplayName?: string }

export interface RawInput {
  generatedAt: string;
  /** each followed league's (and the `ifIn` competition's) team list */
  teamLists: Record<string, TeamLite[]>;
  /** every followed club's feed, played and to come, any order, duplicates allowed */
  feeds: EspnEvent[];
  /** competition scoreboards, already limited to this season */
  boards: { slug: string; events: EspnEvent[]; /** FK-143: the season's ESPN year; absent in raw files saved before */ year?: number }[];
  standings: { slug: string; json: StandingsJson }[];
  /** FK-102: every other team's own schedule (null: it could not be read); absent in raw files saved before FK-102 */
  teamFeeds?: { id: string; events: EspnEvent[] | null }[];
  /** FK-121: each followed league's statistics answer (top scorers and assists); absent in raw files saved before */
  leaders?: { slug: string; json: StatsJson }[];
  /** FK-138: every club's roster (slimmed) in the leagues footykit loads; absent in raw files saved before */
  rosters?: import('./players.ts').RawRoster[];
  /** FK-162: the Fantasy Premier League's answer (slimmed); absent in raw files saved before */
  injuries?: RawInjuries;
}

type LeaderTeam = { id?: string; abbreviation?: string; displayName?: string; shortDisplayName?: string; name?: string };
export type StatsJson = {
  season?: { year?: number };
  stats?: { name?: string; leaders?: { value?: number; athlete?: { id?: string; displayName?: string; team?: LeaderTeam } }[] }[];
};

/** FK-121: ESPN's statistics answer → the top 10 scorers and assist makers. Never invents a number: an entry without a
 * player, a club or a value is skipped, and an answer for another season gives nothing (so last season's numbers never
 * show as this one's). The clubs met are returned too, for the snapshot's team list. */
export function leadersOf(json: StatsJson, seasonYear: number): { leaders: Leaders; teams: Team[] } {
  const teams = new Map<string, Team>();
  const list = (name: string): Leader[] => {
    if (json.season?.year !== seasonYear) return [];
    const out: Leader[] = [];
    for (const l of json.stats?.find((x) => x.name === name)?.leaders ?? []) {
      const t = l.athlete?.team, p = l.athlete?.displayName;
      if (!t?.id || !p || typeof l.value !== 'number' || l.value <= 0) continue;
      const name = t.displayName ?? t.name ?? t.id;
      teams.set(t.id, { id: t.id, abbr: t.abbreviation ?? name.slice(0, 3).toUpperCase(), name, short: t.shortDisplayName ?? name });
      out.push({ p, t: t.id, v: l.value, ...(l.athlete?.id ? { i: l.athlete.id } : {}) });
      if (out.length === 10) break;
    }
    return out;
  };
  return { leaders: { g: list('goalsLeaders'), a: list('assistsLeaders') }, teams: [...teams.values()] };
}

export type StandingsJson = {
  children?: { name?: string; standings?: { entries?: { team: { id: string }; note?: { description?: string; color?: string }; stats?: { name?: string; value?: number }[] }[] } }[];
};

const regionOf = (l: LeagueSlug): Club['region'] => (l === 'bra.1' ? 'southAmerica' : 'europe');

/** The followed clubs, from the config rules and ESPN's current team lists (promotions and this season's
 * Champions League field follow automatically). Throws when an `extraClubs` id is not in its league. */
export function resolveClubs(teamLists: RawInput['teamLists']): Club[] {
  const clubs: Club[] = [];
  const add = (l: LeagueSlug, t: TeamLite) => {
    if (!clubs.some((c) => c.id === t.id)) clubs.push({ id: t.id, abbr: t.abbreviation, name: t.displayName, short: t.shortDisplayName ?? t.displayName, league: l, region: regionOf(l) });
  };
  for (const l of FOLLOWED.allClubsOf) for (const t of teamLists[l] ?? []) add(l, t);
  const inComp = new Set((teamLists[FOLLOWED.ifIn.competition] ?? []).map((t) => t.id));
  for (const l of FOLLOWED.ifIn.leagues) for (const t of teamLists[l] ?? []) if (inComp.has(t.id)) add(l, t);
  for (const x of FOLLOWED.extraClubs) {
    const t = teamLists[x.league]?.find((t) => t.id === x.espnId);
    if (!t) throw new Error(`extra club ${x.espnId} (${x.note}) is not in ${x.league}`);
    add(x.league, t);
  }
  return clubs;
}

export function tablesOf(json: StandingsJson): Table[] {
  return (json.children ?? []).map((g) => ({
    name: g.name ?? '',
    rows: (g.standings?.entries ?? []).map((e) => {
      const s = (n: string) => e.stats?.find((x) => x.name === n)?.value ?? 0;
      const row: Table['rows'][number] = { team: e.team.id, rank: s('rank'), p: s('gamesPlayed'), w: s('wins'), d: s('ties'), l: s('losses'), gf: s('pointsFor'), ga: s('pointsAgainst'), pts: s('points') };
      if (e.note?.description) row.zone = e.note.description;
      if (e.note?.color) row.zc = e.note.color;
      return row;
    }).sort((a, b) => a.rank - b.rank),
  }));
}

const leagueKind = (slug: string) => compInfo(slug).kind === 'league';

/** Fields defined on `b` win over `a` (the club feed carries aggregates and shootouts the scoreboard lacks). */
function mergeMatch(a: Match | undefined, b: Match): Match {
  if (!a) return b;
  const out: Match = { ...a };
  for (const [k, v] of Object.entries(b)) if (v !== undefined) (out as unknown as Record<string, unknown>)[k] = v;
  return out;
}

export interface BuildReport { unknownComps: string[]; droppedPostponed: string[]; /** FK-102: teams shown with no results */ noResults: string[]; /** FK-162: clubs of the injury source that config/injurySources.ts does not know */ unknownInjuryClubs: string[] }

export function buildSnapshot(raw: RawInput): { snapshot: Snapshot; report: BuildReport } {
  const clubs = resolveClubs(raw.teamLists);
  const teams: Record<string, Team> = {};
  for (const c of clubs) teams[c.id] = { id: c.id, abbr: c.abbr, name: c.name, short: c.short };
  const comps: Record<string, Comp> = {};
  const byId = new Map<string, Match>();
  const unknown = new Set<string>();

  // FK-143: a club's feed can hold two seasons at once around New Year: only the season its competition is in counts
  // (a state championship or a super cup has no board: the Brasileirão's year)
  const yearOf = new Map(raw.boards.flatMap((b) => (b.year ? [[b.slug, b.year] as const] : [])));
  const otherSeason = (e: EspnEvent, slug: string) => {
    const year = isCalendarComp(slug) ? yearOf.get(slug) ?? yearOf.get('bra.1') : undefined;
    return year !== undefined && yearOfEvent(e) !== year;
  };

  const take = (e: EspnEvent, slug: string) => {
    if (DROPPED(slug) || otherSeason(e, slug)) return;
    const info = compInfo(slug, e.league?.name);
    comps[slug] ??= { slug, code: info.code, name: info.name, kind: info.kind as CompKind };
    const m = slimMatch(e, slug, leagueKind(slug));
    if (!m) return;
    byId.set(m.id, mergeMatch(byId.get(m.id), m));
    for (const t of teamsOf(e)) teams[t.id] ??= t;
  };
  for (const b of raw.boards) for (const e of b.events) take(e, e.league?.slug ?? b.slug);
  for (const e of raw.feeds) take(e, e.league?.slug ?? '?');
  for (const slug of Object.keys(comps)) if (!(slug in COMPS_KNOWN)) unknown.add(slug);

  // ESPN keeps a postponed event and lists the rescheduled match under a new id: drop the postponed copy then.
  const key = (m: Match) => `${m.c}|${m.h}|${m.a}|${m.r ?? ''}|${m.leg ?? ''}`;
  const live = new Set([...byId.values()].filter((m) => m.st !== 'ppd' && m.st !== 'can').map(key));
  const droppedPostponed: string[] = [];
  for (const m of byId.values()) if (m.st === 'ppd' && live.has(key(m))) { byId.delete(m.id); droppedPostponed.push(m.id); }

  const matches = [...byId.values()].sort((a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id));
  const tables: Record<string, Table[]> = {};
  for (const s of raw.standings) { const t = tablesOf(s.json); if (t.length) tables[s.slug] = t; }

  const snapshot: Snapshot = { v: 1, generatedAt: raw.generatedAt, season: SEASON_ID, clubs, teams, comps, matches, tables };
  for (const s of raw.leaders ?? []) {
    const { leaders, teams: met } = leadersOf(s.json, isCalendarComp(s.slug) ? yearOf.get(s.slug) ?? s.json.season?.year ?? -1 : EUROPE_SEASON_YEAR);
    if (!leaders.g.length && !leaders.a.length) continue;
    (snapshot.leaders ??= {})[s.slug] = leaders;
    for (const t of met) teams[t.id] ??= t;
  }
  const injuries = raw.injuries && injuriesOf(raw.injuries);
  if (injuries) snapshot.injuries = { 'eng.1': injuries.news };
  const noResults: string[] = [];
  if (raw.teamFeeds) {
    const x = formExtras(matches, new Set(clubs.map((c) => c.id)), raw.teamFeeds);
    // the extra games' opponents and competitions, named for the streak pop-up; never in the unknown-competition warning
    for (const t of x.teams) teams[t.id] ??= t;
    for (const c of x.comps) comps[c.slug] ??= c;
    snapshot.more = x.more;
    snapshot.noForm = x.noForm;
    // a team shown in a match with no played game anywhere: five grey squares, listed in the job's log and the report
    const withResult = new Set([...matches, ...x.more].filter((m) => m.st === 'post' && m.hs !== undefined).flatMap((m) => [m.h, m.a]));
    const followed = new Set(clubs.map((c) => c.id));
    for (const id of new Set(matches.flatMap((m) => [m.h, m.a]))) if (!followed.has(id) && !/^TBD\b/i.test(teams[id]?.name ?? '') && (!withResult.has(id) || x.noForm.includes(id))) noResults.push(teams[id]?.name ?? id);
  }
  return { snapshot, report: { unknownComps: [...unknown].sort(), droppedPostponed, noResults: noResults.sort(), unknownInjuryClubs: injuries?.unknown ?? [] } };
}
