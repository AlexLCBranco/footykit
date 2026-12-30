// FK-160 (calendarkit CK-181, its gridDrag.ts): the Grid's days follow a sideways drag. While the pointer moves only one
// CSS variable is written (the offset from the nearest whole day); React renders once per day passed. The release settles
// on that day and tells the host once. A press that moves less than DRAG_THRESHOLD stays a click. Mouse only.

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { swallowNextClick } from './selection';

/** Pointer travel (px) before a press on the Grid is a drag; less is a click. */
export const DRAG_THRESHOLD = 5;
/** How long the days take to settle on the release (ms; leagueGrid.css has the same). */
const SETTLE_MS = 120;

/**
 * Where a drag of `dx` px has the days: `shift` whole days from the start (dragging right is earlier: negative), the
 * nearest to the pointer, and the `offset` (px) the columns stand off that day. `range`: how many days back (≤ 0) and
 * on (≥ 0) there are; the data's ends stop it.
 */
export function dragDays(dx: number, pitch: number, range: readonly [number, number]): { shift: number; offset: number } {
  const x = Math.min(-range[0] * pitch, Math.max(-range[1] * pitch, dx));
  const shift = Math.round(-x / pitch) || 0;
  return { shift, offset: x + shift * pitch };
}

/**
 * The drag on the Grid's table. `shift` is undefined at rest; while dragging or settling it is how many days the
 * columns on show are from the start, and one more day is drawn at each side. `onMove`: the release's days (never 0).
 */
export function useGridDrag(range: readonly [number, number], onMove: (days: number) => void) {
  const [shift, setShift] = useState<number>();
  const latest = useRef({ range, onMove });
  latest.current = { range, onMove };
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    const { range } = latest.current;
    if (e.button !== 0 || !e.isPrimary || e.pointerType !== 'mouse' || e.shiftKey) return;
    stop.current?.(); // still settling from the last one
    const table = e.currentTarget;
    const { pointerId, clientX, clientY } = e;
    const pitch = table.querySelector('[data-testid="grid-day"]')?.getBoundingClientRect().width ?? 0;
    if (pitch <= 0) return;
    let dragging = false;
    let at = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const move = (ev: PointerEvent) => {
      if (!dragging) {
        if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < DRAG_THRESHOLD) return;
        dragging = true;
        // captured only once it is a drag: a plain click must reach what is under it
        table.setPointerCapture(pointerId);
        table.style.setProperty('--fk-gpitch', `${pitch}px`);
        flushSync(() => setShift(0));
      }
      const { shift, offset } = dragDays(ev.clientX - clientX, pitch, range);
      if (shift !== at) flushSync(() => setShift((at = shift)));
      table.style.setProperty('--fk-gdx', `${offset}px`);
    };
    const unlisten = () => {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', cancel, true);
    };
    const rest = () => {
      stop.current = undefined;
      clearTimeout(timer);
      unlisten();
      delete table.dataset.settle;
      for (const v of ['--fk-gpitch', '--fk-gdx']) table.style.removeProperty(v);
      setShift(undefined);
    };
    const up = (ev: PointerEvent) => {
      move(ev); // the last position counts
      unlisten();
      if (!dragging) return void (stop.current = undefined);
      swallowNextClick(table);
      // the new first day and the columns' own shift change in one render, so nothing jumps
      flushSync(() => {
        if (at) latest.current.onMove(at);
        setShift(0);
      });
      table.dataset.settle = '';
      table.style.setProperty('--fk-gdx', '0px');
      timer = setTimeout(rest, SETTLE_MS);
    };
    const cancel = () => rest();
    stop.current = rest;
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', cancel, true);
  }, []);

  return { shift, onPointerDown };
}
