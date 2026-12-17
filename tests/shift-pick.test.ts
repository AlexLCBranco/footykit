// FK-135: which game a Shift + click picks, and the pick's toggle on the box's store.
import { describe, expect, it } from 'vitest';
import { createSelectionStore, shiftPickId, togglePick } from '../src/components/selection';

function page() {
  document.body.innerHTML = `
    <div id="area">
      <div data-game-id="g1"><a class="fk-ext" href="#">↗</a><span class="t">Arsenal</span></div>
      <article data-game-id="g2"><button type="button">team</button><div class="fk-gnote"><textarea></textarea></div></article>
      <div class="gap">empty</div>
    </div>
    <div data-game-id="g3" id="outside">not in the view</div>
    <div id="pop" data-no-marquee="true"><div data-game-id="g4"><span class="t">in a pop-up</span></div></div>`;
  return document.getElementById('area')!;
}

describe('FK-135 shiftPickId', () => {
  it('any part of a game in the view picks it, its links and buttons too', () => {
    const area = page();
    expect(shiftPickId(area.querySelector('.t'), area)).toBe('g1');
    expect(shiftPickId(area.querySelector('a'), area)).toBe('g1');
    expect(shiftPickId(area.querySelector('button'), area)).toBe('g2');
  });
  it('not a note, empty space, a game outside the view, a pop-up', () => {
    const area = page();
    expect(shiftPickId(area.querySelector('textarea'), area)).toBeUndefined();
    expect(shiftPickId(area.querySelector('.gap'), area)).toBeUndefined();
    expect(shiftPickId(document.getElementById('outside'), area)).toBeUndefined();
    expect(shiftPickId(document.querySelector('#pop .t'), document.body)).toBeUndefined();
    expect(shiftPickId(null, area)).toBeUndefined();
  });
});

describe('FK-135 togglePick', () => {
  it('adds, then takes out, keeping what a box selected', () => {
    const store = createSelectionStore();
    store.set(['a', 'b']);
    togglePick(store, 'c');
    expect([...store.get()].sort()).toEqual(['a', 'b', 'c']);
    togglePick(store, 'a');
    expect([...store.get()].sort()).toEqual(['b', 'c']);
    togglePick(store, 'b');
    togglePick(store, 'c');
    expect(store.get().size).toBe(0);
  });
});
