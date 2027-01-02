// FK-165: where a hover window goes, and when it opens and closes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHoverGate, hoverAnchor, placeHover, REST_MS, TRAVEL_MS, type Box } from '../src/components/hoverRule';
import { closeSlatePopups } from '../src/components/popupGate';

const box = (left: number, top: number, w: number, h: number): Box => ({ left, top, right: left + w, bottom: top + h });

describe('placeHover', () => {
  const chip = box(100, 306, 20, 16), item = box(50, 290, 500, 40), around = box(50, 250, 500, 120);
  const place = (a: Parameters<typeof placeHover>[0], w: number, h: number) => placeHover(a, w, h, 1000, 800);

  it('beside the list, level with the chip, when it fits there', () => {
    expect(place({ chip, item, around, list: box(50, 100, 500, 600) }, 300, 200)).toEqual({ left: 556, top: 306 });
    expect(place({ chip, item, around, list: box(400, 100, 590, 600) }, 300, 200)).toEqual({ left: 94, top: 306 });
  });
  it('no room beside the list: clear of the row and its neighbours, on the nearest side', () => {
    expect(place({ chip, item, around, list: box(10, 100, 980, 600) }, 300, 200)).toEqual({ left: 100, top: 376 });
    expect(place({ chip: box(100, 600, 20, 16), item: box(50, 590, 900, 40), around: box(50, 550, 900, 120), list: box(10, 100, 980, 600) }, 300, 200)).toEqual({ left: 100, top: 344 });
  });
  it('no room past the neighbours: clear of the row alone; none there either: under or over the chip, inside the window', () => {
    const wide = { chip, item: box(0, 290, 1000, 40), around: box(0, 10, 1000, 780), list: box(0, 0, 1000, 800) };
    expect(place(wide, 300, 400)).toEqual({ left: 100, top: 336 });
    expect(place({ chip: box(900, 300, 20, 16) }, 300, 200)).toEqual({ left: 692, top: 322 });
    expect(place({ chip }, 300, 790).top).toBe(8);
  });
});

describe('hoverAnchor', () => {
  it('a card the gauntlet draws alone: the cells next to its cell count, and the list is the whole widget', () => {
    const put = (parent: Element, cls: string, b: Box) => { const e = document.createElement('div'); e.className = cls; e.getBoundingClientRect = () => ({ ...b }) as DOMRect; return parent.appendChild(e); };
    const slate = put(document.body, 'gs-slate', box(0, 0, 320, 300));
    const cells = [0, 1, 2, 3, 4, 5].map((i) => put(slate, 'gs-sport-cell', box((i % 2) * 160, Math.floor(i / 2) * 100, 156, 96)));
    const chip = put(put(put(cells[0]!, 'fk-slate', box(0, 0, 156, 96)), 'fk-card', box(0, 0, 156, 96)), '', box(10, 10, 20, 16));
    expect(hoverAnchor(chip)).toEqual({ chip: box(10, 10, 20, 16), item: box(0, 0, 156, 96), around: box(0, 0, 316, 196), list: box(0, 0, 320, 300) });
    slate.remove();
  });
});

describe('createHoverGate', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { closeSlatePopups(); vi.useRealTimers(); });
  const el = () => document.body.appendChild(document.createElement('i'));
  const gateOf = (r?: Box) => { const onClose = vi.fn(); return { onClose, gate: createHoverGate(() => r && ({ getBoundingClientRect: () => r }) as unknown as Element, onClose) }; };

  it('opens after the rest, not before, and not once the mouse has left', () => {
    const { gate } = gateOf();
    const show = vi.fn();
    gate.rest(el(), show);
    vi.advanceTimersByTime(REST_MS - 1);
    expect(show).not.toHaveBeenCalled();
    gate.leave();
    vi.advanceTimersByTime(1000);
    expect(show).not.toHaveBeenCalled();
    gate.rest(el(), show);
    vi.advanceTimersByTime(REST_MS);
    expect(show).toHaveBeenCalledOnce();
  });
  it('stays while the mouse is on its way to it, and closes once the mouse stops or turns away', () => {
    const { gate, onClose } = gateOf(box(500, 0, 100, 100));
    gate.now(() => {});
    gate.leave();
    for (let x = 0; x <= 400; x += 50) {
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: 50 }));
      vi.advanceTimersByTime(TRAVEL_MS - 50);
    }
    expect(onClose).not.toHaveBeenCalled();
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 300, clientY: 50 }));
    vi.advanceTimersByTime(60);
    expect(onClose).toHaveBeenCalledOnce();
  });
  it('resting on another chip of the same list opens that one, though the first closes meanwhile', () => {
    const { gate } = gateOf();
    const second = vi.fn();
    gate.now(() => {});
    gate.rest(el(), second);
    vi.advanceTimersByTime(REST_MS);
    expect(second).toHaveBeenCalledOnce();
    expect(gate.open).toBe(true);
  });
  it('a pinned one stays, and a hover opens nothing while it does; closeSlatePopups also stops one about to open', () => {
    const { gate, onClose } = gateOf();
    const show = vi.fn();
    gate.now(() => {});
    gate.pin();
    gate.leave();
    gate.rest(el(), show);
    vi.advanceTimersByTime(1000);
    expect(show).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    gate.close();
    gate.rest(el(), show);
    closeSlatePopups();
    vi.advanceTimersByTime(1000);
    expect(show).not.toHaveBeenCalled();
  });
});
