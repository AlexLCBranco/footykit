// Team Calendar: one club's matches on a Monday-first grid, 1 week, 2 weeks or a month, on calendarkit's Team Calendar
// design (FK-24: TeamMonthGrid.tsx, grid.css, game-card.css): a day number, then each match as a compact card scaled to
// the cell. Free windows (no match in that midweek or weekend window) are tinted, FIFA windows marked by the day number.

import { addDays, addMonths, dayLabel, isPlayed, kickoffTime, monthLabel, monthOf, mondayOf, resultFor, shortDay, weekdayShort, type Model } from '../data/model';
import { formAt, opponentLine } from '../data/form';
import { neutralVenue } from '../data/neutral';
import { BigDayLabel } from './BigDay';
import { isFreeWindowDay, windowOf } from '../data/windows';
import { teamEvents, teamFifaOn } from '../data/eventFor';
import { matchUrl, type Match } from '../data/snapshot';
import { withLive } from '../data/live';
import { CompMark, FormSquares, LeaguePos, MatchLink, MatchTime, SeriesChip, TeamLink, TeamLogo, tieNote } from './Bits';
import { leaguePosition } from '../data/position';
import { streakAt } from '../data/streak';
import { ordinal } from '../data/tags';
import { useFooty } from './ctx';
import { DerbyTag, TeamTags, windowWords } from './Tags';
import { RunLabel } from './Runs';
import { ClubInjuryList } from './Injuries';
import { fmtRange, TeamHeader } from './TeamHeader';
import type { Span } from './page';
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SideHost } from './SideArrows';

export function calendarDays(span: Span, week: string, month: string): { days: string[]; month?: string } {
  if (span !== 'month') return { days: Array.from({ length: 7 * span }, (_, i) => addDays(week, i)) };
  // whole Monday–Sunday weeks from the one holding the 1st to the one holding the month's last day
  const first = mondayOf(`${month}-01`);
  const lastDay = addDays(`${addMonths(month, 1)}-01`, -1);
  const end = addDays(mondayOf(lastDay), 6);
  const days: string[] = [];
  for (let d = first; d <= end; d = addDays(d, 1)) days.push(d);
  return { days, month };
}

/** A cell's match as calendarkit's compact GameCard (FK-24): the one-line matchup with logos
 * (FK-20: the club first, the winner bright, the loser muted); the kickoff above it, played or not, then the chips where calendarkit puts its streak, series,
 * fatigue chips and game marker: W/D/L and form, the season series, the context tags, the competition, a derby. */
export function CellMatch({ m, team, day, oppLine, mark }: { m: Match; team: string; day: string; /** FK-80: the opponent's line (else its words in the match's hover) */ oppLine: boolean; /** FK-130: a match between the two clubs side by side ('focus': the one the view was opened from) */ mark?: 'meet' | 'focus' }) {
  const { model, timeZone, noteMark } = useFooty();
  const home = m.h === team;
  const opp = home ? m.a : m.h;
  const r = resultFor(m, team);
  const neutral = neutralVenue(m);
  const mine = home ? m.hs : m.as, theirs = home ? m.as : m.hs;
  const tie = tieNote(m);
  const scored = (isPlayed(m) || m.st === 'in') && mine !== undefined && theirs !== undefined;
  // calendarkit's .ck-score / .ck-score-win: the winner's number bright and bold, the loser's muted (a draw: both plain)
  const num = (n: number | undefined, won: boolean, lost: boolean) => <span className={`fk-cell-num${won ? ' fk-num-win' : lost ? ' fk-num-lose' : ''}`}>{n}</span>;
  const ha = neutral ? 'v' : home ? 'vs' : '@';
  const haTip = neutral ? `Neutral venue (${neutral.why})` : home ? 'Home' : 'Away';
  const link = { href: matchUrl(m, model), target: '_blank', rel: 'noopener noreferrer' };
  const c = model.comp(m.c);
  return (
    <article className={`fk-cell-match${r ? ` fk-res-${r}` : ''}${neutral ? ' fk-neutral' : ''}${scored ? ' fk-cell-final' : ''}${mark ? ` fk-vs-${mark}` : ''}`} data-testid="cal-match" data-game-id={m.id} data-vs={mark} title={oppLine ? undefined : oppWords(model, m, opp, home ? 'a' : 'h').join('\n')}>
      {/* the kickoff on top, played or not (calendarkit's .ck-time); a live / off match shows its state */}
      <div className="fk-cell-first">
        <a className="fk-cell-time" {...link} title="Search the match on Google">{isPlayed(m) ? <span className="fk-time">{m.tbd ? 'TBD' : kickoffTime(m.t, timeZone)}</span> : <MatchTime m={m} />}</a>
        {/* FK-159: the match's own link, on every match (the time and the score are links too, but don't look it) */}
        <MatchLink m={m} />
      </div>
      {noteMark?.(m)}
      <div className="fk-cell-line" data-testid="cal-line">
        <TeamLink id={team} day={day} match={m.id} logoSize={16} className={r === 'L' ? 'fk-loss' : ''} />
        {scored ? (
          <a className="fk-cell-score" {...link} title={`${model.team(m.a).name} ${m.as}-${m.hs} ${model.team(m.h).name}${tie ? ` · ${tie}` : ''} (${haTip.toLowerCase()}) — search on Google`}>
            {num(mine, r === 'W', r === 'L')}
            <span className="fk-cell-ha">{ha}</span>
            {num(theirs, r === 'L', r === 'W')}
            {m.hp !== undefined && <span className="fk-cell-ha">p</span>}
          </a>
        ) : (
          <span className="fk-cell-ha" title={haTip}>{ha}</span>
        )}
        <TeamLink id={opp} day={day} match={m.id} logo="after" logoSize={16} className={r === 'W' ? 'fk-loss' : ''} />
      </div>
      <div className="fk-cell-tags">
        {r && <span className={`fk-res fk-res-${r}`} title={r === 'W' ? 'Win' : r === 'L' ? 'Defeat' : 'Draw'}>{r}</span>}
        <FormSquares line={formAt(model, team, m)} teamId={team} />
        <SeriesChip m={m} />
        <TeamTags m={m} side={home ? 'h' : 'a'} />
        <span className={`fk-cell-comp fk-comp-pill-${c.kind}`} data-testid="cal-comp"><CompMark m={m} />{c.code}</span>
        <DerbyTag m={m} />
      </div>
      {oppLine && (
        // FK-80 (calendarkit CK-29): the opponent's situation: crest, then (FK-133) the same result box and last-5
        // squares as the club's own line, then its league place and windows. Hovering the box and squares also opens
        // its run of games (the streak popup the "L1" chip had: data-streak).
        <div className="fk-cell-opp" data-testid="cal-opp" data-team={model.team(opp).abbr}>
          <TeamLogo id={opp} size={14} />
          <OppForm m={m} team={team} />
          <LeaguePos id={opp} />
          <TeamTags m={m} side={home ? 'a' : 'h'} only={['prev', 'next']} />
        </div>
      )}
    </article>
  );
}

/** FK-159 (calendarkit CK-166): a club calendar's day number opens that day's Slate, every match of the day (days without a
 * match of the club too); plain text where there is no such page (a host). */
export function DayNumber({ day, className, children, testId = 'day-number' }: { day: string; className: string; children: ReactNode; testId?: string }) {
  const { onBigDay } = useFooty();
  if (!onBigDay) return <span className={className} data-testid={testId}>{children}</span>;
  return <button type="button" className={`${className} fk-day-link`} data-testid={testId} title={`${dayLabel(day)}: see every match of this day`} onClick={(e) => { e.stopPropagation(); onBigDay(day); }}>{children}</button>;
}

/** FK-133: the opponent's result box and last 5, drawn like the club's own (`fk-cell-tags` children). */
function OppForm({ m, team }: { m: Match; team: string }) {
  const { model } = useFooty();
  const { opp, r, line } = opponentLine(model, m, team);
  return (
    <span className="fk-cell-oppform" data-testid="cal-opp-form" data-streak={streakAt(model, opp, m) ? `${opp}|${m.id}` : undefined}>
      {r && <span className={`fk-res fk-res-${r}`} data-testid="cal-opp-res" title={r === 'W' ? 'Win' : r === 'L' ? 'Defeat' : 'Draw'}>{r}</span>}
      <FormSquares line={line} teamId={opp} />
    </span>
  );
}

/** FK-80: the opponent line in words, for a span whose cells have no room for it. */
function oppWords(model: Model, m: Match, opp: string, side: 'a' | 'h'): string[] {
  const p = leaguePosition(model, opp);
  const s = streakAt(model, opp, m);
  return [
    `Opponent: ${model.team(opp).name}`,
    ...(p ? [`${ordinal(p.rank)} in the ${model.comp(p.league).name}`] : []),
    ...(s ? [`${s.n} ${s.kind === 'W' ? 'win' : s.kind === 'D' ? 'draw' : 'defeat'}${s.n > 1 ? 's' : ''} in a row`] : []),
    ...windowWords(model, m, side),
  ];
}

export function byDayFor(model: Model, team: string, live: ReturnType<typeof useFooty>['live']): Map<string, Match[]> {
  const out = new Map<string, Match[]>();
  for (const m of withLive(model.byTeam.get(team) ?? [], live)) {
    const d = model.dayOf(m);
    const l = out.get(d);
    if (l) l.push(m); else out.set(d, [m]);
  }
  return out;
}

/** FK-18: the week rows grow so the grid reaches the bottom of the window (the page's bottom padding still fits
 * under it); each span's own minimum row height stays, so a short window scrolls instead of squashing. */
function useFillHeight(weeks: number, team: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      setHeight(Math.floor(window.innerHeight - top - 16)); // .app's bottom padding
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [weeks, team]); // FK-162: a club's injured players take one line or three over the grid
  return { ref, height };
}

/** calendarkit's Team Calendar content scale (TeamMonthGrid.tsx): the largest zoom, in 0.05 steps from
 * TEAM_SCALE_MAX (week views TEAM_WEEK_SCALE_MAX) down to TEAM_SCALE_MIN, at which every shown cell's content fits
 * TEAM_SCALE_FILL of a cell's free height (a month: the cell of a 6-week month, so 5- and 6-week months match) and
 * its width. Measured before paint; footykit measures the shown cells (no probe card). */
export const TEAM_CELL_MIN_HEIGHT = 92;
export const TEAM_SCALE_MAX = 2;
export const TEAM_WEEK_SCALE_MAX = 3;
export const TEAM_SCALE_MIN = 0.8;
export const TEAM_SCALE_FILL = 0.9;
function useCellScale(grid: React.RefObject<HTMLDivElement | null>, height: number | undefined, weeks: number, weekView: boolean, key: string) {
  const [scale, setScale] = useState({ key: '', s: 1, fits: true });
  const k = `${key}|${height}|${window.innerWidth}`;
  useLayoutEffect(() => {
    const g = grid.current;
    if (!g || !height || scale.key === k) return;
    const cell = g.querySelector<HTMLElement>('.fk-cal-cell');
    const head = g.querySelector<HTMLElement>('.fk-cal-wd');
    if (!cell || !head) return;
    const px = (v: string) => parseFloat(v) || 0;
    const gs = getComputedStyle(g), cs = getComputedStyle(cell);
    const gap = px(gs.rowGap);
    const rowH = Math.max(TEAM_CELL_MIN_HEIGHT, (height - head.getBoundingClientRect().height - gap * weeks) / weeks);
    const h6 = weekView ? rowH : Math.max(TEAM_CELL_MIN_HEIGHT, (weeks * (rowH + gap)) / 6 - gap);
    const num = cell.querySelector<HTMLElement>('.fk-cal-date')!.getBoundingClientRect().height;
    const room = (h6 - num - px(cs.paddingTop) - px(cs.rowGap) - px(cs.paddingBottom) - 2 * px(cs.borderBottomWidth)) * TEAM_SCALE_FILL;
    const bodies = [...g.querySelectorAll<HTMLElement>('.fk-cell-body')].filter((b) => b.childElementCount);
    let s = weekView ? TEAM_WEEK_SCALE_MAX : TEAM_SCALE_MAX;
    for (; s > TEAM_SCALE_MIN; s = Math.round((s - 0.05) * 100) / 100) {
      g.style.setProperty('--fk-cal-scale', String(s));
      if (bodies.every((b) => b.getBoundingClientRect().height <= room && b.scrollWidth <= b.clientWidth)) break;
    }
    s = Math.max(TEAM_SCALE_MIN, s);
    g.style.setProperty('--fk-cal-scale', String(s));
    // FK-80: even the smallest scale may not fit (the opponent lines then go to the hover instead)
    const fits = bodies.every((b) => b.getBoundingClientRect().height <= room / TEAM_SCALE_FILL && b.scrollWidth <= b.clientWidth);
    setScale({ key: k, s, fits });
  }, [grid, height, scale.key, k, weeks, weekView]);
  return scale;
}

/** `highlight`: the first day of a window picked on a Slate strip; its days get their own colour (today keeps its own). */
export function TeamCalendar({ team, span, week, month, today, showFree = true, highlight, side, compare }: { team: string; span: Span; week: string; month: string; today: string; showFree?: boolean; highlight?: string; /** FK-49: the side arrows */ side?: ReactNode; /** FK-130: one side of two clubs' calendars: their meetings marked, the one opened from lit */ compare?: { meet: ReadonlySet<string>; focus?: string } }) {
  const { model, live, now, tags, hiddenTags } = useFooty();
  const { days, month: m } = calendarDays(span, week, month);
  const weeks = days.length / 7;
  const fill = useFillHeight(weeks, team);
  const byDay = byDayFor(model, team, live);
  // FK-126: the FIFA windows and big days that matter to this team only
  const events = teamEvents(model, team);
  // FK-80: the opponent line in every cell, unless a cell of this span can't hold it at the smallest scale
  const spanKey = `${team}|${span}|${days[0]}|${now}|${tags}|${[...(hiddenTags ?? [])].join()}|${fill.height}`;
  const [noOpp, setNoOpp] = useState<string>();
  const oppLine = noOpp !== spanKey;
  const { s: scale, fits } = useCellScale(fill.ref, fill.height, weeks, span !== 'month', `${spanKey}|${oppLine}`);
  useLayoutEffect(() => { if (!fits && oppLine) setNoOpp(spanKey); }, [fits, oppLine, spanKey]);
  return (
    <section className={`fk-cal fk-cal-${span}`} data-testid="team-calendar">
      <TeamHeader team={team} compare={!compare} period={span === 'month' ? monthLabel(month) : fmtRange(days[0]!, days[days.length - 1]!)} />
      {!compare && <ClubInjuryList team={team} />}
      <SideHost side={side}><div className="fk-cal-grid" ref={fill.ref} data-weeks={weeks} data-scale={scale} data-opp={oppLine || undefined}
        style={{ ...(fill.height ? { minHeight: fill.height } : {}), gridTemplateRows: `auto repeat(${weeks}, minmax(${TEAM_CELL_MIN_HEIGHT}px, 1fr))`, '--fk-cal-scale': scale } as CSSProperties}>
        {days.slice(0, 7).map((d) => <div key={`h${d}`} className="fk-cal-wd" role="columnheader">{weekdayShort(d)}</div>)}
        {days.map((d) => {
          const matches = byDay.get(d) ?? [];
          const fifa = teamFifaOn(events, d);
          const free = showFree && matches.length === 0 && isFreeWindowDay(model, team, d);
          const w = windowOf(d);
          const hl = highlight !== undefined && w.start === highlight;
          const out = m !== undefined && monthOf(d) !== m;
          const past = matches.length > 0 && matches.every((x) => isPlayed(x) || x.st === 'can' || x.st === 'ppd');
          // a week view can cross a month: the 1st says which (calendarkit)
          const num = span !== 'month' && d.endsWith('-01') ? shortDay(d) : String(Number(d.slice(8, 10)));
          return (
            <div key={d} className={`fk-cal-cell fk-win-${w.kind}${matches.length ? ' fk-cell-game' : ''}${past ? ' fk-cell-past' : ''}${free ? ' fk-free' : ''}${out ? ' fk-out' : ''}${d === today ? ' fk-today' : ''}${fifa ? ' fk-fifa' : ''}${hl ? ' fk-hl-window' : ''}`} data-day={d} data-hl={hl || undefined} role="gridcell" title={[free ? `Free ${w.kind === 'mid' ? 'midweek' : 'weekend'} window` : '', fifa?.label ?? ''].filter(Boolean).join('\n') || undefined}>
              <div className="fk-cal-date">
                <DayNumber day={d} className="fk-daynum">{num}</DayNumber>
                {matches.length > 0 && <span className="fk-cal-runs">{matches.map((x) => <RunLabel key={x.id} m={x} team={team} />)}</span>}
                <BigDayLabel day={d} className="fk-bigday-cell" team={team} />
                {fifa && <span className="fk-fifa-dot" aria-label={fifa.label}>FIFA</span>}
              </div>
              <div className="fk-cell-body">{matches.map((x) => <CellMatch key={x.id} m={x} team={team} day={d} oppLine={oppLine} mark={compare?.focus === x.id ? 'focus' : compare?.meet.has(x.id) ? 'meet' : undefined} />)}</div>
            </div>
          );
        })}
      </div></SideHost>
    </section>
  );
}

/** The key under a club's Calendar and List: free windows, FIFA windows, and in the List the midweek / weekend bands. */
export function WindowLegend({ team, today, what }: { team: string; today: string; what: 'calendar' | 'list' }) {
  return (
    <p className="fk-legend" data-capture-exclude="true" data-testid="window-legend">
      {what === 'list' && <><span className="fk-key fk-key-band fk-band-mid" /> midweek Tue–Thu · <span className="fk-key fk-key-band fk-band-wkd" /> weekend Fri–Mon · </>}
      <span className="fk-key fk-key-free" /> free window (no match that midweek Tue–Thu / weekend Fri–Mon) · <span className="fk-key fk-key-fifa">FIFA</span> FIFA window · <span className="fk-bigday fk-key-bigday">Big day</span> a big football day (point at it to see why, click it for that day's games) · <TeamLink id={team} day={today} label="name" /> {what}
    </p>
  );
}
