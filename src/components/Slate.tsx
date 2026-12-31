// Slate: the day's matches as cards in calendarkit's shape (FK-35, src/slate/layout.ts has the sizes): a tight grid
// like a table (the cards touch and share one divider line), the header line "SLATE · 19-11 · Football" across its top.
// Each card (the home team on the first line, FK-38): a strip on the left (kickoff time, then a wrapping row of the competition, ↗, series chip, derby / neutral
// marks; no copy button, FK-51; no draw price, FK-44) beside the two team rows: "@" cell, logo, name with its league place and
// the score right after it, the tags (highlights; every tag in the hover popup), the strip of 5 windows around the match (FK-47), the
// team's price. With notes shown, the note box sits under the rows across the card (5 lines, then its own scrollbar).
// FK-73: one more line under the rows: the stadium and city, and a chip when the home team is away from its usual ground.
// FK-162: at that line's end, how many players of each club are injured (the app only).
// Weather (FK-39): the sky at kick-off in the second line's empty cell, the full forecast in the game pop-up.
// FK-157: footykit's own Slate pages draw the same card as a separate, bigger one with the time on a rail (`cards`,
// slateCards.css; the switch is SLATE_PAGE_CARDS in src/slate/layout.ts); only a class and the grid's columns differ.
// FK-163: with the note boxes hidden: the eyes at the right edge, the note in one line after the stadium's name
// (src/slate/CardSide.tsx), and a host's bets right of the squares.
// Odds: ESPN's DraftKings lines (decimal), free, Slate only.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { markCounts, MARK_FILTERS, passes, type MarkFilter } from '../slate/marks';
import { dayLabel, isPlayed } from '../data/model';
import { withLive } from '../data/live';
import { compMatchDays, pickedDays, slateMatchesOn, stepDay } from '../data/slateDays';
import { usePicked, usePicks, type PicksStore } from '../slate/picks';
import { groundChip, groundNote, groundText, groundTip, snapshotGrounds } from '../data/homeGround';
import { neutralVenue } from '../data/neutral';
import type { Match } from '../data/snapshot';
import { HaSwitch } from './HaMark';
import { CardEyes, NoteLine, NoteWriter } from '../slate/CardSide';
import { NoteBox } from '../slate/NoteBox';
import { SLOT_LABEL, SLOT_WORDS, SLOTS, type NotesStore, type SlateNotes } from '../slate/notes';
import { slateCardsColumns, slateCardsVars, slateFreeCells, slateHeaderLabel, slateVars } from '../slate/layout';
import { DayCard } from './DayCard';
import { PLACE_MODES, setPlaceMode, usePlaceMode } from '../data/position';
import { CompMark, FormGames, LastFiveGames, MatchPos, MatchLink, MatchTime, SeriesChip, TeamLink, tieNote } from './Bits';
import { DerbyTag, TeamTags } from './Tags';
import { SettleChip, StakeTags } from './Stakes';
import { useFooty } from './ctx';
import { hasCompPage } from '../data/compPage';
import { ALL_MATCHES, MY_SLATE } from '../slate/names';
import { FOCUS_NAME, inFocus } from '../data/focus';
import { FocusMore } from './FocusSwitch';
import { GameMenu } from './GameLinks';
import { StreakChip } from './Streak';
import { useMatchWeather } from '../slate/weather';
import { matchVenue, WEATHER_ATTRIBUTION, WEATHER_ATTRIBUTION_URL, weatherIcon, weatherLine, type Weather } from '../data/weather';

/** FK-39: the sky's sign in the second line's empty cell; the whole forecast in its tooltip (and in the game pop-up). */
function WeatherMark({ w }: { w: Weather }) {
  const { icon, sky } = weatherIcon(w);
  return <span className="fk-wx-mark" data-testid="weather-mark" data-sky={sky} title={`At kick-off: ${sky}, ${weatherLine(w)}
${WEATHER_ATTRIBUTION}`}>{icon}</span>;
}

/** FK-39: the game pop-up's weather lines, with Open-Meteo's attribution (CC BY 4.0). */
function WeatherLines({ m, w }: { m: Match; w: Weather }) {
  const { icon, sky } = weatherIcon(w);
  const where = [m.v, m.city].filter(Boolean).join(', ') || (matchVenue(m) ? 'the venue' : '');
  return (
    <div className="fk-wx-lines" data-testid="weather-lines">
      <span>{icon} At kick-off{where ? ` in ${where}` : ''}: {sky}</span>
      <span className="fk-wx-line">{weatherLine(w)}</span>
      <a className="fk-wx-credit" href={WEATHER_ATTRIBUTION_URL} target="_blank" rel="noopener noreferrer">{WEATHER_ATTRIBUTION}</a>
    </div>
  );
}

function SideRow({ m, side, day, odds, wx, bet }: { /** FK-163: this line's bet, on a card that has any */ bet?: ReactNode; m: Match; side: 'a' | 'h'; day: string; odds?: number; wx?: Weather }) {
  const { model, gameMenu: menu } = useFooty();
  const id = side === 'h' ? m.h : m.a;
  const score = side === 'h' ? m.hs : m.as;
  const other = side === 'h' ? m.as : m.hs;
  const shown = (isPlayed(m) || m.st === 'in') && score !== undefined;
  const win = isPlayed(m) && score !== undefined && other !== undefined && score > other;
  const loss = isPlayed(m) && score !== undefined && other !== undefined && score < other;
  return (
    <div className={`fk-card-row${win ? ' fk-win' : ''}${loss ? ' fk-loss' : ''}`} data-side={side === 'h' ? 'home' : 'away'}>
      {/* FK-38: the home team is the first line, so no "@": the order says it (a neutral venue has its N mark).
          FK-40: the first line's empty cell holds the game button (no extra width); FK-39: the second line's, the weather. */}
      <span className="fk-card-at">{side === 'h' ? menu && <GameMenu m={m} extra={wx && <WeatherLines m={m} w={wx} />} /> : wx && <WeatherMark w={wx} />}</span>
      <TeamLink id={id} day={day} label="none" logoSize={28} className="fk-card-logo" match={m.id} />
      {/* FK-31: the score right after the name (and its league place, FK-28). FK-52: the name and place in a box of one
          width (a long name ends in "…", the full name on hover), so every card's score sits in the same column */}
      <span className="fk-card-teamcell">
        <span className="fk-card-namebox">
          <TeamLink id={id} day={day} label="short" logo="none" className="fk-card-team" match={m.id} />
          <MatchPos m={m} id={id} />
        </span>
        {shown && <span className="fk-card-score" data-testid="card-score">{score}</span>}
      </span>
      {/* FK-50: the result streak, where calendarkit's Slate has it (after the name and score) */}
      <StreakChip teamId={id} m={m} className="fk-card-streak" />
      {/* FK-79: a certain tag (champion, relegated, a place secured or lost) comes first, then the context tags */}
      <span className="fk-card-tags"><StakeTags m={m} team={id} compact /><TeamTags m={m} side={side} compact /></span>
      {model.followed.has(id) ? <FormGames m={m} teamId={id} /> : <LastFiveGames m={m} teamId={id} />}
      {bet}
      <span className="fk-card-odds" data-testid="card-odds" title={odds ? `${model.team(id).name} to win (decimal)` : undefined}>{odds?.toFixed(2) ?? ''}</span>
    </div>
  );
}

/** FK-73: the stadium and city under the team rows, and a chip when the home team isn't at its usual ground (how far
 * from it), or "Neutral ground". */
function VenueLine({ m, mark, store, label, writing, onWrite }: { m: Match; /** FK-155: the note boxes are hidden: the "N" of a match with a note, at the line's end */ mark: boolean; /** FK-163: the note boxes are hidden: the eyes and the one-line note, from this store */ store?: SlateNotes; label: string; /** its note is open on the card */ writing: boolean; onWrite: () => void }) {
  const { model, noteMark, injuryChips, onNote } = useFooty();
  const where = groundText(m);
  const note = groundNote(m, snapshotGrounds(model.snap.matches));
  return (
    <div className="fk-card-venue" data-testid="card-venue">
      <span className={`fk-card-venue-name${where ? '' : ' fk-muted'}`} data-testid="card-stadium" title={where ? `Where the match is played: ${where}` : 'The stadium has not been announced yet'}>{where ?? 'Stadium not known yet'}</span>
      {note && <span className={`fk-ground-chip fk-ground-${note.kind}`} data-testid="ground-chip" data-kind={note.kind} data-km={note.kind === 'moved' ? note.km : undefined} title={groundTip(note, m, model.team(m.h).name)}>{note.kind === 'moved' && '⚠ '}{groundChip(note)}</span>}
      {store && !writing && <NoteLine store={store} gameId={m.id} label={label} onWrite={(slot, at) => {
        if (onNote) return onNote(m, slot, at);
        if (store.get(m.id).shown !== slot) store.set(m.id, { shown: slot }, true);
        onWrite();
      }} />}
      {injuryChips?.(m)}
      {mark && noteMark?.(m)}
      {store && <CardEyes store={store} gameId={m.id} label={label} side={!writing} />}
    </div>
  );
}

/** FK-97: the card's star: one click picks the match for "My Slate", one more unpicks it. It alone listens to this
 * match's pick, so a click re-draws the star and nothing else. Never in a copy. */
function PickStar({ store, m, label }: { store: PicksStore; m: Match; label: string }) {
  const on = usePicked(store, m.id);
  return (
    <button type="button" className={`fk-pick-star${on ? ' fk-pick-on' : ''}`} aria-pressed={on} data-capture-exclude="true" data-testid="pick-star"
      aria-label={on ? `Take ${label} off My Slate` : `Put ${label} on My Slate`}
      title={on ? 'This match is on My Slate. Click to take it off.' : 'Click to put this match on My Slate.'}
      onClick={(e) => { e.stopPropagation(); store.toggle(m.id); }}>{on ? '★' : '☆'}</button>
  );
}

/** FK-163: a host's bets on the match, one beside each team; the third and later ones behind "+1", in its hover. */
function BetLine({ bets, i }: { bets: readonly string[]; i: 0 | 1 }) {
  const more = i === 1 ? bets.slice(2) : [];
  return (
    <span className="fk-card-bet" data-testid="card-bet">
      {bets[i] && <span className="fk-card-bet-text" title={bets[i]}>{bets[i]}</span>}
      {more.length > 0 && <span className="fk-card-bet-more" data-testid="card-bet-more" title={more.join('\n')}>+{more.length}</span>}
    </span>
  );
}

export function SlateCard({ m, day, notes, store, bets, wx }: { m: Match; day: string; /** the note box under the card */ notes?: SlateNotes; /** FK-163: without the box: where the eyes and the one-line note are kept */ store?: SlateNotes; /** FK-163: short lines right of the squares (a host's; footykit passes none) */ bets?: readonly string[]; /** FK-39: the weather at kick-off */ wx?: Weather }) {
  const { model, live, picks } = useFooty();
  const o = live.odds.get(m.id);
  const tie = tieNote(m);
  const neutral = neutralVenue(m);
  const label = `${model.team(m.h).name} vs ${model.team(m.a).name}`;
  const [writing, setWriting] = useState(false);
  const own = notes ? undefined : store;
  const betted = !notes && !!bets?.length;
  return (
    <article className={`fk-card${neutral ? ' fk-neutral' : ''}${m.st === 'in' ? ' fk-card-live' : ''}${betted ? ' fk-card-betted' : ''}`} data-match-id={m.id} data-game-id={m.id} data-comp={m.c} data-testid="slate-card" aria-label={label}>
      <div className="fk-card-main">
        <div className="fk-card-strip">
          {/* FK-51: no per-card copy button; the day's copy and the marquee copy cover it */}
          <span className="fk-card-time"><MatchTime m={m} />{picks && <PickStar store={picks} m={m} label={label} />}</span>
          <span className="fk-card-chips">
            <CompMark m={m} to="page" round />
            <MatchLink m={m} />
            <SeriesChip m={m} />
            <DerbyTag m={m} />
            <SettleChip m={m} />
            {neutral && <span className="fk-neutral-tag" title={`Neutral venue (${neutral.why})`}>N</span>}
            {tie && <span className="fk-chip fk-card-tie" title={tie}>{tie.split(' · ')[0]}</span>}
          </span>
        </div>
        <div className="fk-card-rows">
          {/* FK-38: the home team first, the away team second */}
          <SideRow m={m} side="h" day={day} odds={o?.h} wx={wx} bet={betted && <BetLine bets={bets} i={0} />} />
          <SideRow m={m} side="a" day={day} odds={o?.a} wx={wx} bet={betted && <BetLine bets={bets} i={1} />} />
        </div>
      </div>
      <VenueLine m={m} mark={!notes} store={own} label={label} writing={writing} onWrite={() => setWriting(true)} />
      {own && writing && <NoteWriter store={own} gameId={m.id} label={label} onDone={() => setWriting(false)} />}
      {notes && (
        <div className="fk-card-note">
          <NoteBox store={notes} gameId={m.id} label={label} />
        </div>
      )}
    </article>
  );
}

/** The card sizes as CSS variables (src/slate/layout.ts): on the Slate grid, and on one card drawn alone (FK-77). */
export const SLATE_VARS = slateVars() as CSSProperties;

/** FK-94: which place the small number beside a team is: in this match's competition, or in its home league. */
function PlaceSwitch() {
  const how = usePlaceMode();
  return (
    <span className="fk-look-switch" role="group" aria-label="Which place shows beside a team" data-capture-exclude="true" data-testid="place-mode">
      <span className="fk-look-label" title="The small number beside a team's name is its place in a table (1st, 2nd, 3rd). Pick which table.">Place:</span>
      {PLACE_MODES.map(([k, word, tip]) => (
        <button key={k} type="button" className={`fk-look-btn${k === how ? ' fk-look-on' : ''}`} aria-pressed={k === how} title={tip} data-testid={`place-mode-${k}`} onClick={() => setPlaceMode(k)}>{word}</button>
      ))}
    </span>
  );
}

/** FK-98: what footykit's own Slates pass to get the notes bar: the store (it has "Switch all") and the show / hide switch. */
export interface NotesBarCtl { store: NotesStore; onShow: (show: boolean) => void; /** FK-111: the day picker, at the row's left end */ lead?: ReactNode; /** FK-161: a line under the bar, over the cards (the day's spots) */ under?: ReactNode }

/**
 * FK-98: the notes bar above the cards, calendarkit's (NotesTools in its SlateView.tsx) without Export / Import:
 * "Switch all" puts the note of every card on show (this Slate, this day) on one slot, saved at once like a card's own
 * switch, no text lost; one button shows or hides every note box (hidden when the page opens, never remembered, never
 * deletes a note). Never in a copy or a capture (it sits outside the grid a copy takes, and is marked).
 */
function NotesBar({ ctl, ids, hidden, filter, onFilter }: { ctl: NotesBarCtl; ids: readonly string[]; hidden: boolean; /** FK-113: the marks' filter */ filter?: MarkFilter; onFilter: (f: MarkFilter | undefined) => void }) {
  const off = hidden ? 'Show the notes first: click "Show notes".' : !ids.length ? 'No matches on this day.' : undefined;
  const bar = useRef<HTMLDivElement>(null);
  return (
    <div className="fk-slate-tools" data-testid="notes-tools" data-capture-exclude="true" ref={bar}>
      {ctl.lead && <span className="fk-day-picker" data-testid="day-picker">{ctl.lead}</span>}
      <span className="fk-slate-tools-label">Notes</span>
      <span className="fk-slate-switch-all" role="group" aria-label="Switch all notes to">
        <span title="Each card has three notes: PRE (before the match), LIVE (during it), POST (after it). These buttons switch every card at once.">Switch all:</span>
        {SLOTS.map((slot) => (
          <button key={slot} type="button" className="fk-tool" disabled={!!off} data-testid={`notes-all-${slot}`}
            title={off ?? `Show the ${SLOT_LABEL[slot]} note (the one for ${SLOT_WORDS[slot]}) on every card of this day. No text is lost.`}
            onClick={() => ctl.store.showAll(ids, slot)}>{SLOT_LABEL[slot]}</button>
        ))}
      </span>
      <button type="button" className="fk-tool" aria-pressed={hidden} data-testid="notes-hide"
        title={hidden ? 'Show the note box under every card, and the one for the whole day.' : 'Hide every note box. Your notes are kept.'}
        onClick={() => ctl.onShow(hidden)}>{hidden ? 'Show notes' : 'Hide all notes'}</button>
      <MarkCounts store={ctl.store} ids={ids} filter={filter} onFilter={onFilter} bar={bar} />
    </div>
  );
}

/**
 * FK-113 (calendarkit CK-55): the day's marks counted ("eyes 3 · stay away 2 · one bet 1"), in the notes bar; a click on
 * one shows only those matches, a second shows all. Only in the bar's free room: when they would push anything onto a
 * new row they are left out (measured on every resize). Re-rendered only when the day's marks change (the snapshot is a
 * string), never on typing.
 */
function MarkCounts({ store, ids, filter, onFilter, bar }: { store: NotesStore; ids: readonly string[]; filter?: MarkFilter; onFilter: (f: MarkFilter | undefined) => void; bar: RefObject<HTMLDivElement | null> }) {
  const key = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe('*', fn), [store]),
    () => ids.map((id) => (store.get(id).marks ?? []).join(',')).join('|'),
  );
  const counts = markCounts(ids, (id) => store.get(id).marks);
  const any = !!filter || MARK_FILTERS.some((f) => counts[f.id] > 0);
  const el = useRef<HTMLSpanElement>(null);
  // in the bar's free room only: shown when the bar has no more rows with it than without it
  useLayoutEffect(() => {
    const b = bar.current;
    const c = el.current;
    if (!b || !c) return;
    const rows = () => new Set([...b.children].filter((x) => (x as HTMLElement).offsetParent && getComputedStyle(x).display !== 'none').map((x) => (x as HTMLElement).offsetTop)).size;
    const check = () => {
      c.style.display = 'none';
      const without = rows();
      c.style.display = '';
      const fits = rows() <= without;
      c.style.display = fits ? '' : 'none';
      c.dataset.fits = String(fits);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(b);
    return () => ro.disconnect();
  }, [bar, key, any, filter]);
  if (!any) return null;
  return (
    <span className="fk-mark-counts" data-testid="mark-counts" ref={el} role="group" aria-label="Marked matches">
      {MARK_FILTERS.map((f) => (
        <button key={f.id} type="button" className="fk-tool fk-mark-count" data-testid={`mark-count-${f.id}`} title={filter === f.id ? 'Show all matches again' : `${f.tip}: click to show only these`} aria-pressed={filter === f.id} disabled={!counts[f.id] && filter !== f.id} onClick={() => onFilter(filter === f.id ? undefined : f.id)}>
          {f.label} {counts[f.id]}
        </button>
      ))}
    </span>
  );
}

/** FK-95 / FK-97: a Slate that shows only some matches (one competition's, or the picked ones) on a day without one:
 * say so, and offer the nearest days that have one (`days`: every day it has a match, in order). */
function NoneOnDay({ lines, what, days, day, onDay }: { lines: string[]; /** "matches" / "picked matches" */ what: string; days: readonly string[]; day: string; onDay?: (d: string) => void }) {
  const before = stepDay(days, day, -1), after = stepDay(days, day, 1);
  return (
    <div className="fk-empty fk-slate-empty" data-testid="no-matches">
      {lines.map((l) => <p key={l}>{l}</p>)}
      {onDay && (before || after) && (
        <p className="fk-slate-empty-go">
          {before && <button type="button" className="fk-btn" data-testid="slate-go-prev" onClick={() => onDay(before)}>‹ The day before with {what}: {dayLabel(before)}</button>}
          {after && <button type="button" className="fk-btn" data-testid="slate-go-next" onClick={() => onDay(after)}>The next day with {what}: {dayLabel(after)} ›</button>}
        </p>
      )}
    </div>
  );
}

/** The Slate's top line, "SLATE · 09-12 · LaLiga". FK-110: on a competition's Slate its name opens the competition's own
 * page (its table, its cup page), as its entry in the Tables menu does; it looks like a link. */
function SlateHeaderLabel({ day, comp, mine }: { day: string; comp?: string; mine?: boolean }) {
  const { model, onCompPage, compHref } = useFooty();
  const name = comp ? model.comp(comp).name : undefined;
  const label = slateHeaderLabel(day, mine ? [MY_SLATE] : name ? [name] : undefined);
  const href = comp && !onCompPage ? compHref?.(comp) : undefined;
  if (!comp || !name || !hasCompPage(comp) || (!onCompPage && !href)) return <span data-testid="slate-header">{label}</span>;
  const tip = `Open the ${name} page${href ? ' in a new tab' : ''}`;
  const link = href
    ? <a className="fk-slate-comp" href={href} target="_blank" rel="noopener noreferrer" title={tip} data-testid="slate-comp-link" draggable={false}>{name}</a>
    : <button type="button" className="fk-slate-comp" title={tip} data-rc-comp={comp} data-testid="slate-comp-link" onClick={() => onCompPage!(comp)}>{name}</button>;
  return <span data-testid="slate-header">{label.slice(0, label.length - name.length)}{link}</span>;
}

/** FK-157: the columns of the big cards, without and with notes, in the width the grid has now. The first draw guesses from
 * the window (the page's sides are about 60 px), so opening the Slate draws its cards once and measures nothing; the
 * browser then tells the real width, on that same frame and on every resize, and only another count draws again. */
const bothColumns = (width: number) => ({ plain: slateCardsColumns(width, false), notes: slateCardsColumns(width, true) });
function useCardColumns(on: boolean, notes: boolean) {
  const [cols, setCols] = useState(() => bothColumns((document.documentElement.clientWidth || 1900) - 60));
  // the grid comes and goes with the day's matches: watched from a ref, so no state change (and no second draw) starts it
  const ref = useCallback((grid: HTMLDivElement) => {
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      const next = bothColumns(e!.contentRect.width + 2); // the grid's 1 px sides
      // drawn before the browser paints this frame: the wrong count is never seen
      flushSync(() => setCols((was) => (was.plain === next.plain && was.notes === next.notes ? was : next)));
    });
    ro.observe(grid);
    return () => ro.disconnect();
  }, []);
  return { ref: on ? ref : undefined, cols: notes ? cols.notes : cols.plain };
}

export function Slate({ day, notes, showNotes, lookSwitch, comp, mine, onDay, notesBar, dayNote, cards = false }: { day: string; notes: SlateNotes; showNotes: boolean; /** FK-94: footykit's own Slate shows the Place switch */ lookSwitch?: boolean; /** FK-95: only this competition's matches (every team of it); unset = every followed club's match */ comp?: string; /** FK-97: "My Slate": only the picked matches, any competition */ mine?: boolean; /** FK-95: opens another day (the empty state's buttons) */ onDay?: (d: string) => void; /** FK-98: the notes bar above the cards (footykit's own Slates) */ notesBar?: NotesBarCtl; /** FK-156: the day's own note, under the header line; the app passes it while the notes are shown */ dayNote?: ReactNode; /** FK-157: each match a separate, bigger card with a time rail; off (a host's Slate): the tight grid */ cards?: boolean }) {
  const { model, live, weather, now, picks, focus } = useFooty();
  // only "My Slate" follows the picks: on the other Slates a pick re-draws its star alone
  const picked = usePicks(picks, !!mine);
  // while note boxes are shown, the store follows other tabs (a note typed in the gauntlet shows here at once)
  useEffect(() => (showNotes ? notes.listen?.() : undefined), [notes, showNotes]);
  // FK-146: with a focus, only that side's matches; one competition's Slate is opened on purpose and shows them all
  const every = useMemo(() => slateMatchesOn(model, day, comp, mine ? picked : undefined), [model, day, comp, mine, picked]);
  const list = useMemo(() => withLive(focus && !comp ? every.filter((m) => inFocus(m.c, focus)) : every, live), [every, focus, comp, live]);
  const hidden = every.length - list.length;
  const wx = useMatchWeather(list, weather, now);
  const ids = useMemo(() => list.map((m) => m.id), [list]);
  // FK-113: the marks' filter (a click on a count in the notes bar): this day's matches with that mark only; another day
  // starts unfiltered. While it is on, the Slate follows the day's marks (a string, so typing re-renders nothing).
  const [filter, setFilter] = useState<MarkFilter>();
  useEffect(() => setFilter(undefined), [day]);
  useSyncExternalStore(
    useCallback((fn: () => void) => (filter ? notes.subscribe('*', fn) : () => {}), [notes, filter]),
    () => (filter ? ids.map((id) => (notes.get(id).marks ?? []).join(',')).join('|') : ''),
  );
  const shown = filter ? list.filter((m) => passes(notes.get(m.id).marks, filter)) : list;
  const { ref, cols } = useCardColumns(cards, showNotes);
  const free = cards ? slateFreeCells(shown.length, cols) : 0;
  // the bar is there on a day without matches too (its "Switch all" is then off)
  const bar = notesBar && <NotesBar ctl={notesBar} ids={ids} hidden={!showNotes} filter={filter} onFilter={setFilter} />;
  const withBar = (body: ReactNode) => (bar || hidden ? <>{bar}{notesBar?.under}{body}<FocusMore n={hidden} noun="match" /></> : body);
  if (!list.length && mine) return withBar(<>{dayNote}<NoneOnDay what="picked matches" days={pickedDays(model, picked, focus)} day={day} onDay={onDay} lines={[focus && hidden ? `No picked matches in ${FOCUS_NAME[focus]} on this day.` : 'No matches picked for this day. Click the star on a card.', `The cards are on "${ALL_MATCHES}" and on each league's and cup's Slate.`]} /></>);
  if (!list.length && comp) { const name = model.comp(comp).name; const days = compMatchDays(model, comp); return withBar(<>{dayNote}<NoneOnDay what="matches" days={days} day={day} onDay={onDay} lines={[`No ${name} matches on ${dayLabel(day)}.`, ...(days.length ? [] : [`There are no ${name} matches to show yet.`])]} /></>); }
  if (!list.length) return withBar(<>{dayNote}<p className="fk-empty" data-testid="no-matches">{focus ? `No matches in ${FOCUS_NAME[focus]} on this day.` : 'No matches today for the followed clubs.'}</p></>);
  return withBar(
    <div className={`fk-slate${showNotes ? ' fk-slate-notes' : ''}${cards ? ' fk-slate-cards' : ''}`} ref={ref} data-cols={cards ? cols : undefined} data-testid="slate" data-comp={comp} data-mine={mine || undefined} style={cards ? { ...SLATE_VARS, ...slateCardsVars(cols) } as CSSProperties : SLATE_VARS}>
      <div className="fk-slate-header"><SlateHeaderLabel day={day} comp={mine ? undefined : comp} mine={mine} />{lookSwitch && <PlaceSwitch />}{lookSwitch && <HaSwitch />}</div>
      {dayNote}
      {shown.map((m) => <SlateCard key={m.id} m={m} day={day} notes={showNotes ? notes : undefined} store={notes} wx={wx.get(m.id)} />)}
      {free > 0 && <DayCard list={list} day={day} span={free} comp={mine ? undefined : comp} />}
    </div>,
  );
}
