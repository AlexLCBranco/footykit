// FK-155 (calendarkit CK-106): the note mark: a small yellow "N" on a match that has a note, wherever the match is drawn
// (the Slate's cards while the note boxes are hidden, calendars, lists, table squares, the Grid). Three dots beside the N say
// which of the three notes have words; a small square has room for the N alone. It never makes its card, cell or row
// bigger. Resting on it shows the notes (FK-165, hoverRule.ts); a click keeps the window open and the words can be changed there: the same
// store as the Slate, so an edit shows everywhere. Views draw it through `ctx.noteMark`, so the Slate kit carries none of
// this. Never in a picture (data-capture-exclude).

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from 'react';
import { localPick } from '../data/localPick';
import { dayLabel, isPlayed, type Model } from '../data/model';
import type { Match } from '../data/snapshot';
import { filledSlots, localNotesStore, SLOT_LABEL, SLOT_WORDS, SLOTS, type GameNote, type Slot } from '../slate/notes';
import { focusEnd } from '../slate/NoteBox';
import { RichField, RichText } from '../slate/RichField';
import type { NoteFmt } from '../slate/richNote';
import { useFooty } from './ctx';
import { byKeyboard, createHoverGate, hoverAnchor, putHover, type HoverAnchor } from './hoverRule';
import { popPlace } from './popupGate';
import './notes.css';

/** Options → "Show an N on matches with a note": on unless turned off. */
export const NOTE_MARKS_KEY = 'fk:notemarks:v1';
const marksPick = localPick<'on' | 'off'>(NOTE_MARKS_KEY, ['on', 'off'], 'on');

export function NoteMarksSwitch() {
  const on = marksPick.use() === 'on';
  return (
    <label className="fk-check" title="A small yellow N on every match you wrote a note on">
      <input type="checkbox" checked={on} onChange={(e) => marksPick.set(e.target.checked ? 'on' : 'off')} data-testid="note-marks-switch" /> Show <span className="fk-note-mark fk-note-sample">N</span> on matches with a note
    </label>
  );
}

/** A match's note; re-draws on that match's changes only. */
function useGameNote(id: string): GameNote {
  const store = localNotesStore();
  return useSyncExternalStore(useCallback((fn: () => void) => store.subscribe(id, fn), [store, id]), () => store.get(id));
}

// ---------- the page's one note window ----------
interface Pop { m: Match; /** the mark it opened from, or where the words clicked on are */ at: HoverAnchor | DOMRect; pinned: boolean; /** FK-163: the note the caret goes to */ slot?: Slot }
let pop: Pop | undefined;
const listeners = new Set<() => void>();
const setPop = (p: Pop | undefined) => { pop = p; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

let popBox: () => Element | null = () => null;
const gate = createHoverGate(() => popBox(), () => { localNotesStore().flush(); setPop(undefined); });

/** Closes the note window; what was typed is saved. */
export const closeNotes = gate.close;

/** Opens it for `m` and keeps it open (a click). */
export function openNotes(m: Match, at: HoverAnchor | DOMRect, slot?: Slot) {
  gate.now(() => setPop({ m, at, pinned: true, slot }));
  gate.pin();
}

export function NoteMark({ m, small = false }: { m: Match; /** a small square: the N alone, in its corner */ small?: boolean }) {
  const filled = filledSlots(useGameNote(m.id));
  const on = marksPick.use() === 'on';
  if (!on || !filled.length) return null;
  const hover = (e: { currentTarget: Element; type: string }) => {
    const el = e.currentTarget;
    const show = () => setPop({ m, at: hoverAnchor(el), pinned: false });
    if (gate.pinned) return;
    if (e.type === 'focus') { if (byKeyboard(el)) gate.now(show); }
    else if (pop?.m.id === m.id) gate.keep();
    else gate.rest(el, show);
  };
  // the mark sits in links and rows that have a click of their own
  const pin = (e: MouseEvent | KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (pop?.pinned && pop.m.id === m.id) closeNotes();
    else openNotes(m, hoverAnchor(e.currentTarget));
  };
  return (
    <span className={`fk-note-mark${small ? ' fk-note-small' : ''}`} data-testid="note-mark" data-note={m.id} data-filled={filled.join(' ')} data-capture-exclude="true" data-no-marquee="true"
      role="button" tabIndex={0} aria-label={`Your note: ${filled.map((s) => SLOT_LABEL[s]).join(', ')}`} title=""
      onMouseEnter={hover} onMouseLeave={gate.leave} onFocus={hover} onBlur={gate.leave} onClick={pin} onDoubleClick={(e) => e.stopPropagation()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pin(e)}>
      N{!small && <span className="fk-note-dots" aria-hidden="true">{SLOTS.map((s) => <i key={s} data-on={filled.includes(s) || undefined} />)}</span>}
    </span>
  );
}

const matchLine = (m: Match, model: Model) => {
  const scored = m.hs !== undefined && m.as !== undefined && (isPlayed(m) || m.st === 'in');
  return `${model.team(m.h).short.trim()} ${scored ? `${m.hs} × ${m.as}` : '×'} ${model.team(m.a).short.trim()}`;
};

function PopBody({ m, pinned, slot }: { m: Match; pinned: boolean; slot?: Slot }) {
  const { model } = useFooty();
  const store = localNotesStore();
  const note = useGameNote(m.id);
  // pinned: a note opened to write in stays while the window is open, even with no words left
  const [open, setOpen] = useState<Slot[]>(() => (slot ? [slot] : pinned && !filledSlots(note).length ? ['pre'] : []));
  const [focus, setFocus] = useState<Slot | undefined>(open[0]);
  const fields = useRef(new Map<Slot, HTMLDivElement>());
  useEffect(() => { if (focus) { focusEnd(fields.current.get(focus)); setFocus(undefined); } }, [focus]);
  const keep = (s: Slot) => setOpen((o) => (o.includes(s) ? o : [...o, s]));
  const filled = filledSlots(note);
  const shown = SLOTS.filter((s) => filled.includes(s) || (pinned && open.includes(s)));
  const change = (s: Slot) => (text: string, fmt: NoteFmt | undefined) => store.set(m.id, { [s]: text, fmt } as Partial<GameNote>);
  return (
    <div className="fk-note-pop-body">
      {shown.map((s) => (
        <div key={s} data-testid="note-pop-slot" data-slot={s}>
          <span className="fk-note-label">{SLOT_LABEL[s]} <span className="fk-muted">{SLOT_WORDS[s]}</span></span>
          {pinned
            ? <div className="fk-note-field" onFocus={() => keep(s)}><RichField note={note} slot={s} label={`${SLOT_LABEL[s]} note, ${matchLine(m, model)}`} fieldRef={(d) => { if (d) fields.current.set(s, d); else fields.current.delete(s); }} onChange={change(s)} onBlur={() => store.flush()} /></div>
            : <div className="fk-note-words"><RichText note={note} slot={s} /></div>}
        </div>
      ))}
      {pinned && shown.length < SLOTS.length && (
        <span className="fk-note-pop-add">
          {SLOTS.filter((s) => !shown.includes(s)).map((s) => <button key={s} type="button" className="fk-btn" data-testid={`note-pop-add-${s}`} title={`Write a note for ${SLOT_WORDS[s]}`} onClick={() => { keep(s); setFocus(s); }}>+ {SLOT_LABEL[s]}</button>)}
        </span>
      )}
    </div>
  );
}

/** The page's one note window: the app mounts it once. `page`: what is on screen; another page closes it. */
export function NotePopHost({ page, onAll }: { page: string; onAll: () => void }) {
  const { model } = useFooty();
  const p = useSyncExternalStore(subscribe, () => pop, () => undefined);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { popBox = () => box.current; return () => { popBox = () => null; }; }, []);
  useEffect(() => closeNotes, [page]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !p) return;
    if ('chip' in p.at) return putHover(el, p.at);
    const { left, top } = popPlace(p.at, p.at.left + p.at.width / 2 - el.offsetWidth / 2, el.offsetWidth, el.offsetHeight);
    Object.assign(el.style, { left: `${left}px`, top: `${top}px` });
  }, [p]);
  const id = p?.m.id, pinned = !!p?.pinned;
  useEffect(() => {
    if (!id) return;
    const inside = (e: Event) => e.target instanceof Element && (e.target.closest('.fk-note-pop, .fk-style-bar') || e.target.closest('[data-note]')?.getAttribute('data-note') === id);
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') closeNotes(); };
    const away = (e: Event) => { if (!inside(e)) closeNotes(); };
    const event = pinned ? 'pointerdown' : 'scroll';
    window.addEventListener('keydown', esc);
    window.addEventListener(event, away, true);
    return () => { window.removeEventListener('keydown', esc); window.removeEventListener(event, away, true); };
  }, [id, pinned]);
  if (!p) return null;
  return (
    <div ref={box} className="fk-pop fk-note-pop" role="dialog" aria-label="Your note" data-testid="note-pop" data-pinned={pinned || undefined} data-capture-exclude="true" data-no-marquee="true"
      onMouseEnter={gate.keep} onMouseLeave={gate.leave} onClick={(e) => e.stopPropagation()}>
      <span className="fk-note-pop-head"><b data-testid="note-pop-match">{matchLine(p.m, model)}</b> <span className="fk-muted">{dayLabel(model.dayOf(p.m))}</span></span>
      <PopBody key={`${id} ${pinned} ${p.slot ?? ''}`} m={p.m} pinned={pinned} slot={p.slot} />
      <span className="fk-note-pop-foot">
        {!pinned && <span className="fk-muted">Click the N to change it</span>}
        <button type="button" className="fk-note-link" data-testid="note-pop-all" onClick={() => { closeNotes(); onAll(); }}>All my notes</button>
      </span>
    </div>
  );
}
