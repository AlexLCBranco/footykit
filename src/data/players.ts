// FK-138: the player list (every player of every club ESPN gives a roster for, in the leagues footykit loads), made by
// the snapshot job (scripts/snapshot/players.ts) and read only by the Player page: its own file, fetched when that page
// opens, so no other page pays for it. Here: its shape, the search, the one line about a player and his ESPN links.

import { PLAYERS_URL } from '../address.ts';
import { fold } from './fold.ts';

export interface PlayerStats {
  /** games played (ESPN's appearances) */
  gp: number;
  g?: number;
  /** assists */
  as?: number;
  /** a goalkeeper's saves and goals let in */
  sv?: number;
  ga?: number;
}

export interface Player {
  /** ESPN's id */
  i: string;
  n: string;
  /** club (ESPN team id) and its league */
  t: string;
  l: string;
  /** ESPN's address name ("agustin-rossi") */
  s?: string;
  /** position: G, D, M or F; `pn` ESPN's word when it is none of those */
  p?: string;
  pn?: string;
  a?: number;
  /** date of birth, YYYY-MM-DD */
  b?: string;
  /** country (ESPN's citizenship) */
  c?: string;
  /** shirt number */
  j?: string;
  /** height in inches, as ESPN gives it */
  h?: number;
  st?: PlayerStats;
}

export interface PlayersFile {
  v: 1;
  generatedAt: string;
  clubs: Record<string, { n: string; a: string }>;
  players: Player[];
}

let pending: Promise<PlayersFile> | undefined;
/** The player list, fetched once per page load; a failed load is not kept, so asking again retries. */
export function loadPlayers(url = PLAYERS_URL, fetcher: typeof fetch = fetch): Promise<PlayersFile> {
  pending ??= fetcher(url)
    .then((r) => (r.ok ? (r.json() as Promise<PlayersFile>) : Promise.reject(new Error(`${url}: HTTP ${r.status}`))))
    .catch((e: unknown) => { pending = undefined; throw e; });
  return pending;
}

/** The leagues in footykit's order, for sorting namesakes. */
const LEAGUE_ORDER = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];
const leagueRank = (l: string) => { const i = LEAGUE_ORDER.indexOf(l); return i < 0 ? LEAGUE_ORDER.length : i; };

/** Search needs at least this many letters. */
export const MIN_QUERY = 2;

/** The players whose name holds every typed word (case and accents ignored: "vini" finds Vinícius), best first: the
 * name starting with the text, then a word of it starting with it, then anywhere. */
export function searchPlayers(players: Player[], query: string, limit = 12): Player[] {
  const q = fold(query).trim().replace(/\s+/g, ' ');
  if (q.replace(/\s/g, '').length < MIN_QUERY) return [];
  const words = q.split(' ');
  const out: { p: Player; s: number }[] = [];
  for (const p of players) {
    const n = fold(p.n);
    if (!words.every((w) => n.includes(w))) continue;
    const s = n.startsWith(q) ? 0 : words.every((w) => n.split(/[\s'-]+/).some((x) => x.startsWith(w))) ? 1 : 2;
    out.push({ p, s });
  }
  return out.sort((a, b) => a.s - b.s || leagueRank(a.p.l) - leagueRank(b.p.l) || a.p.n.localeCompare(b.p.n)).slice(0, limit).map((x) => x.p);
}

const POSITIONS: Record<string, string> = { G: 'Goalkeeper', D: 'Defender', M: 'Midfielder', F: 'Forward' };
export const positionWord = (p: Player): string | undefined => (p.p && POSITIONS[p.p]) || p.pn;

/** Inches → "1.93 m". */
export const heightText = (inches: number) => `${((inches * 2.54) / 100).toFixed(2)} m`;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "this season: 37 games, 12 goals, 5 assists"; a goalkeeper: games, saves, goals let in. A number ESPN didn't give is left out. */
export function seasonText(p: Player): string | undefined {
  const s = p.st;
  if (!s) return undefined;
  const parts = [count(s.gp, 'game', 'games')];
  if (p.p === 'G') {
    if (s.sv !== undefined) parts.push(count(s.sv, 'save', 'saves'));
    if (s.ga !== undefined) parts.push(`${count(s.ga, 'goal', 'goals')} let in`);
  } else {
    if (s.g !== undefined) parts.push(count(s.g, 'goal', 'goals'));
    if (s.as !== undefined) parts.push(count(s.as, 'assist', 'assists'));
  }
  return `this season: ${parts.join(', ')}`;
}

/** "21 August 1995" */
export const birthText = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export type LinePart = { key: 'club' | 'pos' | 'age' | 'country' | 'shirt' | 'height' | 'season'; text: string; tip?: string };

/** The line about a player after his club, in the spec's order; a field ESPN didn't give is left out (never "undefined"). */
export function lineParts(p: Player): LinePart[] {
  const out: LinePart[] = [];
  const pos = positionWord(p); if (pos) out.push({ key: 'pos', text: pos });
  if (p.a !== undefined) out.push({ key: 'age', text: `${p.a} years old`, tip: p.b ? `Born ${birthText(p.b)}` : undefined });
  if (p.c) out.push({ key: 'country', text: p.c, tip: 'The country he is from' });
  if (p.j) out.push({ key: 'shirt', text: `#${p.j}`, tip: 'His shirt number' });
  if (p.h) out.push({ key: 'height', text: heightText(p.h), tip: 'How tall he is' });
  const s = seasonText(p); if (s) out.push({ key: 'season', text: s, tip: "His games in this season's league, as ESPN counts them" });
  return out;
}

/** His ESPN pages, straight to him (the addresses ESPN's roster lists). Without his address name ESPN still opens the page by id. */
export const ESPN_PAGES: [string, string, string][] = [
  ['Overview', '', 'His ESPN page: the latest about him'],
  ['Stats', 'stats/', 'His numbers, season by season'],
  ['Matches', 'matches/', 'Every game he played this season'],
  ['Transfers', 'transfers/', 'The clubs he moved between'],
  ['News', 'news/', 'News stories about him'],
];
export const espnLinks = (p: Player) => ESPN_PAGES.map(([label, part, tip]) => ({ label, tip, href: `https://www.espn.com/soccer/player/${part}_/id/${p.i}${p.s ? `/${p.s}` : ''}` }));

// ---------- Recent: the last players opened, kept in this browser ----------
export const RECENT_KEY = 'fk:players:recent:v1';
export const RECENT_MAX = 12;
export function readRecent(storage: Storage | undefined = globalThis.localStorage): string[] {
  try {
    const x: unknown = JSON.parse(storage?.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string').slice(0, RECENT_MAX) : [];
  } catch { return []; }
}
/** `id` first, no repeats, at most RECENT_MAX. */
export function pushRecent(id: string, storage: Storage | undefined = globalThis.localStorage): string[] {
  const next = [id, ...readRecent(storage).filter((x) => x !== id)].slice(0, RECENT_MAX);
  try { storage?.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage full or off: Recent just isn't kept */ }
  return next;
}
