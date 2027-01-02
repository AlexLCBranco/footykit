// FK-116 (gauntlet GT-39, calendarkit CK-66): the hover windows read --slate-pop-scale from what was hovered and are
// drawn at that scale, placed by their drawn size; also in the host's layer. Sizes on a real page: e2e/fk116.spec.ts.

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { REST_MS } from '../src/components/hoverRule';
import { popPlace, popScale, popScaleStyle } from '../src/components/popupGate';
import { closeSlatePopups, setSlatePopupLayer, SlateDay } from '../src/slate/kit';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const TZ = 'America/Sao_Paulo';
const data = buildModel(snap, TZ);
const DAY = '2026-11-21';
const NOW = Date.parse('2026-11-21T15:00:00Z');

beforeEach(() => vi.useFakeTimers());
afterEach(() => { act(() => closeSlatePopups()); setSlatePopupLayer(null); cleanup(); vi.useRealTimers(); document.body.innerHTML = ''; });

/** The mouse goes on the chip and rests there (FK-165). */
const rest = {
  mouseEnter: (el: Element) => { fireEvent.mouseEnter(el); act(() => { vi.advanceTimersByTime(REST_MS); }); },
  mouseOver: (el: Element) => { fireEvent.mouseOver(el); act(() => { vi.advanceTimersByTime(REST_MS); }); },
};

describe('popScale', () => {
  it('reads --slate-pop-scale; none, 0, negative or not a number is 1', () => {
    const el = document.body.appendChild(document.createElement('div'));
    expect(popScale(el)).toBe(1);
    expect(popScale(null)).toBe(1);
    for (const [v, s] of [['0.5', 0.5], [' 2 ', 2], ['0', 1], ['-1', 1], ['big', 1]] as const) {
      el.style.setProperty('--slate-pop-scale', v);
      expect(popScale(el), v).toBe(s);
    }
  });
});

describe('popScaleStyle', () => {
  it('is nothing at 1, a scale from the top-left corner otherwise, its widest kept inside the window when drawn', () => {
    expect(popScaleStyle(1)).toEqual({});
    expect(popScaleStyle(0.5)).toEqual({ transform: 'scale(0.5)', transformOrigin: '0 0', maxWidth: 'calc((100vw - 16px) / 0.5)' });
    expect(popScaleStyle(2, '720px').maxWidth).toBe('min(calc((100vw - 16px) / 2), 720px)');
  });
});

describe('popPlace', () => {
  const at = { top: 500, bottom: 520 };
  it('below what was hovered when its drawn size fits', () => {
    expect(popPlace(at, 100, 200, 100, 6, 8, 1000, 800)).toEqual({ left: 100, top: 526 });
  });
  it('a window drawn twice as big goes above instead, and left so its right edge stays in', () => {
    expect(popPlace(at, 900, 400, 300, 6, 8, 1000, 800)).toEqual({ left: 592, top: 194 });
  });
  it('too tall for either side: as low as the window allows, never above its top', () => {
    expect(popPlace(at, 0, 100, 700, 6, 8, 1000, 800)).toEqual({ left: 8, top: 92 });
    expect(popPlace(at, 0, 100, 900, 6, 8, 1000, 800).top).toBe(8);
  });
});

describe('the windows at a scale', () => {
  it('the competition window and the streak are drawn at the hovered element\'s scale, in the host\'s layer too', () => {
    const layer = document.body.appendChild(document.createElement('div'));
    setSlatePopupLayer(layer);
    render(<SlateDay data={data} day={DAY} timeZone={TZ} now={NOW} />);
    // FK-134: with the round chip after the icon, the hover belongs to the icon and the chip together
    const icon = screen.getAllByTestId('comp-mark')[0]!;
    const mark = icon.closest<HTMLElement>('.fk-comp-chipped') ?? icon;
    mark.style.setProperty('--slate-pop-scale', '0.5');
    rest.mouseEnter(mark);
    const comp = screen.getByTestId('comp-popup');
    expect(layer.contains(comp)).toBe(true);
    expect(comp.style.transform).toBe('scale(0.5)');
    act(() => closeSlatePopups());
    const streak = screen.getAllByTestId('streak')[0]!;
    streak.style.setProperty('--slate-pop-scale', '1.5');
    rest.mouseOver(streak);
    expect(screen.getByTestId('streak-popup').style.transform).toBe('scale(1.5)');
  });

  it('without the property nothing is scaled', () => {
    render(<SlateDay data={data} day={DAY} timeZone={TZ} now={NOW} />);
    rest.mouseEnter(screen.getAllByTestId('comp-mark')[0]!);
    expect(screen.getByTestId('comp-popup').style.transform).toBe('');
    act(() => closeSlatePopups());
    rest.mouseEnter(screen.getAllByTestId('series-chip')[0]!);
    expect(screen.getByTestId('series-popup').style.transform).toBe('');
  });
});
