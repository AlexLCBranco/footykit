// FK-130 (calendarkit CK-62 / CK-63): two clubs' schedules side by side, a month at a time, to see what each has before
// they meet. Calendar: the two club calendars next to each other, the weeks on the same rows. List: one row per day of
// the month, the left club's day, the date, the right club's day, so a date reads across the page. Both: the matches
// between the two are outlined on both sides (the one the view was opened from lit brighter), rest days, free windows
// and FIFA windows stay, and the midweek / weekend windows (FK-13) colour the List's rows.

import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { compColor } from '../data/compColors';
import { teamEvents, teamFifaOn } from '../data/eventFor';
import { addDays, addMonths, dayLabel, isPlayed, monthLabel, opponentOf, resultFor, type Model } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { withLive } from '../data/live';
import type { Match } from '../data/snapshot';
import { isFreeWindowDay, windowOf } from '../data/windows';
import { restPlace } from '../data/zoom';
import { CompMark, LeaguePos, MatchTime, TeamLink, TeamLogo } from './Bits';
import { useFooty } from './ctx';
import { SideHost } from './SideArrows';
import { TeamCalendar } from './TeamCalendar';

/** The matches between clubs `a` and `b` in the data (either one at home). */
export function meetingsOf(model: Model, a: string, b: string): Set<string> {
  return new Set((model.byTeam.get(a) ?? []).filter((m) => opponentOf(m, a) === b).map((m) => m.id));
}

/** Every day of `month` ("YYYY-MM"), in order. */
export function monthDays(month: string): string[] {
  const out: string[] = [];
  const end = `${addMonths(month, 1)}-01`;
  for (let d = `${month}-01`; d < end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function CompareView({ a, b, mode, month, week, today, focus, side, onSwap, onStop }: { a: string; b: string; mode: 'cal' | 'list'; month: string; week: string; today: string; focus?: string; side?: ReactNode; onSwap: () => void; onStop: () => void }) {
  const { model } = useFooty();
  const meet = useMemo(() => meetingsOf(model, a, b), [model, a, b]);
  const compare = { meet, focus };
  const name = (id: string) => model.team(id).short || model.team(id).name;
  return (
    <section className="fk-compare-view" data-testid="compare-view" data-mode={mode} data-left={a} data-right={b} data-month={month}>
      <div className="fk-compare-head">
        <span className="fk-compare-title" data-testid="compare-title">
          <TeamLogo id={a} size={22} /> {name(a)} <span className="fk-muted">and</span> {name(b)} <TeamLogo id={b} size={22} />
          <span className="fk-muted"> · {monthLabel(month)}</span>
        </span>
        <span className="fk-compare-key fk-muted">Their matches against each other have a <span className="fk-vs-key">bright outline</span> on both sides.</span>
        <span className="fk-compare-btns" data-capture-exclude="true">
          <button type="button" className="fk-btn" data-testid="compare-swap" onClick={onSwap} title="Put the right club on the left">⇄ Swap sides</button>
          <button type="button" className="fk-btn" data-testid="compare-stop" onClick={onStop} title={`Show ${name(a)} alone again`}>× Only {name(a)}</button>
        </span>
      </div>
      {mode === 'cal' ? (
        <SideHost side={side}>
          <div className="fk-compare-cols">
            {[a, b].map((t, i) => (
              <div key={t} className="fk-compare-side" data-testid="compare-side" data-side={i ? 'right' : 'left'} data-team={t}>
                <TeamCalendar team={t} span="month" week={week} month={month} today={today} compare={compare} />
              </div>
            ))}
          </div>
        </SideHost>
      ) : (
        <CompareList a={a} b={b} month={month} today={today} meet={meet} focus={focus} />
      )}
    </section>
  );
}

/** One club's day in the List: its match(es) on one line each, or why there is none. */
function SideDay({ team, day, matches, meet, focus }: { team: string; day: string; matches: Match[]; meet: ReadonlySet<string>; focus?: string }) {
  const { model, noteMark } = useFooty();
  if (!matches.length) {
    const rest = restPlace(model, team, day);
    return <span className="fk-vs-none">{rest ? 'Rest' : 'No match'}</span>;
  }
  return (
    <>
      {matches.map((m) => {
        const opp = opponentOf(m, team);
        const home = m.h === team;
        const r = resultFor(m, team);
        const mark = focus === m.id ? 'focus' : meet.has(m.id) ? 'meet' : undefined;
        const mine = home ? m.hs : m.as, theirs = home ? m.as : m.hs;
        return (
          <span key={m.id} className={`fk-vs-match${r ? ` fk-res-${r}` : ''}${mark ? ` fk-vs-${mark}` : ''}`} data-game-id={m.id} data-vs={mark}
            style={{ '--fk-zoom-comp': compColor(m.c) ?? 'var(--fk-border)' } as CSSProperties}>
            {isPlayed(m) && mine !== undefined && theirs !== undefined
              ? <span className="fk-vs-score" title={r === 'W' ? 'Won' : r === 'L' ? 'Lost' : 'Draw'}>{r} {mine}-{theirs}</span>
              : <MatchTime m={m} />}
            <span className="fk-vs-ha" title={neutralVenue(m) ? 'Neutral ground: neither club is at home' : home ? 'At home' : 'Away'}>{neutralVenue(m) ? 'v' : home ? 'vs' : '@'}</span>
            <TeamLink id={opp} day={day} label="short" logoSize={16} match={m.id} />
            <LeaguePos id={opp} />
            <CompMark m={m} />
            {noteMark?.(m)}
          </span>
        );
      })}
    </>
  );
}

function CompareList({ a, b, month, today, meet, focus }: { a: string; b: string; month: string; today: string; meet: ReadonlySet<string>; focus?: string }) {
  const { model, live } = useFooty();
  const days = monthDays(month);
  const byDay = (t: string) => {
    const out = new Map<string, Match[]>();
    for (const m of withLive(model.byTeam.get(t) ?? [], live)) {
      const d = model.dayOf(m);
      out.set(d, [...(out.get(d) ?? []), m]);
    }
    return out;
  };
  const sides = [a, b].map((t) => ({ t, days: byDay(t), events: teamEvents(model, t) }));
  return (
    <div className="fk-vs-list" data-testid="compare-list">
      <div className="fk-vs-row fk-vs-headrow">
        {sides.map(({ t }, i) => (
          <span key={t} className={`fk-vs-headcell fk-vs-${i ? 'right' : 'left'}`} data-testid="compare-side" data-side={i ? 'right' : 'left'} data-team={t}>
            <TeamLogo id={t} size={20} /> {model.team(t).name}
          </span>
        )).flatMap((x, i) => (i === 0 ? [x, <span key="date" className="fk-vs-date fk-muted">Day</span>] : [x]))}
      </div>
      {days.map((d) => {
        const w = windowOf(d);
        const cells = sides.map(({ t, days: dd, events }, i) => {
          const ms = dd.get(d) ?? [];
          const free = !ms.length && isFreeWindowDay(model, t, d);
          const fifa = teamFifaOn(events, d);
          return (
            <span key={t} className={`fk-vs-cell fk-vs-${i ? 'right' : 'left'}${free ? ' fk-free' : ''}${ms.length ? ' fk-vs-plays' : ''}`} data-testid="vs-cell" data-side={i ? 'right' : 'left'} data-team={t} data-rest={ms.length ? undefined : 'true'}
              title={[free ? `Free ${w.kind === 'mid' ? 'midweek' : 'weekend'} window: no match in it` : '', fifa?.label ?? ''].filter(Boolean).join('\n') || undefined}>
              <SideDay team={t} day={d} matches={ms} meet={meet} focus={focus} />
            </span>
          );
        });
        return (
          <div key={d} className={`fk-vs-row fk-band-${w.kind}${d === today ? ' fk-is-today' : ''}`} data-testid="vs-row" data-day={d} data-window={w.kind} aria-current={d === today ? 'date' : undefined}>
            {cells[0]}
            <span className="fk-vs-date" data-testid="vs-date">{dayLabel(d)}{d === today && <span className="fk-today-pill">Today</span>}</span>
            {cells[1]}
          </div>
        );
      })}
      <p className="fk-legend" data-capture-exclude="true">
        <span className="fk-key fk-key-band fk-band-mid" /> midweek Tue–Thu · <span className="fk-key fk-key-band fk-band-wkd" /> weekend Fri–Mon · <span className="fk-key fk-key-free" /> free window (no match that midweek / weekend) · W / D / L = won / drew / lost, the club's goals first · vs = at home, @ = away
      </p>
    </div>
  );
}
