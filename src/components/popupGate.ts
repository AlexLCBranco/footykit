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
