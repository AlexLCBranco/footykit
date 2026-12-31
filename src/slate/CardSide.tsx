// FK-163: what a Slate card shows of your own while its note box is hidden: the eyes (FK-113's marks) at its right edge on
// the first team's line, the note in one line after the stadium's name, and stay away / the one bet at that line's end.
// All of it sits in room the card already has: the card never grows, but for a note opened to write in a host (below).
//
// The eyes are drawn inside the stadium line and lifted to the first team's line (slateSide.css). The gauntlet lays the
// same card out as one line and hides the stadium line there: what is in it goes along, and its own columns stay whole.

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { MarksSpot, SideMarks } from './MarksSpot';
import { focusEnd, NoteBox } from './NoteBox';
import { filledSlots, SLOT_LABEL, SLOT_WORDS, type GameNote, type SlateNotes, type Slot } from './notes';
import '../components/slateSide.css';

/** A match's note; re-draws on that match's changes only. */
function useNote(store: SlateNotes, gameId: string): GameNote {
  const get = () => store.get(gameId);
  return useSyncExternalStore(useCallback((fn: () => void) => store.subscribe(gameId, fn), [store, gameId]), get, get);
}

/** The slot the line shows: the one on show, or the first one with words when that one is empty; none: no line. */
export function lineSlot(note: GameNote): Slot | undefined {
  const filled = filledSlots(note);
  return filled.includes(note.shown) ? note.shown : filled[0];
}
/** Where the line's ⇄ goes: the next note with words; none when only one has any. */
export function lineNext(note: GameNote): Slot | undefined {
  const filled = filledSlots(note), at = lineSlot(note);
  return filled.length > 1 ? filled[(filled.indexOf(at!) + 1) % filled.length] : undefined;
}

export interface CardSideProps { store: SlateNotes; gameId: string; label: string }

/** "PRE ⇄ Watch the left back…": never in a picture, as the "N" (your words are yours). */
export function NoteLine({ store, gameId, onWrite }: CardSideProps & { onWrite: (slot: Slot, at: DOMRect) => void }) {
  const note = useNote(store, gameId);
  const slot = lineSlot(note);
  if (!slot) return null;
  const next = lineNext(note);
  return (
    <span className="fk-note-line" data-testid="note-line" data-slot={slot} data-capture-exclude="true" data-no-marquee="true">
      <span className="fk-note-line-slot" title={`Your note for ${SLOT_WORDS[slot]}`}>{SLOT_LABEL[slot]}</span>
      <button type="button" className="fk-note-line-switch" data-testid="note-line-switch" disabled={!next} aria-label="Show your next note"
        title={next ? `Show your note for ${SLOT_WORDS[next]} (${SLOT_LABEL[next]})` : 'You wrote only this note on this match'}
        onClick={(e) => { e.stopPropagation(); if (next) store.set(gameId, { shown: next }, true); }}>⇄</button>
      <button type="button" className="fk-note-line-text" data-testid="note-line-text" data-note={gameId} title={`${note[slot].trim()}\n\nClick to change it`}
        onClick={(e) => { e.stopPropagation(); onWrite(slot, e.currentTarget.getBoundingClientRect()); }}>{note[slot].trim().replace(/\s+/g, ' ')}</button>
    </span>
  );
}

/** The eyes at the card's right edge, and the other marks at the end of the stadium line (`side`). */
export function CardEyes({ store, gameId, label, side }: CardSideProps & { side: boolean }) {
  const note = useNote(store, gameId);
  return (
    <>
      {side && <SideMarks marks={note.marks} />}
      <span className="fk-card-eyes" data-testid="card-eyes"><MarksSpot store={store} gameId={gameId} note={note} label={label} eyesOnly /></span>
    </>
  );
}

/** The note opened to write on the card itself, in a host without the app's note window: the note box under the stadium
 * line, until it is left (Escape, or a press elsewhere). */
export function NoteWriter({ store, gameId, label, onDone }: CardSideProps & { onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // a moment later: a whiteboard takes the focus back to itself while it handles the same press
  useEffect(() => {
    const t = setTimeout(() => focusEnd(box.current?.querySelector<HTMLElement>('[data-testid="note-text"]')));
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="fk-card-note" ref={box} data-testid="note-writer"
      onKeyDown={(e) => { if (e.key === 'Escape') { store.flush(); onDone(); } }}
      onBlur={(e) => { if (document.hasFocus() && !e.currentTarget.contains(e.relatedTarget)) onDone(); }}>
      <NoteBox store={store} gameId={gameId} label={label} marks={false} />
    </div>
  );
}
