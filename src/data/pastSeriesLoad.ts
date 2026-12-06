// FK-78: loading two clubs' meetings in an earlier season (pastSeries.ts has the light parts). Its own chunk: the
// popup imports it on the first ◀, so the site loads nothing more until then.

import { HISTORY_COMPS, koRounds, loadHistIndex, loadHistSeason, type HistIndex, type HistSeason } from './history.ts';
import type { Model } from './model.ts';
import { pastSeason, tieKey, type PastMeeting } from './pastSeries.ts';

/** Competitions with history in which both clubs ever appear (the index lists every team a competition has had). */
export function pastComps(idx: HistIndex, a: string, b: string): string[] {
  return HISTORY_COMPS.filter((c) => idx[c] && a in idx[c]!.teams && b in idx[c]!.teams);
}

/** The two clubs' meetings in the loaded seasons (one per competition), oldest first; knockout meetings carry their tie. */
export function pastMeetings(seasons: HistSeason[], idx: HistIndex, a: string, b: string): PastMeeting[] {
  const out: PastMeeting[] = [];
  for (const s of seasons) {
    const mine = s.matches.filter((m) => ((m.h === a && m.a === b) || (m.h === b && m.a === a)) && m.st !== 'can');
    if (!mine.length) continue;
    const ties = idx[s.comp]?.kind === 'cup' ? koRounds(s).flatMap((r) => r.ties).filter((t) => tieKey(t.a, t.b) === tieKey(a, b)) : [];
    for (const m of mine) out.push({ m, comp: s.comp, tie: ties.find((t) => t.legs.some((l) => l.id === m.id)) });
  }
  return out.sort((x, y) => x.m.t.localeCompare(y.m.t));
}

/**
 * Competitions the two clubs share this season but that have no free past data: their meetings there in earlier
 * seasons can't be shown, so the popup says so. Only followed clubs' competitions are known; with one followed club,
 * its competitions count.
 */
export function noPastData(model: Model, a: string, b: string): string[] {
  const comps = (id: string) => (model.followed.has(id) ? new Set((model.byTeam.get(id) ?? []).map((m) => m.c)) : undefined);
  const ca = comps(a), cb = comps(b);
  const both = ca && cb ? [...ca].filter((c) => cb.has(c)) : [...(ca ?? cb ?? [])];
  return both.filter((c) => !HISTORY_COMPS.includes(c)).sort();
}

/** The meetings of `a` and `b` `back` seasons ago, and the competitions without past data. */
export async function loadPastSeason(model: Model, a: string, b: string, back: number): Promise<{ year: number; meetings: PastMeeting[]; missing: string[] }> {
  const { year } = pastSeason(model, a, b, back);
  const idx = await loadHistIndex();
  const comps = pastComps(idx, a, b).filter((c) => idx[c]!.seasons.some((x) => x.year === year));
  const seasons = (await Promise.all(comps.map((c) => loadHistSeason(c, year).catch(() => undefined)))).filter((x): x is HistSeason => !!x);
  return { year, meetings: pastMeetings(seasons, idx, a, b), missing: noPastData(model, a, b) };
}
