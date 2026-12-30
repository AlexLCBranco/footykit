// FK-155 (calendarkit CK-107): the Notes page's list: every match with words in one of its three notes, newest first, by
// month, and the page's filters. A day's own note (FK-156) is an entry too, before its day's matches. Pure: NotesPage.tsx draws what these return.

import { filledSlots, isDayId, type GameNote, type NotesMap, type Slot } from '../slate/notes';
import type { Model } from './model';
import type { Match } from './snapshot';

export interface MatchEntry { match: Match; day: string; note: GameNote }
/** A day's own note: its text is the note's first one. */
export interface DayEntry { match?: undefined; day: string; note: GameNote }
export type NoteEntry = MatchEntry | DayEntry;
export const entryId = (e: NoteEntry): string => e.match?.id ?? e.day;

export interface NotesFilter {
  comp?: string;
  team?: string;
  /** "YYYY-MM" */
  month?: string;
  slot?: Slot;
  query?: string;
}

/** The days and matches with a note, newest first; `gone`: how many notes are on matches the data no longer has (a past season's):
 * without the match there is no day or team to show. */
export function noteEntries(notes: NotesMap, model: Model): { entries: NoteEntry[]; gone: number } {
  const ids = new Set(Object.keys(notes).filter((id) => filledSlots(notes[id]!).length));
  const entries: NoteEntry[] = model.snap.matches.filter((m) => ids.has(m.id)).map((match) => ({ match, day: model.dayOf(match), note: notes[match.id]! }));
  for (const id of ids) if (isDayId(id)) entries.push({ day: id, note: notes[id]! });
  entries.sort((a, b) => {
    const day = b.day.localeCompare(a.day);
    if (day || !a.match || !b.match) return day || (a.match ? 1 : -1);
    return Date.parse(b.match.t) - Date.parse(a.match.t) || b.match.id.localeCompare(a.match.id);
  });
  return { entries, gone: ids.size - entries.length };
}

const uniq = <T>(list: T[]) => [...new Set(list)];
/** What each filter can be set to: only what has a note (months newest first). */
export const noteComps = (entries: readonly NoteEntry[]) => uniq(entries.flatMap((e) => (e.match ? [e.match.c] : [])));
export const noteTeams = (entries: readonly NoteEntry[]) => uniq(entries.flatMap((e) => (e.match ? [e.match.h, e.match.a] : [])));
export const noteMonths = (entries: readonly NoteEntry[]) => uniq(entries.map((e) => e.day.slice(0, 7)));

/** "3 matches", "2 days", "3 matches and 1 day": what the page or a file of notes holds. */
export function countText(matches: number, days: number): string {
  const m = `${matches} match${matches === 1 ? '' : 'es'}`, d = `${days} day${days === 1 ? '' : 's'}`;
  return !days ? m : matches ? `${m} and ${d}` : d;
}

const needle = (query?: string) => query?.trim().toLowerCase() ?? '';

/** The notes a match shows: the one picked, else every one with words. */
export const shownSlots = (note: GameNote, slot?: Slot): Slot[] => filledSlots(note).filter((s) => !slot || s === slot);

/** The entries that pass every filter set; a day's own note has no league, no club and no PRE / LIVE / POST, so those three
 * leave it out. `keep`: the match being written on stays whatever its words become. */
export function filterNotes(entries: readonly NoteEntry[], f: NotesFilter, keep?: string): NoteEntry[] {
  const q = needle(f.query);
  return entries.filter((e) => {
    const { match: m, day, note } = e;
    if (entryId(e) === keep) return true;
    if (!m && (f.comp || f.team || f.slot)) return false;
    if (f.comp && m?.c !== f.comp) return false;
    if (f.team && m?.h !== f.team && m?.a !== f.team) return false;
    if (f.month && !day.startsWith(f.month)) return false;
    return shownSlots(note, f.slot).some((s) => note[s].toLowerCase().includes(q));
  });
}

/** Neighbours of the same month together, in the entries' order. */
export function groupByMonth(entries: readonly NoteEntry[]): { month: string; entries: NoteEntry[] }[] {
  const out: { month: string; entries: NoteEntry[] }[] = [];
  for (const e of entries) {
    const month = e.day.slice(0, 7);
    const last = out.at(-1);
    if (last?.month === month) last.entries.push(e);
    else out.push({ month, entries: [e] });
  }
  return out;
}

/** Styled pieces cut where the search is found in the whole text (a find across two styles is still marked whole). */
export function markHits<T>(pieces: readonly { text: string; data: T }[], query?: string): { text: string; data: T; hit: boolean }[] {
  const q = needle(query);
  const low = pieces.map((p) => p.text).join('').toLowerCase();
  const cuts: [from: number, to: number][] = [];
  if (q) for (let i = low.indexOf(q); i >= 0; i = low.indexOf(q, i + q.length)) cuts.push([i, i + q.length]);
  const out: { text: string; data: T; hit: boolean }[] = [];
  let start = 0;
  for (const p of pieces) {
    const from = start, end = from + p.text.length;
    const edges = uniq([from, ...cuts.flat().filter((x) => x > from && x < end), end]);
    for (let i = 1; i < edges.length; i++) {
      const a = edges[i - 1]!, b = edges[i]!;
      out.push({ text: p.text.slice(a - from, b - from), data: p.data, hit: cuts.some(([x, y]) => a >= x && b <= y) });
    }
    start = end;
  }
  return out;
}
