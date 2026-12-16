// FK-131 (calendarkit CK-76, gauntlet GT-56): a copied picture's day, for the gauntlet's whiteboard. A PNG keeps no
// date, so a page holding only a pasted table was dated by the day it was saved. "Copy as image" of a league table, the
// Champions League page or a cup page (tables and brackets) also puts the day it shows on the clipboard, in a web
// custom format only the gauntlet reads: pasting the picture anywhere else gets just the picture, as before. The
// format and the JSON are calendarkit's file, word for word, so the gauntlet reads both sites with one spelling.

import { isPlayed, type Model } from './model';

/** The clipboard format (a web custom format: browsers only hand it back to pages that ask for it by name). */
export const GAUNTLET_DAY_TYPE = 'web application/x-gauntlet-day';

/** What the entry says: the day (YYYY-MM-DD) the copied picture shows, and what it is ("cup": the Cup group tables). */
export interface GauntletDay {
  gauntlet: 'day';
  v: 1;
  day: string;
  what: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The entry's text for `day` (YYYY-MM-DD). */
export function gauntletDayText(day: string, what: string): string {
  if (!DAY.test(day)) throw new Error(`not a day: ${day}`);
  const entry: GauntletDay = { gauntlet: 'day', v: 1, day, what };
  return JSON.stringify(entry);
}

/** The entry read back from its text; undefined for anything else (another version, a bad day, not JSON). */
export function parseGauntletDay(text: string): GauntletDay | undefined {
  try {
    const o = JSON.parse(text) as Partial<GauntletDay> | null;
    if (!o || o.gauntlet !== 'day' || o.v !== 1 || typeof o.day !== 'string' || !DAY.test(o.day) || typeof o.what !== 'string') return undefined;
    return { gauntlet: 'day', v: 1, day: o.day, what: o.what };
  } catch {
    return undefined;
  }
}

/**
 * The day a copied page of competition `comp` shows (calendarkit's "Through" day): the local day of its latest
 * played match up to `today`; `today` before any match is played.
 */
export function throughDay(model: Pick<Model, 'snap' | 'dayOf'>, comp: string, today: string): string {
  let day: string | undefined;
  for (const m of model.snap.matches) {
    if (m.c !== comp || !isPlayed(m)) continue;
    const d = model.dayOf(m);
    if (d <= today && (!day || d > day)) day = d;
  }
  return day ?? today;
}

/**
 * The day on the clipboard, from `navigator.clipboard.read()`'s items (the async clipboard: a paste event's
 * DataTransfer doesn't carry web custom formats). Undefined when no item has a readable entry.
 */
export async function readGauntletDay(items: readonly ClipboardItem[]): Promise<GauntletDay | undefined> {
  for (const item of items) {
    if (!item.types.includes(GAUNTLET_DAY_TYPE)) continue;
    const entry = parseGauntletDay(await (await item.getType(GAUNTLET_DAY_TYPE)).text());
    if (entry) return entry;
  }
  return undefined;
}
