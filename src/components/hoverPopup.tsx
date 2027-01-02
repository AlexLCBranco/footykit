// A hover pop-up over any element carrying `attr` (calendarkit's src/slate/hoverPopup.tsx). When it opens and closes and
// where it stands: hoverRule.ts (FK-165). It stays while the pointer is on the element or on the pop-up, so its links can
// be clicked; Escape closes it. With `pin`, a click on the element pins it: it stays until Escape, a click outside it, or
// another click on the element. Never in a copied image (data-capture-exclude).
// Used by the league tables' records (FK-81), a club's matches around one (FK-158) and the injury news (FK-162).

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { byKeyboard, createHoverGate, hoverAnchor, putHover, type HoverAnchor } from './hoverRule';

export function useHoverPopup(attr: string, render: (value: string, close: () => void) => ReactNode, box: { className: string; label: string; testId: string; pin?: boolean }) {
  const [open, setOpen] = useState<{ value: string; el: Element; anchor: HoverAnchor }>();
  const ref = useRef<HTMLDivElement>(null);
  const [isPinned, setPinned] = useState(false);
  const [gate] = useState(() => createHoverGate(() => ref.current, () => { setPinned(false); setOpen(undefined); }));
  const { close, keep, leave } = gate;
  const show = (el: Element) => () => setOpen({ value: el.getAttribute(attr)!, el, anchor: hoverAnchor(el) });
  const over = (e: SyntheticEvent) => {
    const t = e.target as Element;
    if (ref.current?.contains(t)) return keep();
    const el = t.closest?.(`[${attr}]`);
    if (!el) return leave();
    if (gate.open && open?.el === el) return keep();
    gate.rest(el, show(el));
  };
  const focus = (e: SyntheticEvent) => {
    const t = e.target as Element;
    if (ref.current?.contains(t)) return keep();
    // a button whose chip is inside it (a club's name and its dots) has the focus for it
    const el = t.closest?.(`[${attr}]`) ?? (t.matches?.('button') ? t.querySelector(`[${attr}]`) : null);
    if (!el) return leave();
    if (byKeyboard(t) && !gate.pinned) gate.now(show(el));
  };
  useLayoutEffect(() => putHover(ref.current, open?.anchor));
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
    if (gate.pinned && open?.value === el.getAttribute(attr)) return close();
    gate.now(show(el));
    gate.pin();
    setPinned(true);
  };
  useEffect(() => close, [close]);
  const content = open ? render(open.value, close) : null;
  return {
    close,
    handlers: {
      onMouseOver: over,
      onFocus: focus,
      onMouseLeave: leave,
      onClick: click,
    },
    node: content && (
      <div ref={ref} className={`fk-pop fk-hover-pop ${box.className}`} role="dialog" aria-label={box.label} data-testid={box.testId} data-pinned={isPinned || undefined} data-capture-exclude="true" data-no-marquee="true" onMouseEnter={keep} onMouseLeave={leave}>
        {content}
      </div>
    ),
  };
}
