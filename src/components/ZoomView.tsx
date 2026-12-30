// FK-129 (calendarkit CK-79 / CK-83): a zoomed stretch of a club's Calendar or List: the days cut with the selection box
// (2 to 14), in order, as big cells in one or two rows that fill the page. A match cell is the Calendar's match (time or
// score, both clubs, chips, the opponent's line) and under it, in words, what matters in football: the competition in
// its own colour (FK-86), the opponent's league place and last 5, home or away and the stadium when it is not the home
// club's usual one (FK-73), the first-leg score of a two-match tie, the days since the club's last match and the
// distance from it. A day without a match says which day off it is. The text is the largest size every cell fits.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { compColor } from '../data/compColors';
import { formAt } from '../data/form';
import { groundChip, groundNote, groundText, groundTip, snapshotGrounds } from '../data/homeGround';
import { isPlayed, opponentOf, type Model } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { leaguePosition } from '../data/position';
import type { Match } from '../data/snapshot';
import { firstLegScore, ordinal } from '../data/tags';
import { teamTravel } from '../data/travel';
import { restBefore, restPlace, zoomDayHead, zoomDays, zoomRange, zoomRows, zoomTitle, type ZoomSpan } from '../data/zoom';
import { teamEvents, teamFifaOn } from '../data/eventFor';
import { BigDayLabel } from './BigDay';
import { FormSquares } from './Bits';
import { useFooty } from './ctx';
import { RunLabel } from './Runs';
import { byDayFor, CellMatch, DayNumber } from './TeamCalendar';
import { TeamHeader } from './TeamHeader';

/** The cells' text: the largest scale (CSS zoom, 0.05 steps) at which every cell on show fits, between these. */
export const ZOOM_SCALE_MAX = 3;
export const ZOOM_SCALE_MIN = 0.8;

const shortDate = (day: string) => zoomDayHead(day);

/** The words under a match: one fact per line. */
function MatchFacts({ m, team }: { m: Match; team: string }) {
  const { model } = useFooty();
  const opp = opponentOf(m, team);
  const oppName = model.team(opp).name;
  const comp = model.comp(m.c);
  const color = compColor(m.c);
  const p = leaguePosition(model, opp);
  const home = m.h === team;
  const neutral = neutralVenue(m);
  const ground = groundNote(m, snapshotGrounds(model.snap.matches));
  const leg1 = m.leg === 2 ? firstLegScore(model, m, team) : undefined;
  const rest = restBefore(model, team, m);
  const trip = teamTravel(model, m, team).prev;
  const restWith = rest && model.team(opponentOf(rest.prev, team)).abbr;
  return (
    <div className="fk-zoom-more">
      <span className="fk-zoom-line fk-zoom-comp" data-testid="zoom-comp" data-comp={m.c} style={{ '--fk-zoom-comp': color ?? 'var(--fk-muted)' } as CSSProperties}
        title={`${comp.name}${m.r ? `, ${m.r}` : ''}`}>
        {comp.name}{m.r ? <span className="fk-zoom-muted"> · {m.r}</span> : null}
      </span>
      <span className="fk-zoom-line" data-testid="zoom-opp" data-team={model.team(opp).abbr}>
        <span className="fk-zoom-key">{model.team(opp).short || oppName}</span>
        {p ? <span className="fk-zoom-muted"> {ordinal(p.rank)} in the {model.comp(p.league).name}</span> : null}
        <FormSquares line={formAt(model, opp, m)} teamId={opp} />
      </span>
      <span className="fk-zoom-line" data-testid="zoom-where" data-where={neutral ? 'neutral' : home ? 'home' : 'away'} title={ground ? groundTip(ground, m, model.team(m.h).name) : groundText(m)}>
        {neutral ? 'Neutral ground' : home ? 'At home' : 'Away'}
        {ground && ground.kind === 'moved' && <span className="fk-zoom-muted"> · {groundChip(ground)}: {groundText(m)}</span>}
      </span>
      {m.leg === 1 && <span className="fk-zoom-line" data-testid="zoom-leg">First of two matches against {oppName}</span>}
      {m.leg === 2 && (
        <span className="fk-zoom-line" data-testid="zoom-leg" title="Both matches count: the goals of the two are added up">
          Second match · first was {leg1 ?? 'not played yet'}
        </span>
      )}
      {rest && (
        <span className="fk-zoom-line" data-testid="zoom-rest-days" data-days={rest.days} title={`The last match was on ${shortDate(model.dayOf(rest.prev))}, against ${model.team(opponentOf(rest.prev, team)).name}.`}>
          {rest.days} day{rest.days === 1 ? '' : 's'} since the last match<span className="fk-zoom-muted"> (v {restWith})</span>
        </span>
      )}
      {trip && trip.km !== undefined && (
        <span className="fk-zoom-line" data-testid="zoom-km" data-km={trip.km} title="Straight-line distance from the last match's stadium to this one's">
          {trip.stayed || trip.km === 0 ? 'Same stadium as the last match' : `${trip.km.toLocaleString('en-US')} km from the last match`}
        </span>
      )}
    </div>
  );
}

/** How many matches the stretch holds (for the title). */
const countIn = (model: Model, team: string, span: ZoomSpan) => (model.byTeam.get(team) ?? []).filter((m) => { const d = model.dayOf(m); return d >= span.from && d <= span.to; }).length;

export function ZoomView({ team, span, today, onBack, backLabel, onMove }: { team: string; span: ZoomSpan; today: string; onBack: () => void; backLabel: string; /** ← / →: the stretch a day earlier / later */ onMove: (dir: 1 | -1) => void }) {
  const { model, live, now } = useFooty();
  const days = useMemo(() => zoomDays(span), [span]);
  const byDay = byDayFor(model, team, live);
  const events = teamEvents(model, team);
  const rows = zoomRows(days.length);
  const cols = rows[0]!;

  // ← / → move the stretch a day (not while typing in a box)
  const move = useRef(onMove);
  move.current = onMove;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      const el = document.activeElement;
      if (el instanceof HTMLElement && el.closest('input, textarea, select, [contenteditable="true"], [role="listbox"]')) return;
      e.preventDefault();
      move.current(e.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // the grid reaches the window's bottom (the page's bottom padding still under it)
  const grid = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => setHeight(Math.max(240, Math.floor(window.innerHeight - (el.getBoundingClientRect().top + window.scrollY) - 16)));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // the text: the largest 0.05 step at which every cell fits (a binary search: the fit only gets worse as it grows)
  const [scale, setScale] = useState({ key: '', s: 1 });
  const key = `${height}|${window.innerWidth}|${span.from}|${span.to}|${team}|${now}`;
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || !height || scale.key === key) return;
    const inners = [...el.querySelectorAll<HTMLElement>('.fk-zoom-in')];
    const fits = () => inners.every((n) => {
      const cell = n.parentElement!.getBoundingClientRect();
      const r = n.getBoundingClientRect();
      const wide = [...n.querySelectorAll<HTMLElement>('.fk-cell-match, .fk-zoom-more')].every((c) => c.scrollWidth <= c.clientWidth + 0.5);
      return wide && n.scrollWidth <= n.clientWidth + 0.5 && r.bottom <= cell.bottom - 2 && r.right <= cell.right + 0.5;
    });
    const steps = Math.round((ZOOM_SCALE_MAX - ZOOM_SCALE_MIN) / 0.05);
    const at = (i: number) => Math.round((ZOOM_SCALE_MIN + i * 0.05) * 100) / 100;
    let lo = 0, hi = steps;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      el.style.setProperty('--fk-zoom-scale', String(at(mid)));
      if (fits()) lo = mid; else hi = mid - 1;
    }
    el.style.setProperty('--fk-zoom-scale', String(at(lo)));
    setScale({ key, s: at(lo) });
  }, [height, key, scale.key]);

  return (
    <section className="fk-zoom" data-testid="zoom-view" data-from={span.from} data-to={span.to} aria-label={`${model.team(team).name}, ${days.length} days`}>
      <TeamHeader team={team} period={zoomRange(span)} />
      <div className="fk-zoom-head">
        <span className="fk-zoom-title" data-testid="zoom-title">{zoomTitle(model.team(team).abbr, span, countIn(model, team, span))}</span>
        <span className="fk-zoom-hint fk-muted" data-capture-exclude="true">← → move a day</span>
        <button type="button" className="fk-btn fk-zoom-back" data-testid="zoom-back" data-capture-exclude="true" onClick={onBack}>← {backLabel}</button>
      </div>
      <div ref={grid} className="fk-zoom-grid" data-rows={rows.join('+')} data-scale={scale.key ? scale.s : undefined}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows.length}, minmax(0, 1fr))`, ...(height ? { height } : {}), '--fk-zoom-scale': scale.s } as CSSProperties}>
        {days.map((d, i) => {
          const matches = byDay.get(d) ?? [];
          const fifa = teamFifaOn(events, d);
          const past = matches.length > 0 && matches.every((x) => isPlayed(x) || x.st === 'can' || x.st === 'ppd');
          const rest = matches.length ? undefined : restPlace(model, team, d);
          const row = i < cols ? 1 : 2;
          const col = i < cols ? i + 1 : i - cols + 1;
          return (
            <div key={d} className={`fk-zoom-cell${matches.length ? ' fk-cell-game' : ' fk-zoom-restday'}${past ? ' fk-cell-past' : ''}${d === today ? ' fk-today' : ''}${fifa ? ' fk-fifa' : ''}`}
              data-testid="zoom-cell" data-day={d} style={{ gridRow: row, gridColumn: col }} aria-current={d === today ? 'date' : undefined}>
              <div className="fk-zoom-in">
                <span className="fk-zoom-dayline">
                  <DayNumber day={d} className="fk-zoom-day" testId="zoom-day">{zoomDayHead(d)}</DayNumber>
                  {d === today && <span className="fk-today-pill">Today</span>}
                  {matches.map((x) => <RunLabel key={x.id} m={x} team={team} />)}
                  <BigDayLabel day={d} className="fk-bigday-cell" team={team} />
                  {fifa && <span className="fk-fifa-dot" title={fifa.label}>FIFA</span>}
                </span>
                {matches.map((x) => (
                  <div key={x.id} className="fk-zoom-match">
                    <CellMatch m={x} team={team} day={d} oppLine={false} />
                    <MatchFacts m={x} team={team} />
                  </div>
                ))}
                {!matches.length && (
                  <span className="fk-zoom-rest" data-testid="zoom-rest" data-day={rest?.day} data-of={rest?.of}>
                    {rest ? 'Rest' : 'No match'}
                    {rest && <span className="fk-zoom-muted"> · day {rest.day} of {rest.of} without a match</span>}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
