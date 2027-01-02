// FK-165: the one rule of every window that opens on hover, with the same numbers in calendarkit (CK-205), bettracker
// (BT-371) and gauntlet (GT-172):
//  - pause: it opens once the mouse has rested REST_MS on the chip that owns it (the keyboard's focus opens it at once);
//  - trigger: only that chip, never a card's empty space, a team's name or a score;
//  - place: beside its list, in free space; with none there, clear of the card or row pointed at and of the ones next to it.
// A new hover window uses createHoverGate (when) and hoverAnchor + putHover (where). No timer runs at rest.

import { cancelRest, claimPopup, popPlace, releasePopup, restPopup } from './popupGate';

/** How long the mouse rests on a chip before its window opens. */
export const REST_MS = 300;
/** How long a window stays once the mouse is off it and its chip; each step towards it starts this again. */
export const TRAVEL_MS = 300;

/** A chip reached with the keyboard: a click's own focus opens nothing. */
export const byKeyboard = (el: Element) => el.matches(':focus-visible');

export interface HoverGate {
  /** The mouse is on the chip `el`: `show` runs once it has rested there. */
  rest(el: Element, show: () => void): void;
  /** Opens at once (the keyboard, a click). */
  now(show: () => void): void;
  /** The mouse is on the open window or its chip: it stays. */
  keep(): void;
  /** The mouse left them: it closes, unless the mouse is on its way to it. */
  leave(): void;
  close(): void;
  /** A click keeps it: no longer a hover window (another one opening leaves it open). */
  pin(): void;
  readonly open: boolean;
  readonly pinned: boolean;
}

/** When one window opens and closes. `box`: the window, while it is drawn; `onClose`: take it away. */
export function createHoverGate(box: () => Element | null | undefined, onClose: () => void): HoverGate {
  let open = false, pinned = false;
  let closing: ReturnType<typeof setTimeout> | undefined;
  let far = Infinity;
  const stay = () => {
    clearTimeout(closing);
    closing = undefined;
    document.removeEventListener('mousemove', towards);
  };
  // another chip the mouse rests on meanwhile still gets its turn: this cancels nothing
  const shut = () => {
    stay();
    releasePopup(close);
    if (!open) return;
    open = pinned = false;
    onClose();
  };
  const wait = () => {
    clearTimeout(closing);
    closing = setTimeout(shut, TRAVEL_MS);
  };
  const towards = (e: MouseEvent) => {
    const r = box()?.getBoundingClientRect();
    if (!r) return;
    const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
    if (d < far) wait();
    far = d;
  };
  const keep = () => { cancelRest(close); stay(); };
  const close = () => { cancelRest(close); shut(); };
  const now = (show: () => void) => {
    keep();
    if (!pinned) claimPopup(close);
    open = true;
    show();
  };
  const leave = () => {
    cancelRest(close);
    if (!open || pinned || closing !== undefined) return;
    far = Infinity;
    document.addEventListener('mousemove', towards);
    wait();
  };
  return {
    now, keep, leave, close,
    rest(el, show) {
      // a pinned window waits for its own end: a hover elsewhere opens nothing
      if (pinned) return;
      leave();
      restPopup(close, () => { if (el.isConnected) now(show); }, REST_MS);
    },
    pin() { keep(); pinned = true; releasePopup(close); },
    get open() { return open; },
    get pinned() { return pinned; },
  };
}

export interface Box { left: number; top: number; right: number; bottom: number }

/** What a window must stand clear of, read once as it opens. */
export interface HoverAnchor {
  /** the chip */
  chip: Box;
  /** its card or row */
  item?: Box;
  /** that card or row with the ones next to it */
  around?: Box;
  /** the whole list */
  list?: Box;
}

/** Each kind of card or row, and the list it is in. The gauntlet's first: on its whiteboard each card is drawn alone. */
const LISTS: [item: string, list: string][] = [
  ['.gs-sport-cell', '.gs-slate'],
  ['.fk-card', '.fk-slate'],
  ['.fk-row', '.fk-daylist, .fk-rows'],
  ['.fk-tl-row', '.fk-teamlist'],
  ['.fk-cal-cell', '.fk-cal-grid'],
  ['.fk-zoom-cell', '.fk-zoom-grid'],
  ['.fk-grid-row', '.fk-grid'],
  ['.fk-vs-row', '.fk-vs-list'],
  ['.fk-spots-row', '.fk-spots-table'],
  ['.fk-notes-card', 'section'],
  ['tbody > tr', '.fk-split, table'],
  ['.fk-rail-game', '.fk-rail-sec'],
  ['li', 'ul, ol'],
];
/** Cards this close to each other are next to each other (px). */
const NEXT = 16;

const boxOf = (el: Element): Box => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom }; };
const join = (a: Box, b: Box): Box => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) });

export function hoverAnchor(el: Element): HoverAnchor {
  const chip = boxOf(el);
  for (const [sel, listSel] of LISTS) {
    const row = el.closest(sel);
    if (!row) continue;
    const item = boxOf(row);
    const list = row.closest(listSel) ?? row.parentElement!;
    let around = item;
    for (const r of list.querySelectorAll(sel)) {
      const b = boxOf(r);
      if (b.right > b.left && b.left < item.right + NEXT && b.right > item.left - NEXT && b.top < item.bottom + NEXT && b.bottom > item.top - NEXT) around = join(around, b);
    }
    return { chip, item, around, list: boxOf(list) };
  }
  return { chip };
}

const GAP = 6;
const MARGIN = 8;

/** Where a window drawn `w` × `h` goes, always inside the browser's window: beside the list, level with the chip; else
 *  on the nearest side of the neighbours where it fits whole; else of the card or row alone; else under or over the chip. */
export function placeHover({ chip, item, around, list }: HoverAnchor, w: number, h: number, winW = document.documentElement.clientWidth || innerWidth, winH = innerHeight): { left: number; top: number } {
  const left = Math.max(MARGIN, Math.min(chip.left, winW - w - MARGIN));
  const top = Math.max(MARGIN, Math.min(chip.top, winH - h - MARGIN));
  const fits = (p: { left: number; top: number }) => p.left >= MARGIN && p.top >= MARGIN && p.left + w <= winW - MARGIN && p.top + h <= winH - MARGIN;
  const away = (p: { left: number; top: number }) => Math.hypot(Math.max(p.left - chip.right, 0, chip.left - p.left - w), Math.max(p.top - chip.bottom, 0, chip.top - p.top - h));
  for (const box of [list, around, item]) {
    if (!box) continue;
    const places = [{ left: box.right + GAP, top }, { left: box.left - GAP - w, top }];
    if (box !== list) places.push({ left, top: box.bottom + GAP }, { left, top: box.top - GAP - h });
    const fit = places.filter(fits);
    if (fit.length) return fit.reduce((best, p) => (away(p) < away(best) ? p : best));
  }
  return popPlace(chip, chip.left, w, h, GAP, MARGIN, winW, winH);
}

/** Puts the window `el`, drawn at scale `s`, in its place. */
export function putHover(el: HTMLElement | null, anchor: HoverAnchor | undefined, s = 1): void {
  if (!el || !anchor) return;
  const { left, top } = placeHover(anchor, el.offsetWidth * s, el.offsetHeight * s);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}
