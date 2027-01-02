// FK-108 (gauntlet GT-30): the kit's hover windows for a host: closeSlatePopups() closes the open one at once (not after
// the window's own 100 ms), one window at a time across every card of the page (each card on its own, as the gauntlet
// draws them), and setSlatePopupLayer(el) draws them, the season series too, in the host's layer.

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { REST_MS } from '../src/components/hoverRule';
import { closeSlatePopups, setSlatePopupLayer, SlateDay, SlateMatchCard, slateMatches } from '../src/slate/kit';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const TZ = 'America/Sao_Paulo';
const data = buildModel(snap, TZ);
const DAY = '2026-11-21';
const NOW = Date.parse('2026-11-21T15:00:00Z');

const popups = () => document.querySelectorAll('[data-testid="streak-popup"], [data-testid="series-popup"], [data-testid="comp-popup"]');

beforeEach(() => vi.useFakeTimers()); // the clock moves only while the mouse rests: only what the kit closes at once counts
afterEach(() => { act(() => closeSlatePopups()); setSlatePopupLayer(null); cleanup(); vi.useRealTimers(); document.body.innerHTML = ''; });

/** The mouse goes on the chip and rests there (FK-165). */
const rest = {
  mouseEnter: (el: Element) => { fireEvent.mouseEnter(el); act(() => { vi.advanceTimersByTime(REST_MS); }); },
  mouseOver: (el: Element) => { fireEvent.mouseOver(el); act(() => { vi.advanceTimersByTime(REST_MS); }); },
};

/** Every match of the day as its own card (the gauntlet's whiteboard draws one SlateMatchCard per item). */
function cards() {
  return render(<>{slateMatches(data, DAY).map((m) => <SlateMatchCard key={m.id} data={data} matchId={m.id} timeZone={TZ} now={NOW} />)}</>);
}

describe('the kit\'s hover windows', () => {
  it('closeSlatePopups closes an open streak window at once, without waiting for its timer', () => {
    render(<SlateDay data={data} day={DAY} timeZone={TZ} now={NOW} />);
    rest.mouseOver(screen.getAllByTestId('streak')[0]!);
    expect(screen.getAllByTestId('streak-popup')).toHaveLength(1);
    act(() => closeSlatePopups());
    expect(popups()).toHaveLength(0);
  });

  it('closeSlatePopups closes a hovered season series and a competition window too', () => {
    render(<SlateDay data={data} day={DAY} timeZone={TZ} now={NOW} />);
    rest.mouseEnter(screen.getAllByTestId('series-chip')[0]!);
    expect(screen.getAllByTestId('series-popup')).toHaveLength(1);
    act(() => closeSlatePopups());
    expect(popups()).toHaveLength(0);
    rest.mouseEnter(screen.getAllByTestId('comp-mark')[0]!);
    expect(screen.getAllByTestId('comp-popup')).toHaveLength(1);
    act(() => closeSlatePopups());
    expect(popups()).toHaveLength(0);
  });

  it('a season series pinned by a click is not a hover window: it stays', () => {
    render(<SlateDay data={data} day={DAY} timeZone={TZ} now={NOW} />);
    fireEvent.click(screen.getAllByTestId('series-chip')[0]!);
    act(() => closeSlatePopups());
    expect(screen.getAllByTestId('series-popup')).toHaveLength(1);
  });

  it('a fast sweep over the chips of different cards leaves one window open', () => {
    cards();
    const streaks = screen.getAllByTestId('streak');
    const a = streaks[0]!, b = streaks.find((s) => s.closest('[data-testid="slate-match"]') !== a.closest('[data-testid="slate-match"]'))!;
    fireEvent.mouseOver(a);
    expect(popups()).toHaveLength(0); // FK-165: passing by opens nothing
    rest.mouseOver(a);
    rest.mouseOver(b); // the pointer is on the second card before the first card's leave
    expect(popups()).toHaveLength(1);
    const series = screen.getAllByTestId('series-chip')[0]!;
    rest.mouseEnter(series);
    expect(popups()).toHaveLength(1);
    expect(screen.getAllByTestId('series-popup')).toHaveLength(1);
    rest.mouseEnter(screen.getAllByTestId('comp-mark').find((c) => c.closest('[data-testid="slate-match"]') !== series.closest('[data-testid="slate-match"]'))!);
    expect(popups()).toHaveLength(1);
    expect(screen.getAllByTestId('comp-popup')).toHaveLength(1);
  });

  it('with a host layer, the windows (the season series too) are drawn in it, not inside the card', () => {
    const layer = document.body.appendChild(document.createElement('div'));
    setSlatePopupLayer(layer);
    cards();
    const chip = screen.getAllByTestId('series-chip')[0]!;
    rest.mouseEnter(chip);
    const series = screen.getByTestId('series-popup');
    expect(layer.contains(series)).toBe(true);
    expect(chip.closest('[data-testid="slate-match"]')!.contains(series)).toBe(false);
    act(() => closeSlatePopups());
    rest.mouseOver(screen.getAllByTestId('streak')[0]!);
    expect(layer.contains(screen.getByTestId('streak-popup'))).toBe(true);
    act(() => closeSlatePopups());
    rest.mouseEnter(screen.getAllByTestId('comp-mark')[0]!);
    expect(layer.contains(screen.getByTestId('comp-popup'))).toBe(true);
  });

  it('no layer given: the season series is drawn inside its card, as before', () => {
    cards();
    const chip = screen.getAllByTestId('series-chip')[0]!;
    rest.mouseEnter(chip);
    expect(chip.closest('[data-testid="slate-match"]')!.contains(screen.getByTestId('series-popup'))).toBe(true);
  });
});
