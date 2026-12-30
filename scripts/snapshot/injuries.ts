// FK-162: the Fantasy Premier League's public data → who is injured at each club (src/data/injuries.ts has the shape).
// Pure, so it runs in unit tests on a saved answer. Only what the source says is kept, nothing is guessed: suspended
// players (status "s"), players who left ("u") and players who may not play their own club ("n") are not injuries.

import { FPL_CLUBS } from '../../config/injurySources.ts';
import type { InjuredPlayer, LeagueInjuries } from '../../src/data/injuries.ts';
import type { Snapshot } from '../../src/data/snapshot.ts';

export type FplJson = {
  teams?: { id: number; code: number; name?: string }[];
  elements?: { team: number; status: string; first_name?: string; second_name?: string; known_name?: string; web_name?: string; news?: string }[];
};
/** The answer as the job fetched it: `json` null = no usable answer; `at` = when it was read. */
export interface RawInjuries { at: string; json: FplJson | null }

/** The fields the builder reads. An answer that is not the whole game (its pages are closed for an hour around a round's
 * deadline) is no answer: read as one it would say that nobody is injured. */
export function slimFpl(j: FplJson): FplJson | null {
  if (!Array.isArray(j.teams) || !Array.isArray(j.elements) || j.teams.length < 10 || j.elements.length < 200) return null;
  return {
    teams: j.teams.map((t) => ({ id: t.id, code: t.code, name: t.name })),
    elements: j.elements.filter((e) => e.status === 'i' || e.status === 'd')
      .map((e) => ({ team: e.team, status: e.status, first_name: e.first_name, second_name: e.second_name, known_name: e.known_name, web_name: e.web_name, news: e.news })),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86_400_000;
/** "2 Jan" → "2027-01-02": the source gives no year, so the first such day that is not long before the news was read. */
export function returnDay(text: string, at: string): string | undefined {
  const [, d, mon] = /^(\d{1,2}) ([A-Z][a-z]{2})/.exec(text) ?? [];
  const mo = MONTHS.indexOf(mon ?? '');
  if (mo < 0) return undefined;
  const y = new Date(at).getUTCFullYear();
  for (const year of [y - 1, y, y + 1]) {
    const t = Date.UTC(year, mo, Number(d));
    if (new Date(t).getUTCMonth() === mo && t >= Date.parse(at) - 60 * DAY) return new Date(t).toISOString().slice(0, 10);
  }
  return undefined;
}

/** "Thigh injury - Expected back 2 Jan" / "Knee injury - 75% chance of playing" / "Hip injury - Unknown return date". */
export function injuredPlayer(e: NonNullable<FplJson['elements']>[number], at: string): InjuredPlayer | undefined {
  const n = e.known_name?.trim() || [e.first_name, e.second_name].map((x) => x?.trim()).filter(Boolean).join(' ') || e.web_name?.trim();
  if (!n || (e.status !== 'i' && e.status !== 'd')) return undefined;
  const p: InjuredPlayer = { n };
  if (e.status === 'd') p.d = 1;
  const news = e.news?.trim() ?? '';
  const cut = news.lastIndexOf(' - ');
  const end = cut < 0 ? '' : news.slice(cut + 3);
  const back = /^Expected back (.+)$/.exec(end)?.[1];
  const chance = /^(\d{1,3})% chance of playing$/.exec(end)?.[1];
  const day = back && returnDay(back, at);
  if (day) p.b = day;
  if (chance) p.c = Number(chance);
  // words the job does not know stay in the reason, as the source wrote them
  const why = day || chance || end === 'Unknown return date' ? news.slice(0, cut) : news;
  if (why) p.w = why;
  return p;
}

/** Every club of the answer with its injured players (an empty list: nobody), and the clubs FPL_CLUBS does not know. */
export function injuriesOf(raw: RawInjuries): { news: LeagueInjuries; unknown: string[] } | undefined {
  if (!raw.json?.teams || !raw.json.elements) return undefined;
  const by: LeagueInjuries['by'] = {};
  const unknown: string[] = [];
  const clubOf = new Map<number, string>();
  for (const t of raw.json.teams) {
    const id = FPL_CLUBS[t.code];
    if (!id) { unknown.push(t.name ?? String(t.code)); continue; }
    clubOf.set(t.id, id);
    by[id] = [];
  }
  for (const e of raw.json.elements) {
    const p = injuredPlayer(e, raw.at);
    if (p) by[clubOf.get(e.team) ?? '']?.push(p);
  }
  for (const list of Object.values(by)) list.sort((a, b) => (a.d ?? 0) - (b.d ?? 0) || a.n.localeCompare(b.n));
  return { news: { at: raw.at, by }, unknown };
}

/** How long the last good news is kept while the source gives no answer. */
export const KEEP_NEWS_MS = 7 * DAY;
/** The source gave no answer this time: the live snapshot's news stays, with the time it was really checked. */
export function keepLastNews(s: Snapshot, last: Snapshot | undefined): boolean {
  let kept = false;
  for (const [league, x] of Object.entries(last?.injuries ?? {})) {
    if (s.injuries?.[league] || !(Date.parse(s.generatedAt) - Date.parse(x.at) <= KEEP_NEWS_MS)) continue;
    (s.injuries ??= {})[league] = x;
    kept = true;
  }
  return kept;
}
