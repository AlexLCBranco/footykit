// FK-134: the rounds' column in a list of match rows ("R17", "Semi-final, game 1"). Every row's round starts at the same
// x, so the column is as wide as the list's longest round text, and the list grows by it (a long cup stage never pushes
// one row's other columns). When the window has no room for the list grown by the full texts, the whole list shows the
// short forms ("SF 1", "LP R6"); the hover over the competition still says it in words. Nothing is ever cut with "…".
// The widths are measured on a canvas in the rounds' own font, so no row is laid out twice.

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

/** The room between the competition's name and its round. */
export const ROUND_GAP = 6;

let canvas: HTMLCanvasElement | undefined;
function widest(font: string, texts: string[]): number {
  canvas ??= document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  // no canvas (the unit tests' DOM): about 7 px a letter at 12 px
  if (!ctx) return Math.max(0, ...texts.map((t) => t.length * 7));
  ctx.font = font;
  return Math.max(0, ...texts.map((t) => ctx.measureText(t).width));
}

export interface RoundColumn {
  /** the column's width with its gap (0: no round in the list) */
  col: number;
  short: boolean;
  /** the list element's CSS variables and its data-rounds */
  style: CSSProperties;
  attrs: { 'data-rounds': 'full' | 'short' | 'none' };
}

/**
 * The rounds' column of the list in `ref` (it holds the rows; its parent's width is the room the list may take).
 * `base`: the list's width without rounds; `reserve`: room kept free in the parent (see DayList). `key` changes when the
 * rows do.
 */
export function useRoundColumn(ref: RefObject<HTMLElement | null>, base: number, reserve: number, key: unknown): RoundColumn {
  const [state, setState] = useState({ w: 0, short: false, any: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => {
      const spans = [...el.querySelectorAll<HTMLElement>('[data-round-full]')];
      if (!spans.length) {
        setState((s) => (s.any ? { w: 0, short: false, any: false } : s));
        return;
      }
      const font = getComputedStyle(spans[0]!).font;
      // +1: the canvas and the page round sub-pixels apart
      const full = Math.ceil(widest(font, spans.map((s) => s.dataset.roundFull!))) + 1;
      const short = Math.ceil(widest(font, spans.map((s) => s.dataset.roundShort!))) + 1;
      const room = (el.parentElement?.clientWidth ?? Infinity) - reserve;
      const useShort = base + full + ROUND_GAP > room;
      const w = useShort ? short : full;
      setState((s) => (s.any && s.w === w && s.short === useShort ? s : { w, short: useShort, any: true }));
    };
    run();
    // the webfont can arrive after the first measure, and the window can change size
    let live = true;
    document.fonts?.ready.then(() => { if (live) run(); });
    const parent = el.parentElement;
    const ro = parent && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(run) : undefined;
    if (parent) ro?.observe(parent);
    return () => { live = false; ro?.disconnect(); };
  }, [ref, base, reserve, key]);
  const col = state.any ? state.w + ROUND_GAP : 0;
  return {
    col,
    short: state.short,
    style: { '--fk-round-w': `${state.w}px`, '--fk-round-col': `${col}px` } as CSSProperties,
    attrs: { 'data-rounds': !state.any ? 'none' : state.short ? 'short' : 'full' },
  };
}
