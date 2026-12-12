import { useLayoutEffect, type RefObject } from 'react';

// FK-108 (gauntlet GT-30): one hover window open at a time across every card of the page (streak, season series,
// competition, game links), the way calendarkit's kit does it (its src/slate/popupGate.ts, same names): a hook that
// opens a window claims the gate, which closes the window open before it at once, in the same render; never two open.
// A host (the gauntlet's whiteboard) also gets a "close now" (closeSlatePopups: after a pan or zoom, without waiting
// for a window's own 100 ms close) and can give the layer the windows are drawn in (setSlatePopupLayer), so an item over
// the cards never covers them. Without a layer the windows are drawn where they always were.

let active: (() => void) | undefined;
let layer: HTMLElement | null = null;

/** `close` (a hook's own, stable) now holds the gate; the window holding it before closes. */
export function claimPopup(close: () => void): void {
  if (active && active !== close) active();
  active = close;
}

/** `close` gives the gate up (its window closed). */
export function releasePopup(close: () => void): void {
  if (active === close) active = undefined;
}

/** Closes the open hover window now, whichever card's it is. A season series pinned by a click stays (it is not a
 *  hover window: Escape or a click outside closes it). */
export function closeSlatePopups(): void {
  const close = active;
  active = undefined;
  close?.();
}

/** The host's layer for the hover windows (the season series too, not inside the card); null: as before. */
export function setSlatePopupLayer(el: HTMLElement | null): void {
  layer = el;
}

/** The host's layer while it is on the page, else null. */
export function slatePopupLayer(): HTMLElement | null {
  return layer?.isConnected ? layer : null;
}

// FK-116 (gauntlet GT-39, calendarkit CK-66): a host draws a Slate small or big on its whiteboard and sets the CSS
// custom property --slate-pop-scale (on the hovered element or any parent) to the size it is drawn at. Every hover
// window reads it when it opens and is drawn at that scale (scaled from its top-left corner); where it goes is worked
// out from its drawn size, so it stays inside the browser's window and next to what was hovered. Nothing on the
// FootyKit site sets it: the scale is 1 and nothing changes there.

/** The scale for a window opened from `el`: --slate-pop-scale on it or a parent; none, 0 or not a number = 1. */
export function popScale(el: Element | null | undefined): number {
  if (!el || typeof getComputedStyle !== 'function') return 1;
  const v = parseFloat(getComputedStyle(el).getPropertyValue('--slate-pop-scale'));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

/** The style that draws a window at scale `s` (nothing at 1); its widest stays the browser window less 16 px, drawn
 *  (`cap`: a widest of its own, in its own pixels). */
export function popScaleStyle(s: number, cap?: string): Record<string, string> {
  if (s === 1) return {};
  const fit = `calc((100vw - 16px) / ${s})`;
  return { transform: `scale(${s})`, transformOrigin: '0 0', maxWidth: cap ? `min(${fit}, ${cap})` : fit };
}

/** Where a window drawn `w` × `h` (its drawn size, scale counted) goes beside `at`: below it when it fits, else above
 *  it, else as low as the window allows; `x` is its left edge before it is kept inside the window. */
export function popPlace(at: { top: number; bottom: number }, x: number, w: number, h: number, gap = 6, margin = 8, winW = innerWidth, winH = innerHeight): { left: number; top: number } {
  const left = Math.max(margin, Math.min(x, winW - w - margin));
  const below = at.bottom + gap;
  const top = below + h <= winH - margin ? below : at.top - gap - h >= margin ? at.top - gap - h : Math.max(margin, winH - margin - h);
  return { left, top };
}

/** A window that guesses its height when drawn at full size (the game links, the team tags): drawn at another scale
 *  it is measured and placed by popPlace instead (gap 4 px under or over `at`), so it always fits the window. */
export function useScaledPlace(ref: RefObject<HTMLElement | null>, at: DOMRect | undefined, s: number, gap: number): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !at || s === 1) return;
    const { left, top } = popPlace(at, at.left, el.offsetWidth * s, el.offsetHeight * s, gap);
    Object.assign(el.style, { left: `${left}px`, top: `${top}px`, bottom: 'auto', transformOrigin: '0 0' });
  });
}
