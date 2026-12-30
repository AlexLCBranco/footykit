// Snapshot job: fetch ESPN, build the snapshot (scripts/snapshot/build.ts), check it, write it, and with --upload put
// it in Vercel Blob as `footykit/snapshot.json` (one file, overwritten each run; needs BLOB_READ_WRITE_TOKEN).
// Usage: npx tsx scripts/update-snapshot.ts [--out file] [--raw file.json.gz] [--upload]
//   --out  where to write the snapshot (default test-output/snapshot.json)
//   --raw  also save the raw ESPN payloads (gzipped), the input for tests/fixtures (scripts/make-fixture.ts)
//   --from rebuild from raw payloads saved earlier (gzipped) instead of fetching: the fixtures after a builder change
// Exits 1 when the snapshot looks broken (a followed club with no matches, a league without a table), so a bad run
// never replaces a good snapshot.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { DROPPED } from '../config/competitions.ts';
import { FPL_URL } from '../config/injurySources.ts';
import { CONTINENTAL, DOMESTIC_CUPS, EUROPE_SEASON_YEAR, FOLLOWED, LEAGUE_LIST, type LeagueSlug } from '../config/season.ts';
import { SITE, STANDINGS, type EspnEvent } from '../src/data/espn.ts';
import { isCalendarComp } from '../src/data/seasonYear.ts';
import type { Snapshot } from '../src/data/snapshot.ts';
import { buildSnapshot, resolveClubs, type RawInput, type StandingsJson, type StatsJson, type TeamLite } from './snapshot/build.ts';
import { get, requestCount, type Json } from './snapshot/fetch.ts';
import { keepLastNews, slimFpl, type FplJson } from './snapshot/injuries.ts';
import { currentSeason } from './snapshot/season.ts';
import { buildPlayers, slimRoster, type RawRoster, type RosterJson } from './snapshot/players.ts';

export const BLOB_PATH = 'footykit/snapshot.json';
/** FK-138: the Player page's list, beside the snapshot */
export const PLAYERS_BLOB_PATH = 'footykit/players.json';

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };

type TeamsJson = { sports?: { leagues?: { teams?: { team: TeamLite }[] }[] }[] };
async function teamList(slug: string, year?: number): Promise<TeamLite[]> {
  const j = (await get(`${SITE}/${slug}/teams${year ? `?season=${year}` : ''}`)) as TeamsJson & Json;
  if (j.__status) throw new Error(`${slug}/teams: HTTP ${j.__status}`);
  return j.sports?.[0]?.leagues?.[0]?.teams?.map((t) => t.team) ?? [];
}

/** A competition's matches in one calendar year (ESPN refuses date ranges). */
async function yearBoard(slug: string, y: number): Promise<EspnEvent[]> {
  const j = await get(`${SITE}/${slug}/scoreboard?dates=${y}&limit=1000`);
  if (j.__status) throw new Error(`${slug} scoreboard ${y}: HTTP ${j.__status}`);
  return (j.events as EspnEvent[] | undefined) ?? [];
}

/** A competition's matches this season. A calendar-year competition's season is picked from ESPN's games (FK-143). */
async function board(slug: string, now: number): Promise<{ slug: string; year: number; events: EspnEvent[] }> {
  if (isCalendarComp(slug)) return { slug, ...(await currentSeason((y) => yearBoard(slug, y), now)) };
  const year = EUROPE_SEASON_YEAR;
  const events = (await Promise.all([year, year + 1].map((y) => yearBoard(slug, y)))).flat();
  return { slug, year, events: events.filter((e) => (e.season?.year ?? year) === year) };
}

export async function fetchRaw(): Promise<RawInput> {
  const now = Date.now();
  const generatedAt = new Date(now).toISOString();
  // the Brasileirão's season decides which 20 clubs are in it (ESPN's plain team list turns later than its games)
  const bra = await board('bra.1', now);
  const leagues = new Set<string>([...FOLLOWED.allClubsOf, ...FOLLOWED.ifIn.leagues, ...FOLLOWED.extraClubs.map((x) => x.league), FOLLOWED.ifIn.competition]);
  const teamLists: RawInput['teamLists'] = {};
  await Promise.all([...leagues].map(async (l) => { teamLists[l] = await teamList(l, l === 'bra.1' ? bra.year : undefined); }));
  const clubs = resolveClubs(teamLists);

  const feeds: EspnEvent[] = [];
  await Promise.all(clubs.map(async (c) => {
    for (const q of ['', '?fixture=true']) {
      const j = await get(`${SITE}/all/teams/${c.id}/schedule${q}`);
      if (j.__status) throw new Error(`${c.abbr} schedule${q}: HTTP ${j.__status}`);
      for (const e of (j.events as EspnEvent[] | undefined) ?? []) if (!DROPPED(e.league?.slug ?? '')) feeds.push(e);
    }
  }));

  // Every match of the followed clubs' leagues, cups and continental competitions (tables and brackets need the
  // matches between other clubs too).
  const followedLeagues = [...new Set(clubs.map((c) => c.league))] as LeagueSlug[];
  const slugs = new Set<string>(followedLeagues);
  for (const l of followedLeagues) for (const s of DOMESTIC_CUPS[l]) slugs.add(s);
  for (const r of new Set(clubs.map((c) => c.region))) for (const s of CONTINENTAL[r]) slugs.add(s);
  const boards = await Promise.all([...slugs].map((s) => (s === 'bra.1' ? bra : board(s, now))));
  const yearOf = new Map(boards.map((b) => [b.slug, b.year]));

  const tableSlugs = [...followedLeagues, ...CONTINENTAL.europe, ...CONTINENTAL.southAmerica];
  const standings = await Promise.all(tableSlugs.map(async (slug) => {
    const j = await get(`${STANDINGS}/${slug}/standings${isCalendarComp(slug) ? `?season=${yearOf.get(slug)}` : ''}`);
    if (j.__status) throw new Error(`${slug} standings: HTTP ${j.__status}`);
    return { slug, json: j as StandingsJson };
  }));
  // FK-102: every other team's own schedule, for its streak and last 5 (one request per team, ESPN only)
  const followed = new Set(clubs.map((c) => c.id));
  const others = new Set<string>();
  for (const e of [...feeds, ...boards.flatMap((b) => b.events)]) if (!DROPPED(e.league?.slug ?? '')) for (const t of e.competitions?.[0]?.competitors ?? []) if (!followed.has(t.team.id) && !/^TBD\b/i.test(t.team.displayName ?? '')) others.add(t.team.id);
  const teamFeeds = await Promise.all([...others].map(async (id) => {
    const j = await get(`${SITE}/all/teams/${id}/schedule`);
    return { id, events: j.__status ? null : ((j.events as EspnEvent[] | undefined) ?? []) };
  }));
  // FK-121: each followed league's top scorers and assists (one ESPN request per league); a league ESPN can't answer
  // shows no lists, it never fails the run
  const leaders = (await Promise.all(followedLeagues.map(async (slug) => {
    const j = await get(`${SITE}/${slug}/statistics`);
    return j.__status ? undefined : { slug, json: j as StatsJson };
  }))).filter((x) => !!x);
  // FK-138: every club's roster in every league footykit loads (one ESPN request per club), for the Player page; a club
  // ESPN gives no roster for is skipped and logged, it never fails the run
  const rosters: RawRoster[] = await Promise.all(Object.entries(teamLists).filter(([l]) => (LEAGUE_LIST as string[]).includes(l)).flatMap(([league, ts]) => ts.map(async (t) => {
    const j = await get(`${SITE}/${league}/teams/${t.id}/roster`);
    return { league, team: t.id, json: j.__status ? null : slimRoster(j as RosterJson) };
  })));
  // FK-162: who is injured (one request); no usable answer never fails the run
  const fpl = await get(FPL_URL);
  const injuries = { at: new Date().toISOString(), json: fpl.__status ? null : slimFpl(fpl as FplJson) };
  return { generatedAt, teamLists, feeds, boards, standings, teamFeeds, leaders, rosters, injuries };
}

/** FK-162: the live snapshot, read from the Blob store itself (not through the site: its requests are a budget). */
async function liveSnapshot(): Promise<Snapshot | undefined> {
  const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: { source: string; destination: string }[] };
  const url = rewrites.find((r) => r.source.endsWith('/data/snapshot.json'))?.destination;
  const j = url ? await get(url) : undefined;
  return j && !j.__status ? (j as unknown as Snapshot) : undefined;
}

/** Reasons the snapshot must not replace the live one. */
export function problems(s: Snapshot): string[] {
  const out: string[] = [];
  if (s.clubs.length < 40) out.push(`only ${s.clubs.length} followed clubs`);
  for (const c of s.clubs) {
    const n = s.matches.filter((m) => m.c === c.league && (m.h === c.id || m.a === c.id)).length;
    if (n === 0) out.push(`${c.abbr}: no ${c.league} matches`);
  }
  for (const l of new Set(s.clubs.map((c) => c.league))) if (!s.tables[l]?.[0]?.rows.length) out.push(`${l}: no table`);
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const t0 = Date.now();
  const from = arg('--from');
  const raw: RawInput = from ? JSON.parse(gunzipSync(readFileSync(from)).toString()) : await fetchRaw();
  const { snapshot, report } = buildSnapshot(raw);
  if (!from && !snapshot.injuries) console.log(`WARN FK-162: no injury news from the Fantasy Premier League this time; ${keepLastNews(snapshot, await liveSnapshot()) ? 'the last news is kept, with its own time' : 'no earlier news to keep'}`);
  for (const [l, x] of Object.entries(snapshot.injuries ?? {})) console.log(`FK-162: ${l}: ${Object.values(x.by).flat().length} injured players of ${Object.keys(x.by).length} clubs, checked ${x.at}`);
  if (report.unknownInjuryClubs.length) console.log(`WARN FK-162: clubs not in config/injurySources.ts (no injury news shown): ${report.unknownInjuryClubs.join(', ')}`);
  const bad = problems(snapshot);
  const json = JSON.stringify(snapshot);
  console.log(`${snapshot.clubs.length} clubs, ${snapshot.matches.length} matches, ${Object.keys(snapshot.teams).length} teams, ${Object.keys(snapshot.comps).length} competitions; ${(json.length / 1024).toFixed(0)} KB (${(gzipSync(json).length / 1024).toFixed(0)} KB gzipped); ${requestCount()} requests, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (report.unknownComps.length) console.log(`WARN competitions not in config/competitions.ts (shown with a generic code): ${report.unknownComps.join(', ')}`);
  if (report.noResults.length) console.log(`teams with no results from ESPN (${report.noResults.length}): ${report.noResults.join(', ')}`);
  { const none = [...new Set(snapshot.clubs.map((c) => c.league))].filter((l) => !snapshot.leaders?.[l]?.g.length || !snapshot.leaders?.[l]?.a.length); if (none.length) console.log(`FK-121: leagues missing goal or assist leaders: ${none.join(', ')}`); }
  if (snapshot.more) console.log(`FK-102: ${snapshot.more.length} extra results kept, ${snapshot.noForm?.length ?? 0} team schedules not read`);
  if (report.droppedPostponed.length) console.log(`postponed copies dropped (rescheduled under a new id): ${report.droppedPostponed.join(', ')}`);
  const rawOut = arg('--raw');
  if (rawOut) { mkdirSync(dirname(rawOut), { recursive: true }); writeFileSync(rawOut, gzipSync(JSON.stringify(raw))); console.log(`raw: ${rawOut}`); }
  if (bad.length) { for (const b of bad) console.error(`FAIL ${b}`); process.exit(1); }
  // FK-138: the player list (none in raw files saved before it: then no file is written)
  const players = raw.rosters && buildPlayers(raw.rosters, raw.generatedAt, (id) => { const t = snapshot.teams[id]; return t && { n: t.name, a: t.abbr }; });
  if (players) console.log(`FK-138: ${players.report.players} players of ${players.report.clubs} clubs${players.report.skipped.length ? `; ${players.report.skipped.length} clubs with no roster from ESPN, skipped: ${players.report.skipped.join(', ')}` : ''}`);
  const out = arg('--out') ?? 'test-output/snapshot.json';
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, json);
  console.log(`wrote ${out}`);
  const playersJson = players && JSON.stringify(players.file);
  const playersOut = join(dirname(out), 'players.json');
  if (playersJson) { writeFileSync(playersOut, playersJson); console.log(`wrote ${playersOut} (${(playersJson.length / 1024).toFixed(0)} KB, ${(gzipSync(playersJson).length / 1024).toFixed(0)} KB gzipped)`); }
  if (process.argv.includes('--upload')) {
    const { put } = await import('@vercel/blob');
    // cacheControlMaxAge 60: a new snapshot reaches readers within a minute (Blob's CDN minimum)
    const r = await put(BLOB_PATH, json, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
    console.log(`uploaded ${r.url}`);
    if (playersJson) {
      // the Player page only: rosters change slowly, so readers may keep it ten minutes
      const p = await put(PLAYERS_BLOB_PATH, playersJson, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 600 });
      console.log(`uploaded ${p.url}`);
    }
  }
}
