// FK-145: Leagues › a league › Grid (calendarkit's LeagueGridView): one row per club, A to Z, one column per day for two
// weeks, every match of every competition in its cell, so a club that plays twice a week is seen at once. The weekend
// (Fri to Mon) and midweek (Tue to Thu) windows are faint bands: tiredness is counted in windows here. The whole league
// is on one screen (the rows' height comes from the window's, leagueGrid.css).
// FK-160 (calendarkit CK-180, CK-181, CK-197): dragging sideways moves the days, a played match says how it went on the
// result's colour, "Matches" sorts, and a match under the pointer lights its two clubs' rows.

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { compColor } from '../data/compColors';
import { compLabel } from '../data/compLabel';
import { groundText } from '../data/homeGround';
import { withLive } from '../data/live';
import { addDays, dayLabel, daysBetween, isPlayed, kickoffTime, resultFor, shortDay, weekdayShort, type Model } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { gridRows, nextGridSort, sortGridRows, type GridSort } from '../data/schedule';
import { matchUrl, type Match } from '../data/snapshot';
import { ordinal, STREAK_TAG_MIN } from '../data/tags';
import { windowAdvantage, windowOf, windowStreak } from '../data/windows';
import { BigDayLabel } from './BigDay';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';
import { useGridDrag } from './gridDrag';
import { HaMark } from './HaMark';
import { GRID_DAYS } from './page';

const scored = (m: Match) => m.hs !== undefined && m.as !== undefined && (isPlayed(m) || m.st === 'in');

/** What the row's club did in a match, "W 2-1" (its own goals first); a match being played only has its score. */
export function gridResult(m: Match, team: string): { r?: 'W' | 'D' | 'L'; text: string } | undefined {
  if (!scored(m)) return undefined;
  const r = resultFor(m, team);
  const score = m.h === team ? `${m.hs}-${m.as}` : `${m.as}-${m.hs}`;
  return { r, text: r ? `${r} ${score}` : score };
}

/** The Slate's REST and "5th" marks of the row's club, in words: a cell has no room for them. */
export function gridMarks(m: Match, team: string, model: Model): string[] {
  const n = windowStreak(model, team, m);
  const name = model.team(team).short.trim();
  return [
    ...(windowAdvantage(model, m) === team ? [`${name} had a rest just before this match. The other club played.`] : []),
    ...(n !== undefined && n >= STREAK_TAG_MIN ? [`${name}: the ${ordinal(n)} midweek or weekend in a row with a match`] : []),
  ];
}

/** A cell's hover: when, who (home first), which competition and round, where. */
export function gridTip(m: Match, model: Model, timeZone?: string, team?: string): string {
  const h = model.team(m.h).name, a = model.team(m.a).name;
  const when = m.st === 'ppd' ? 'Postponed: no new day yet' : m.st === 'in' ? 'Being played now' : isPlayed(m) ? 'Played' : m.tbd ? 'Time not known yet' : kickoffTime(m.t, timeZone);
  return [
    `${dayLabel(model.dayOf(m))} · ${when}`,
    scored(m) ? `${h} ${m.hs} × ${m.as} ${a}` : `${h} × ${a}`,
    compLabel(model.snap, m, model.comp(m.c).name),
    `${groundText(m) ?? 'Stadium not known yet'}${neutralVenue(m) ? ' (neutral ground: nobody plays at home)' : ''}`,
    ...(team ? gridMarks(m, team, model) : []),
    'Click: look the match up on Google',
  ].join('\n');
}

/** A name longer than this (letters) is written a little smaller beside a result, so it is not cut. */
const LONG_NAME = 10;

function GridGame({ m, team }: { m: Match; team: string }) {
  const { model, timeZone, noteMark } = useFooty();
  const home = m.h === team;
  const color = compColor(m.c);
  const res = gridResult(m, team);
  const opp = model.team(home ? m.a : m.h).short.trim();
  return (
    <a className={`fk-grid-game${color ? ' fk-grid-cup' : ''}${res?.r ? ` fk-grid-${res.r}` : ''}${m.st === 'in' ? ' fk-grid-live' : ''}${m.st === 'ppd' ? ' fk-grid-off' : ''}`} style={color ? { '--fk-cup': color } as CSSProperties : undefined}
      href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title={gridTip(m, model, timeZone, team)} data-testid="grid-game" data-match={m.id} data-comp={m.c} data-result={res?.r}>
      {!neutralVenue(m) && <HaMark home={home} />}
      {res && <b className="fk-grid-score">{res.text}</b>}
      <span className={`fk-grid-opp${res && opp.length > LONG_NAME ? ' fk-grid-long' : ''}`} data-abbr={model.team(home ? m.a : m.h).abbr}>{opp}</span>
      {noteMark?.(m, true)}
    </a>
  );
}

const SORT_TIP = { most: 'Click: the clubs with the most matches first', fewest: 'Click: the clubs with the fewest matches first', az: 'Click: back to A to Z' };

/** Lights the rows of the match under the pointer, its two clubs', and dims the rest (leagueGrid.css); undefined: none.
 * Written on the elements: the rows don't render for it. */
function lightMatch(table: HTMLElement | null, id: string | undefined) {
  if (!table || table.dataset.lit === id) return;
  for (const r of table.querySelectorAll<HTMLElement>('[data-lit]')) delete r.dataset.lit;
  if (id === undefined) return void delete table.dataset.lit;
  table.dataset.lit = id;
  for (const c of table.querySelectorAll(`[data-testid="grid-game"][data-match="${CSS.escape(id)}"]`)) c.closest<HTMLElement>('.fk-grid-row')!.dataset.lit = '';
}

export default function LeagueGrid({ league, start, today, onDay, onStart }: { league: string; start: string; today: string; /** a day's head clicked: that day in Matches */ onDay: (day: string) => void; /** a sideways drag ended on another first day */ onStart: (day: string) => void }) {
  const { model, live } = useFooty();
  const table = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState<GridSort>();
  // the drag; the first and last day with a match stop it (a start the arrows left past them can still come back)
  const { shift, onPointerDown } = useGridDrag(
    [Math.min(0, daysBetween(start, model.firstDay)), Math.max(0, daysBetween(start, addDays(model.lastDay, 1 - GRID_DAYS)))],
    (n) => onStart(addDays(start, n)),
  );
  // while the days move, one more at each side
  const moving = shift !== undefined;
  const from = addDays(start, moving ? shift - 1 : 0), n = GRID_DAYS + (moving ? 2 : 0);
  const days = useMemo(() => Array.from({ length: n }, (_, i) => addDays(from, i)), [from, n]);
  const edge = (i: number) => (!moving ? '' : i === 0 ? ' fk-grid-before' : i === n - 1 ? ' fk-grid-after' : '');
  // sorted by the two weeks the drag began on: the rows change places at its end, not under the pointer
  const order = useMemo(() => sortGridRows(gridRows(model, league, start, GRID_DAYS), sort).map((r) => r.team), [model, league, start, sort]);
  const rows = useMemo(() => {
    const by = new Map(gridRows(model, league, from, n).map((r) => [r.team, r]));
    return order.map((t) => by.get(t)!);
  }, [model, league, from, n, order]);
  const counts = useMemo(() => days.map((_, i) => new Set(rows.flatMap((r) => r.cells[i]!.filter((m) => m.st !== 'ppd').map((m) => m.id))).size), [rows, days]);
  // other days, another order: what is under the pointer is another match
  useLayoutEffect(() => lightMatch(table.current, undefined), [from, league, sort]);
  const onLight = (e: SyntheticEvent) => {
    if (moving) return;
    const at = e.target as Element;
    lightMatch(table.current, at.closest<HTMLElement>('[data-testid="grid-game"]')?.dataset.match);
  };
  // the key names only the cups on screen
  const cups = useMemo(() => [...new Set(rows.flatMap((r) => r.cells.flat().map((m) => m.c)))].filter((c) => compColor(c)).sort((a, b) => model.comp(a).name.localeCompare(model.comp(b).name)), [rows, model]);
  const partial = rows.some((r) => !r.full);
  return (
    <section className="fk-grid" data-testid="league-grid" data-league={league} data-start={start} aria-label={`${model.comp(league).name}: every club by days`} style={{ '--fk-grid-rows': rows.length } as CSSProperties}>
      <div className="fk-grid-key" data-testid="grid-key">
        <span><span className="fk-grid-game fk-grid-sample"><HaMark home /></span> at home</span>
        <span><span className="fk-grid-game fk-grid-sample"><HaMark home={false} /></span> away</span>
        <span><span className="fk-grid-game fk-grid-sample fk-grid-W">W</span> won</span>
        <span><span className="fk-grid-game fk-grid-sample fk-grid-D">D</span> drew</span>
        <span><span className="fk-grid-game fk-grid-sample fk-grid-L">L</span> lost</span>
        <span><span className="fk-grid-game fk-grid-sample" /> {model.comp(league).name}</span>
        {cups.map((c) => <span key={c} data-comp={c}><span className="fk-grid-game fk-grid-sample fk-grid-cup" style={{ '--fk-cup': compColor(c) } as CSSProperties} /> {model.comp(c).name}</span>)}
        <span><span className="fk-grid-swatch fk-grid-wkd" /> weekend (Friday to Monday)</span>
        <span><span className="fk-grid-swatch fk-grid-mid" /> midweek (Tuesday to Thursday)</span>
        <span data-capture-exclude="true">Drag the days left or right to move them</span>
      </div>
      {/* a drag moves the days here, so no selection box starts on the table (data-no-marquee) */}
      <div ref={table} className={`fk-grid-table${moving ? ' fk-grid-moving' : ''}`} role="table" aria-label="Clubs by days" data-testid="grid-table" data-no-marquee="true"
        onPointerDown={onPointerDown} onDragStart={(e) => e.preventDefault()} onPointerOver={onLight} onPointerLeave={() => lightMatch(table.current, undefined)} onFocus={onLight} onBlur={() => lightMatch(table.current, undefined)}>
        <div className="fk-grid-row fk-grid-head" role="row">
          <span role="columnheader" className="fk-grid-club">Club</span>
          <div className="fk-grid-days" role="presentation">
            {days.map((d, i) => (
              <div key={d} role="columnheader" className={`fk-grid-day fk-grid-${windowOf(d).kind}${edge(i)}${d === today ? ' fk-grid-today' : ''}`} data-testid={edge(i) ? undefined : 'grid-day'} data-day={d} data-window={windowOf(d).kind}>
                <button type="button" className="fk-grid-date" onClick={() => onDay(d)} title={`Open ${dayLabel(d)} in Matches`}>
                  {weekdayShort(d)} <span className="fk-muted"><span className="fk-grid-mon" data-again={(i > 0 && !d.endsWith('-01')) || undefined}>{shortDay(d).replace(/\d+$/, '')}</span>{Number(d.slice(8))}</span>
                  <small data-testid={edge(i) ? undefined : 'grid-day-n'}>{counts[i] ? `${counts[i]} match${counts[i] === 1 ? '' : 'es'}` : ''}</small>
                </button>
                <BigDayLabel day={d} comp={league} />
              </div>
            ))}
          </div>
          <span role="columnheader" className="fk-grid-n" aria-sort={sort === 'most' ? 'descending' : sort === 'fewest' ? 'ascending' : 'none'}>
            <button type="button" className="fk-grid-sort" data-testid="grid-sort" data-sort={sort} title={`How many matches the club plays in these two weeks\n${SORT_TIP[nextGridSort(sort) ?? 'az']}`} onClick={() => setSort(nextGridSort(sort))}>
              Matches<span aria-hidden="true">{sort === 'most' ? '▼' : sort === 'fewest' ? '▲' : ''}</span>
            </button>
          </span>
        </div>
        {rows.map((r, row) => (
          <div key={r.team} className={`fk-grid-row${row % 2 ? ' fk-grid-alt' : ''}`} role="row" data-testid="grid-row" data-team={model.team(r.team).abbr}>
            <span role="rowheader" className="fk-grid-club"><TeamLink id={r.team} day={today} label="short" logoSize={18} />{!r.full && <span className="fk-muted" title="Some of this club's cup games may be missing">*</span>}</span>
            <div className="fk-grid-days" role="presentation">
              {r.cells.map((list, i) => (
                <div key={days[i]} role="cell" className={`fk-grid-cell fk-grid-${windowOf(days[i]!).kind}${edge(i)}`} data-day={days[i]}>
                  {withLive(list, live).map((m) => <GridGame key={m.id} m={m} team={r.team} />)}
                </div>
              ))}
            </div>
            <span role="cell" className="fk-grid-n" data-testid="grid-n">{r.cells.reduce((k, l, i) => k + (edge(i) ? 0 : l.filter((m) => m.st !== 'ppd').length), 0)}</span>
          </div>
        ))}
      </div>
      {partial && <p className="fk-grid-key" data-testid="grid-partial">* We know all the league games of these clubs. Some of their cup games may be missing here.</p>}
    </section>
  );
}
