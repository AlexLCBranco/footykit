// Main view: every followed club's matches for one local day, by kickoff. A day without matches says so (days are
// never skipped). Rows: time | competition | AWAY 2 @ 1 HOME with form | tie line, series chip, ↗. Beside it (when the
// window leaves room) the travel map: hovering a row focuses its match, a click pins it (again, Esc or the empty map
// unpins; a new day starts unpinned: DayList is keyed by day).

import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { fifaWindowOn } from '../data/windows';
import { withLive } from '../data/live';
import { groundChip, groundNote, groundText, groundTip, snapshotGrounds } from '../data/homeGround';
import { dayLabel, isPlayed } from '../data/model';
import type { Match } from '../data/snapshot';
import { CompMark, MatchLink, MatchTime, Scoreline, SeriesChip } from './Bits';
import { useFooty } from './ctx';
import { SettleChip } from './Stakes';
import { useRoundColumn } from './roundColumn';
import { FOCUS_NAME, inFocus } from '../data/focus';
import { FocusMore } from './FocusSwitch';

export function dayMatches(model: ReturnType<typeof useFooty>['model'], day: string, live: ReturnType<typeof useFooty>['live']): Match[] {
  return withLive(model.byDay.get(day) ?? [], live);
}

// the map and its basemaps are a separate chunk, loaded the first time a day list has room for it
const TravelMap = lazy(() => import('../map/TravelMap'));
/** The list column's width; the map takes the rest when that is at least MAP_MIN px. */
export const LIST_W = 1220; // FK-102: both sides of a row carry tags, streak and last 5 (measured: 1217 px at the widest)
const MAP_MIN = 420;

/** FK-144: where the match is, only when that is not the home team's usual stadium (the Slate card's words, FK-73). */
function RowGround({ m }: { m: Match }) {
  const { model } = useFooty();
  const note = groundNote(m, snapshotGrounds(model.snap.matches));
  if (!note) return null;
  return (
    <span className="fk-row-ground">
      <span className={`fk-ground-chip fk-ground-${note.kind}`} data-testid="ground-chip" data-kind={note.kind} title={groundTip(note, m, model.team(m.h).name)}>{note.kind === 'moved' && '⚠ '}{groundChip(note)}</span>
      <span className="fk-muted">{groundText(m)}</span>
    </span>
  );
}

export function MatchRow({ m, day, ground, note, flagFifa, pinned, onHover, onPin }: { m: Match; day: string; /** FK-144: say where it is when it's not the usual stadium */ ground?: boolean; /** FK-144: a line of the list's own under the row */ note?: ReactNode; flagFifa?: boolean; pinned?: boolean; onHover?: (id?: string) => void; onPin?: (id: string) => void }) {
  const { model, noteMark } = useFooty();
  const fifa = flagFifa && model.comp(m.c).slug === 'bra.1' ? fifaWindowOn(day) : undefined;
  return (
    <div className={`fk-row${isPlayed(m) ? ' fk-row-played' : ''}${pinned ? ' fk-row-pinned' : ''}`} data-testid="match-row" data-game-id={m.id} data-comp={model.comp(m.c).code} data-pinned={pinned || undefined}
      onMouseEnter={onHover && (() => onHover(m.id))} onMouseLeave={onHover && (() => onHover(undefined))} onClick={onPin && (() => onPin(m.id))}>
      <MatchTime m={m} />
      <CompMark m={m} showName />
      <Scoreline m={m} day={day} />
      <span className="fk-row-end">
        {noteMark?.(m)}
        {fifa && !fifa.leagues && <span className="fk-chip fk-fifa-chip" title={`${fifa.label}: clubs may be missing internationals`}>FIFA</span>}
        <SettleChip m={m} />
        <SeriesChip m={m} />
        <MatchLink m={m} />
      </span>
      {ground && <RowGround m={m} />}
      {note}
    </div>
  );
}

export function DayList({ day, width }: { day: string; width: number }) {
  const { model, live, focus } = useFooty();
  const every = dayMatches(model, day, live);
  const list = focus ? every.filter((m) => inFocus(m.c, focus)) : every; // FK-146
  const fifa = fifaWindowOn(day);
  const [hover, setHover] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  const pin = (id?: string) => setPinned((p) => (id === undefined || p === id ? undefined : id));
  useEffect(() => {
    if (!pinned) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setPinned(undefined); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [pinned]);
  // 32 px kept free: the list must never shrink when the page narrows a little (a scrollbar, the selection bar), or a
  // copy of a few rows would be narrower than the whole day's (the 820 px cap gave that room while the list was 980 px)
  const listRef = useRef<HTMLElement>(null);
  // FK-134: the list grows by its rounds' column (the map takes what is left)
  const rounds = useRoundColumn(listRef, LIST_W, 32, list.map((m) => m.id).join());
  const mapW = width - LIST_W - rounds.col - 24 - 32;
  return (
    <div className="fk-day-grid">
    <section ref={listRef} className="fk-daylist" style={rounds.style} {...rounds.attrs} data-testid="day-list" aria-label={`Matches on ${dayLabel(day)}`}>
      <header className="fk-day-head">
        <h2>{dayLabel(day)}</h2>
        <span className="fk-muted">{list.length ? `${list.length} match${list.length > 1 ? 'es' : ''}` : ''}</span>
        {fifa && <span className="fk-chip fk-fifa-chip" title={`Source: ${fifa.source}`}>{fifa.label}</span>}
      </header>
      {list.length === 0 ? (
        <p className="fk-empty" data-testid="no-matches">{focus ? `No matches in ${FOCUS_NAME[focus]} on this day.` : 'No matches today for the followed clubs.'}</p>
      ) : (
        <div className="fk-rows">{list.map((m) => <MatchRow key={m.id} m={m} day={day} flagFifa pinned={pinned === m.id} onHover={setHover} onPin={pin} />)}</div>
      )}
      <FocusMore n={every.length - list.length} noun="match" />
    </section>
    {mapW >= MAP_MIN && (
      <Suspense fallback={<aside className="fk-map" data-capture-exclude="true" />}>
        <TravelMap list={list} focus={hover ?? pinned} pinned={pinned} onFocus={setHover} onPin={pin} width={Math.min(mapW, 820)} />
      </Suspense>
    )}
    </div>
  );
}
