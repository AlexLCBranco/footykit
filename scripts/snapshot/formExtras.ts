// FK-102: the streak and last 5 of every team shown, not only the followed clubs. The competitions the snapshot reads
// in full (scoreboards) miss a team's other games (Sabah's qualifiers, América de Cali's league), so the job also reads
// each team's own ESPN schedule. Only the played games a shown match needs are kept (its last 5 and its streak run,
// counted back from each of the team's matches in the snapshot), so the file the app loads stays small.
// Owner, 2026-12-09: "NEVER MAKE SHIT UP": a result is kept only as ESPN gives it; a team whose schedule could not be
// read goes in `noForm` and the app shows it as "no results from the source", never a partial line.

import { compInfo, DROPPED } from '../../config/competitions.ts';
import { slimMatch, teamsOf, type EspnEvent } from '../../src/data/espn.ts';
import type { Comp, Match, Team } from '../../src/data/snapshot.ts';
import type { CompKind } from '../../config/competitions.ts';

const played = (m: Match) => m.st === 'post' && m.hs !== undefined && m.as !== undefined;
const result = (m: Match, t: string) => { const a = m.h === t ? m.hs! : m.as!, b = m.h === t ? m.as! : m.hs!; return a > b ? 'W' : a < b ? 'L' : 'D'; };

/** How many games back a line ending at `games`' last one needs: its last 5 and its whole streak run. */
export function lineDepth(games: Match[], team: string): number {
  const last = games[games.length - 1];
  if (!last) return 0;
  const r = result(last, team);
  let run = 0;
  for (let i = games.length - 1; i >= 0 && result(games[i]!, team) === r; i--) run++;
  return Math.max(5, run);
}

export interface FormExtras {
  /** played games of teams that are not followed, missing from `matches` */
  more: Match[];
  /** teams whose own schedule could not be read */
  noForm: string[];
  /** opponents and competitions those games bring in */
  teams: Team[];
  comps: Comp[];
}

/**
 * `matches`: the snapshot's matches. `followed`: the followed clubs (their feeds are read in full already).
 * `feeds`: each other team's schedule as ESPN gave it, or null when it could not be read.
 */
export function formExtras(matches: Match[], followed: Set<string>, feeds: { id: string; events: EspnEvent[] | null }[]): FormExtras {
  const inSnap = new Map(matches.map((m) => [m.id, m]));
  const byTeam = new Map<string, Match[]>();
  for (const m of matches) for (const t of [m.h, m.a]) if (!followed.has(t)) (byTeam.get(t) ?? byTeam.set(t, []).get(t)!).push(m);
  const keep = new Map<string, Match>();
  const teams = new Map<string, Team>();
  const comps = new Map<string, Comp>();
  const noForm: string[] = [];
  const fromEvent = new Map<string, EspnEvent>();
  for (const f of feeds) {
    if (followed.has(f.id)) continue;
    if (!f.events) { noForm.push(f.id); continue; }
    const extra: Match[] = [];
    for (const e of f.events) {
      const slug = e.league?.slug ?? '?';
      if (DROPPED(slug) || inSnap.has(e.id)) continue;
      const m = slimMatch(e, slug, compInfo(slug).kind === 'league');
      if (!m || !played(m) || (m.h !== f.id && m.a !== f.id)) continue;
      delete m.v; delete m.city; delete m.ctry; delete m.g;
      extra.push(m);
      fromEvent.set(m.id, e);
    }
    if (!extra.length) continue;
    const own = byTeam.get(f.id) ?? [];
    const all = [...own, ...extra].sort((a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id));
    const extraIds = new Set(extra.map((m) => m.id));
    // every match of this team in the snapshot is a line some page can show: keep what each one reaches back to
    for (const s of own) {
      const i = all.indexOf(s);
      const upTo = all.slice(0, played(s) ? i + 1 : i).filter(played);
      for (const g of upTo.slice(-lineDepth(upTo, f.id))) if (extraIds.has(g.id)) keep.set(g.id, g);
    }
  }
  for (const m of keep.values()) {
    for (const t of teamsOf(fromEvent.get(m.id)!)) if (!teams.has(t.id)) teams.set(t.id, t);
    const e = fromEvent.get(m.id)!;
    if (!comps.has(m.c)) { const info = compInfo(m.c, e.league?.name); comps.set(m.c, { slug: m.c, code: info.code, name: info.name, kind: info.kind as CompKind }); }
  }
  return {
    more: [...keep.values()].sort((a, b) => a.t.localeCompare(b.t) || a.id.localeCompare(b.id)),
    noForm: noForm.sort(),
    teams: [...teams.values()],
    comps: [...comps.values()],
  };
}
