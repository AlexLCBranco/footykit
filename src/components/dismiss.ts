import { useEffect, type RefObject } from 'react';

/** Closes a popover on Escape or a press outside `box`. */
export function useDismiss(open: boolean, box: RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) close(); };
    document.addEventListener('pointerdown', f);
    document.addEventListener('keydown', f);
    return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', f); };
  }, [open, box, close]);
}
