// FK-156 (calendarkit CK-182, CK-196): the day's own note, for words about the whole day and not about one match: one thin
// line between the Slate's header line and the first row of cards, there while the notes are shown. It grows downward only
// while it is typed in; left, it is one line again and the rest is in its hover. One text per day, saved like a match's
// note (notes.ts: the same store, by date). footykit's own Slates pass it in (Footy.tsx), so the Slate kit carries none.

import { useCallback, useEffect, useRef, useSyncExternalStore, type SyntheticEvent } from 'react';
import { wheelPastNote } from './NoteBox';
import type { SlateNotes } from './notes';
import { RichField } from './RichField';
import type { NoteFmt } from './richNote';
import './dayNote.css';

export const DAY_NOTE_HINT = 'Note for the whole day…';

/** The whole text as the line's hover, only where the line cuts it. Set as the pointer comes in, so nothing is measured until then. */
function tipIfCut(e: SyntheticEvent<HTMLElement>) {
  const line = e.currentTarget;
  const text = line.querySelector<HTMLElement>('.fk-gnote-rich');
  if (text && !text.matches(':focus') && text.scrollHeight > text.clientHeight + 1) line.title = line.dataset.text!.trim();
  else line.removeAttribute('title');
}

export function DayNote({ store, day }: { store: SlateNotes; day: string }) {
  const note = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(day, fn), [store, day]),
    () => store.get(day),
  );
  const field = useRef<HTMLDivElement>(null);
  const onChange = useCallback((pre: string, fmt: NoteFmt | undefined) => store.set(day, { pre, fmt }), [store, day]);
  // non-passive (React's onWheel can't preventDefault); another day has a field of its own
  useEffect(() => {
    const t = field.current;
    t?.addEventListener('wheel', wheelPastNote, { passive: false });
    return () => t?.removeEventListener('wheel', wheelPastNote);
  }, [day]);
  return (
    <div className="fk-daynote" data-testid="day-note" data-day={day} data-empty={note.pre ? undefined : ''} data-no-marquee="true">
      {/* the hidden copy of the text gives the line its height while it is typed in; the field lies over it */}
      <span className="fk-daynote-grow" data-text={`${note.pre} `} data-hint={DAY_NOTE_HINT} onMouseOver={tipIfCut} onFocus={(e) => e.currentTarget.removeAttribute('title')}>
        <RichField key={day} note={note} slot="pre" fieldRef={field} testId="day-note-text" label={DAY_NOTE_HINT} onChange={onChange}
          onKeyDown={(e) => { if (e.key === 'Escape') e.currentTarget.blur(); }}
          onBlur={() => { store.flush(); if (field.current) field.current.scrollTop = 0; }} />
      </span>
    </div>
  );
}
