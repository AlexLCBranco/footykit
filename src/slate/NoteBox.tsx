// Slate note box: the game's note under its team rows, the card's full width — a text field the person types in (FK-114:
// selected words can be styled, RichField),
// three spaces (PRE / LIVE / POST) switched with [⇄], the space on show saved with the note. The label and the switch
// sit in the card's top-right corner (beside the odds), not in the box. It subscribes to its own game only
// (useSyncExternalStore on the notes store), so typing re-renders this box and nothing else. The box grows with its
// text up to NOTE_LINES lines (a hidden copy of the text sizes it), then scrolls inside. While the field isn't focused
// the wheel scrolls the page, never the note (onWheel below); once clicked into, the note scrolls.

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { nextSlot, SLOT_LABEL, type GameNote, type SlateNotes } from './notes';
import { MarksSpot } from './MarksSpot';
import { RichField, RichText } from './RichField';
import type { NoteFmt } from './richNote';

const LABEL: Record<string, string> = { pre: 'pregame', live: 'live', post: 'postgame' };
/** The on-screen box's height cap in lines (notes.css reads the same number). Copies are never capped. */
export const NOTE_LINES = 5;

/** The nearest ancestor that scrolls vertically (the Slate's own scroller, or the page). */
function scroller(el: HTMLElement): Element {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** A wheel over an unfocused note scrolls what is behind it, as if the note weren't a scroll box. */
export function wheelPastNote(e: WheelEvent) {
  const t = e.currentTarget as HTMLElement;
  if (document.activeElement === t || e.ctrlKey) return;
  e.preventDefault();
  const target = scroller(t);
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? target.clientHeight : 1;
  target.scrollBy({ left: e.deltaX * unit, top: e.deltaY * unit });
}

/** The space label and its switch — the card's top-right corner (`slot` only: the copy's label, no switch). */
function NoteHead({ slot, onSwitch }: { slot: GameNote['shown']; onSwitch?: () => void }) {
  const next = nextSlot(slot);
  return (
    <span className="fk-gnote-head" data-testid="note-head">
      <span className="fk-gnote-slot" data-testid="note-slot" data-slot={slot}>
        {SLOT_LABEL[slot]}
      </span>
      {onSwitch && (
        <button type="button" className="fk-gnote-switch" data-testid="note-switch" data-capture-exclude="true" title={`Show the ${LABEL[next]} note (${SLOT_LABEL[next]})`} aria-label={`Show the ${LABEL[next]} note`} onClick={onSwitch}>
          ⇄
        </button>
      )}
    </span>
  );
}

/** The caret into a note's field, after its words. */
export function focusEnd(field: HTMLElement | null | undefined) {
  if (!field) return;
  field.focus({ preventScroll: true });
  const sel = field.ownerDocument.getSelection();
  sel?.selectAllChildren(field);
  if (sel?.rangeCount) sel.collapseToEnd();
}

export function NoteBox({ store, gameId, label, marks = true }: { store: SlateNotes; gameId: string; label: string; /** FK-163: false on a card that has its eyes elsewhere */ marks?: boolean }) {
  const note = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(gameId, fn), [store, gameId]),
    () => store.get(gameId),
  );
  const slot = note.shown;
  const field = useRef<HTMLDivElement>(null);
  const onChange = useCallback((text: string, fmt: NoteFmt | undefined) => store.set(gameId, { [slot]: text, fmt } as Partial<GameNote>), [store, gameId, slot]);
  // non-passive (React's onWheel can't preventDefault)
  useEffect(() => {
    const t = field.current;
    t?.addEventListener('wheel', wheelPastNote, { passive: false });
    return () => t?.removeEventListener('wheel', wheelPastNote);
  }, []);
  return (
    <>
      <NoteHead slot={slot} onSwitch={() => store.set(gameId, { shown: nextSlot(slot) }, true)} />
      {/* FK-113: the match's marks, in the empty corner right above PRE ⇄ */}
      {marks && <MarksSpot store={store} gameId={gameId} note={note} label={label} />}
      <div className="fk-gnote" data-testid="note" data-slot={slot}>
        <span className="fk-gnote-grow" data-text={`${note[slot]} `}>
          <RichField note={note} slot={slot} fieldRef={field} label={`${SLOT_LABEL[slot]} note, ${label}`} onChange={onChange} onBlur={() => store.flush()} />
        </span>
      </div>
    </>
  );
}

/** The note box as it is copied: the shown space's label (no switch) and its whole text — never capped, no scrollbar. */
export function NoteCopy({ note }: { note: GameNote }) {
  return (
    <>
      <NoteHead slot={note.shown} />
      <div className="fk-gnote fk-gnote-copy" data-testid="note" data-slot={note.shown}>
        <span className="fk-gnote-grow">
          <span className="fk-gnote-text fk-gnote-static" data-testid="note-text">
            <RichText note={note} slot={note.shown} />
          </span>
        </span>
      </div>
    </>
  );
}
