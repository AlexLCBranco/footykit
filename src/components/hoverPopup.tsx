// A hover pop-up over any element carrying `attr` (calendarkit's src/slate/hoverPopup.tsx): below the element (above
// when there is no room), it stays while the pointer is on the element or on the pop-up — so its links can be
// clicked — and closes HOVER_CLOSE_MS after the pointer leaves both, or on Escape. With `pin`, a click on the element
// pins it: it stays until Escape, a click outside it, or another click on the element. Never in a copied image
// (data-capture-exclude). No timer at rest. Whether it is open is kept in a ref as well as in state: a fast sweep fires
// the next mouseover before React re-renders, and a handler reading only the state would never schedule the close.
// Used by the league tables' records (FK-81) and the competition icons' tables (FK-82).

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { claimPopup, releasePopup } from './popupGate';

/** How long the pop-up stays after the pointer leaves the element and the pop-up (the trip into it). */
export const HOVER_CLOSE_MS = 100;

export function useHoverPopup(attr: string, render: (value: string, close: () => void) => ReactNode, box: { className: string; label: string; testId: string; pin?: boolean; /** FK-158: opens once the pointer has rested this long on the element (ms), and closes the page's other hover windows (popupGate) */ delay?: number; /** FK-158: over the element first, where there is room */ above?: (el: Element) => boolean }) {
  const [open, setOpen] = useState<{ value: string; x: number; top: number; bottom: number; above?: boolean }>();
  const ref = useRef<HTMLDivElement>(null);
  const closer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const opener = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isOpen = useRef(false);
  const pinned = useRef(false);
  const [isPinned, setPinned] = useState(false);
  const [close] = useState(() => () => {
    clearTimeout(closer.current);
    clearTimeout(opener.current);
    releasePopup(close);
    if (!isOpen.current) return;
    isOpen.current = false;
    pinned.current = false;
    setPinned(false);
    setOpen(undefined);
  });
  const keep = () => { clearTimeout(closer.current); clearTimeout(opener.current); };
  const later = () => {
    keep();
    if (pinned.current) return;
    if (isOpen.current) closer.current = setTimeout(close, HOVER_CLOSE_MS);
  };
  const show = (el: Element) => {
    keep();
    if (!el.isConnected) return;
    if (box.delay) claimPopup(close);
    isOpen.current = true;
    const r = el.getBoundingClientRect();
    const value = el.getAttribute(attr)!;
    setOpen((o) => (o && o.value === value && o.top === r.top && o.x === r.left + r.width / 2 ? o : { value, x: r.left + r.width / 2, top: r.top, bottom: r.bottom, above: box.above?.(el) }));
  };
  const over = (e: SyntheticEvent) => {
    const t = e.target as Element;
    if (ref.current?.contains(t)) return keep();
    const el = t.closest?.(`[${attr}]`);
    if (!el) return later();
    // pinned: another element's pop-up waits for the pin to end
    if (pinned.current && el.getAttribute(attr) !== open?.value) return;
    if (!box.delay || (isOpen.current && el.getAttribute(attr) === open?.value)) return show(el);
    // a click's own focus opens nothing: the click goes to another page
    if (e.type === 'focus' && !el.matches(':focus-visible')) return;
    later();
    opener.current = setTimeout(() => show(el), box.delay);
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    const w = el.offsetWidth;
    el.style.left = `${Math.max(8, Math.min(open.x - w / 2, window.innerWidth - w - 8))}px`;
    const below = open.bottom + 6;
    const over = open.top - el.offsetHeight - 6;
    if (open.above && over >= 4) el.style.top = `${over}px`;
    else el.style.top = `${below + el.offsetHeight <= window.innerHeight - 4 ? below : Math.max(4, over)}px`;
  });
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, close]);
  // a pinned pop-up closes on a press outside it and its element
  useEffect(() => {
    if (!isPinned) return;
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !t.closest?.(`[${attr}]`)) close();
    };
    window.addEventListener('pointerdown', outside, true);
    return () => window.removeEventListener('pointerdown', outside, true);
  }, [isPinned, attr, close]);
  const click = (e: SyntheticEvent) => {
    if (!box.pin) return;
    const el = (e.target as Element).closest?.(`[${attr}]`);
    if (!el || ref.current?.contains(e.target as Node)) return;
    if (pinned.current && open?.value === el.getAttribute(attr)) return close();
    show(el);
    pinned.current = true;
    setPinned(true);
  };
  useEffect(() => close, [close]);
  const content = open ? render(open.value, close) : null;
  return {
    close,
    handlers: {
      onMouseOver: over,
      onFocus: (e: SyntheticEvent) => ((e.target as Element).closest?.(`[${attr}]`) || ref.current?.contains(e.target as Node) ? over(e) : undefined),
      onMouseLeave: later,
      onClick: click,
    },
    node: content && (
      <div ref={ref} className={`fk-pop fk-hover-pop ${box.className}`} role="dialog" aria-label={box.label} data-testid={box.testId} data-pinned={isPinned || undefined} data-capture-exclude="true" data-no-marquee="true" onMouseEnter={keep} onMouseLeave={later}>
        {content}
      </div>
    ),
  };
}
