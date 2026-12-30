// FK-155 (calendarkit CK-107, CK-142): Slate › Notes: every match with a note, newest first, by month; the filters in a
// column at the left that stays while the notes scroll. The day at a match's left opens that day's Slate with the match
// outlined; the words are changed in place, with the Slate's own field and saving. The notes never leave the browser: the
// page has no picture to copy, and a link to it carries none. A day's own note (FK-156) is a card before its day's matches.

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react';
import { compLabel } from '../data/compLabel';
import { inFocus } from '../data/focus';
import { dayLabel, isPlayed, monthLabel } from '../data/model';
import { countText, entryId, filterNotes, groupByMonth, markHits, noteComps, noteEntries, noteMonths, noteTeams, shownSlots, type DayEntry, type MatchEntry, type NotesFilter } from '../data/notesList';
import type { Match } from '../data/snapshot';
import { localNotesStore, SLOT_LABEL, SLOT_WORDS, SLOTS, type GameNote, type Slot } from '../slate/notes';
import { RichField } from '../slate/RichField';
import { segsFor, segText, styleCss, type NoteFmt, type SegStyle } from '../slate/richNote';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';
import { FocusMore } from './FocusSwitch';
import { Switch } from './PageRows';
import './notes.css';

const SPACES: [Slot | 'all', string, string][] = [['all', 'All', 'All three notes of a match'], ...SLOTS.map((s): [Slot, string, string] => [s, SLOT_LABEL[s], `Only the notes for ${SLOT_WORDS[s]}`])];

/** A plain click is ours; ctrl / middle clicks open the address in a new tab. */
const plain = (go: () => void) => (e: MouseEvent) => {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go();
};

function Pick({ label, all, value, options, onPick, testId }: { label: string; all: string; value?: string; options: [string, string][]; onPick: (v: string | undefined) => void; testId: string }) {
  return (
    <label className="fk-notes-pick">
      <span className="fk-pop-head">{label}</span>
      <select value={value ?? ''} data-testid={testId} onChange={(e) => onPick(e.target.value || undefined)}>
        <option value="">{all}</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

export interface NotesPageProps {
  filter: NotesFilter;
  onFilter: (f: NotesFilter) => void;
  /** opens the match's day on the Slate, the match outlined */
  onMatch: (m: Match) => void;
  /** the address of that day */
  matchHref: (m: Match) => string;
  /** opens a day's Slate, from its own note */
  onDay: (day: string) => void;
  dayHref: (day: string) => string;
  onSlate: () => void;
}

export default function NotesPage({ filter, onFilter, onMatch, matchHref, onDay, dayHref, onSlate }: NotesPageProps) {
  const { model, focus } = useFooty();
  const store = localNotesStore();
  const notes = useSyncExternalStore(useCallback((fn: () => void) => store.subscribe('*', fn), [store]), () => store.all());
  const [editing, setEditing] = useState<{ id: string; slot: Slot }>();
  const { entries: every, gone } = useMemo(() => noteEntries(notes, model), [notes, model]);
  const all = focus ? every.filter((e) => !e.match || inFocus(e.match.c, focus)) : every; // FK-146 (a day's own note is on neither side)
  const shown = filterNotes(all, filter, editing?.id);
  const set = (patch: Partial<NotesFilter>) => onFilter({ ...filter, ...patch });
  const filtered = !!(filter.comp || filter.team || filter.month || filter.slot || filter.query?.trim());
  // a filter whose last note went stays in its list, so the box never says something else than what is filtered
  const listed = (ids: string[], on: string | undefined, name: (id: string) => string): [string, string][] => (on && !ids.includes(on) ? [...ids, on] : ids).map((id) => [id, name(id)]);
  const byName = (l: [string, string][]) => l.sort((a, b) => a[1].localeCompare(b[1]));
  const days = all.filter((e) => !e.match).length;
  const total = countText(all.length - days, days);
  const goneLine = gone > 0 && <p className="fk-muted" data-testid="notes-gone">{gone === 1 ? '1 more note is on an old match' : `${gone} more notes are on old matches`} that this site does not show any more. {gone === 1 ? 'It is' : 'They are'} safe: Options → “Export notes” saves {gone === 1 ? 'it' : 'them'} too.</p>;

  if (!every.length && !editing) return (
    <section className="fk-notes-page" data-testid="notes-page">
      <p data-testid="notes-empty">You have no notes yet. A note is your own words about a match or a whole day.<br />To write one: open the Slate, click “Show notes”, then type in the box under a match, or in the line above the matches for the whole day.</p>
      <button type="button" className="fk-btn" data-testid="notes-to-slate" onClick={onSlate}>Open the Slate</button>
      {goneLine}
    </section>
  );
  return (
    <section className="fk-notes-page fk-notes-split" data-testid="notes-page" aria-label="All my notes">
      <div className="fk-notes-filters" data-testid="notes-filters">
        <span className="fk-muted" data-testid="notes-count">{filtered ? `${shown.length} of ${total} with notes` : `${total} with notes`}</span>
        <Pick label="League or cup" all="Every league and cup" testId="notes-comp" value={filter.comp} onPick={(comp) => set({ comp })} options={byName(listed(noteComps(all), filter.comp, (c) => model.comp(c).name))} />
        <Pick label="Club" all="Every club" testId="notes-team" value={filter.team} onPick={(team) => set({ team })} options={byName(listed(noteTeams(all), filter.team, (t) => model.team(t).name))} />
        <Pick label="Month" all="Every month" testId="notes-month" value={filter.month} onPick={(month) => set({ month })} options={listed(noteMonths(all), filter.month, (m) => monthLabel(m))} />
        <span className="fk-notes-pick"><span className="fk-pop-head">Which note</span><Switch label="Which note" testId="notes-slot" value={filter.slot ?? 'all'} options={SPACES} onChange={(v) => set({ slot: v === 'all' ? undefined : v })} /></span>
        <label className="fk-notes-pick"><span className="fk-pop-head">Find a word</span><input type="search" data-testid="notes-search" placeholder="Type a word…" value={filter.query ?? ''} onChange={(e) => set({ query: e.target.value })} /></label>
        {filtered && <button type="button" className="fk-btn" data-testid="notes-clear" onClick={() => onFilter({})}>Show all my notes</button>}
      </div>
      <div className="fk-notes-list" data-testid="notes-list">
        {!shown.length && filtered && <p className="fk-muted" data-testid="notes-none">No note fits what you picked at the left.</p>}
        {groupByMonth(shown).map((g) => (
          <section key={g.month} data-testid="notes-group" data-month={g.month}>
            <h2 className="fk-notes-month">{monthLabel(g.month)}</h2>
            {g.entries.map((e) => {
              const id = entryId(e);
              const edit = { filter, editing: editing?.id === id ? editing.slot : undefined, onEdit: (slot: Slot | undefined) => setEditing(slot && { id, slot }) };
              return e.match
                ? <NoteCard key={id} entry={e} {...edit} href={matchHref(e.match)} onOpen={() => onMatch(e.match)} />
                : <DayNoteCard key={id} entry={e} {...edit} href={dayHref(e.day)} onOpen={() => onDay(e.day)} />;
            })}
          </section>
        ))}
        <FocusMore n={every.length - all.length} noun="match" />
        {goneLine}
      </div>
    </section>
  );
}

interface CardProps<E> { entry: E; filter: NotesFilter; editing?: Slot; onEdit: (s: Slot | undefined) => void; href: string; onOpen: () => void }

/** FK-156: a day's own note: the date at the left, "The whole day", the words. */
function DayNoteCard({ entry: { day, note }, filter, editing, onEdit, href, onOpen }: CardProps<DayEntry>) {
  const open = { href, title: 'Open this day on the Slate', onClick: plain(onOpen) };
  return (
    <article className="fk-notes-card" data-testid="notes-day-card" data-day={day}>
      <a className="fk-notes-day" data-testid="notes-day-link" {...open}>{dayLabel(day)}</a>
      <div className="fk-notes-line" data-testid="notes-line"><a className="fk-notes-x" {...open}>The whole day</a></div>
      <div className="fk-notes-slot fk-notes-slot-day" data-testid="notes-day-slot">
        {editing ? <NoteEdit id={day} note={note} slot="pre" label={`Note for the whole day, ${dayLabel(day)}`} onDone={() => onEdit(undefined)} /> : <NoteWords note={note} slot="pre" query={filter.query} onEdit={() => onEdit('pre')} />}
      </div>
    </article>
  );
}

function NoteCard({ entry: { match: m, day, note }, filter, editing, onEdit, href, onOpen }: CardProps<MatchEntry>) {
  const { model } = useFooty();
  const scored = m.hs !== undefined && m.as !== undefined && (isPlayed(m) || m.st === 'in');
  // the note being changed stays while it has no words; it goes once the field is left
  const slots = SLOTS.filter((s) => s === editing || shownSlots(note, filter.slot).includes(s));
  const open = { href, title: 'Open this day on the Slate', onClick: plain(onOpen) };
  return (
    <article className="fk-notes-card" data-testid="notes-card" data-match={m.id}>
      <a className="fk-notes-day" data-testid="notes-day-link" {...open}>{dayLabel(day)}</a>
      <div className="fk-notes-line" data-testid="notes-line">
        <TeamLink id={m.h} day={day} label="short" logoSize={24} match={m.id} />
        <a className="fk-notes-x" data-testid="notes-score" {...open}>{scored ? `${m.hs} × ${m.as}` : '×'}</a>
        <TeamLink id={m.a} day={day} label="short" logo="after" logoSize={24} match={m.id} />
        <span className="fk-muted fk-notes-comp">{compLabel(model.snap, m, model.comp(m.c).name)}</span>
      </div>
      {slots.map((s) => (
        <div key={s} className="fk-notes-slot" data-testid="notes-slot" data-slot={s}>
          <span className="fk-note-label" title={`The note for ${SLOT_WORDS[s]}`}>{SLOT_LABEL[s]}</span>
          {editing === s
            ? <NoteEdit id={m.id} note={note} slot={s} label={`${SLOT_LABEL[s]} note, ${model.team(m.h).name} × ${model.team(m.a).name}`} onDone={() => onEdit(undefined)} />
            : <NoteWords note={note} slot={s} query={filter.query} onEdit={() => onEdit(s)} />}
        </div>
      ))}
    </article>
  );
}

/** A note as written, the words searched for lit; a click changes it. */
function NoteWords({ note, slot, query, onEdit }: { note: GameNote; slot: Slot; query?: string; onEdit: () => void }) {
  const pieces = segsFor(note[slot], note.fmt?.[slot]).map((s) => ({ text: segText(s), data: typeof s === 'string' ? undefined : s[1] }));
  return (
    <div className="fk-note-words fk-notes-words" data-testid="notes-words" role="button" tabIndex={0} title="Click to change it" onClick={onEdit}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEdit(); } }}>
      {markHits<SegStyle | undefined>(pieces, query).map((p, i) => {
        const style = p.data && (styleCss(p.data) as CSSProperties);
        return p.hit ? <mark key={i} data-testid="notes-hit" style={style}>{p.text}</mark> : <span key={i} style={style}>{p.text}</span>;
      })}
    </div>
  );
}

/** The Slate's field in place, the caret at the end; leaving it saves and shows the words again. */
function NoteEdit({ id, note, slot, label, onDone }: { id: string; note: GameNote; slot: Slot; label: string; onDone: () => void }) {
  const store = localNotesStore();
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const d = field.current!;
    d.focus();
    const sel = window.getSelection();
    sel?.selectAllChildren(d);
    sel?.collapseToEnd();
  }, []);
  const change = useCallback((text: string, fmt: NoteFmt | undefined) => store.set(id, { [slot]: text, fmt } as Partial<GameNote>), [store, id, slot]);
  return (
    <div className="fk-note-field">
      <RichField note={note} slot={slot} label={label} fieldRef={field} onChange={change} onKeyDown={(e) => { if (e.key === 'Escape') e.currentTarget.blur(); }} onBlur={() => { store.flush(); onDone(); }} />
    </div>
  );
}
