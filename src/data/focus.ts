// FK-146: the Focus switch in the top bar: both sides, or only Europe's or South America's competitions and clubs. A
// competition's side is written beside it in config/competitions.ts; a club is on its league's side. Pure, but for the
// last choice kept in this browser (a fresh visit opens with it; "All" is no choice, so nothing is kept for it).

import { sideOf } from '../../config/competitions.ts';

export type Focus = 'europe' | 'south-america';
export const FOCUS_NAME: Record<Focus, string> = { europe: 'Europe', 'south-america': 'South America' };

/** Whether competition `slug` shows with this focus (no focus: everything does). */
export function inFocus(slug: string, focus: Focus | undefined): boolean {
  if (!focus) return true;
  const side = sideOf(slug);
  return side === 'both' || side === focus;
}

/** What the focus leaves out, in words: "+ 6 in South America". */
export const moreText = (n: number, focus: Focus) => `+ ${n} in ${FOCUS_NAME[focus === 'europe' ? 'south-america' : 'europe']}`;

const KEY = 'fk:focus:v1';
export function savedFocus(): Focus | undefined {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'europe' || v === 'south-america' ? v : undefined;
  } catch { return undefined; }
}
export function saveFocus(f: Focus | undefined) {
  try {
    if (f) localStorage.setItem(KEY, f); else localStorage.removeItem(KEY);
  } catch { /* private mode: the choice lasts for this tab only */ }
}
