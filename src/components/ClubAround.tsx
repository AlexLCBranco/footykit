// FK-158 (calendarkit CK-170): pointing at a club's name on a match opens the club's matches around that one: three
// before, this one marked, three after, in every competition, under their weekend or midweek; a midweek or weekend
// without a match is a dashed slot between them. A click on a square opens that match's day. The name's own click stays
// the club's calendar. A name carries data-around="<teamId>|<matchId>" (TeamLink's `match`). No request: the schedule is
// loaded. It opens after a short rest on the name, so a pointer on its way down a list opens nothing.

import { type CSSProperties } from 'react';
import { clubAround } from '../data/clubAround';
import { compColor } from '../data/compColors';
import { withLive } from '../data/live';
import { isPlayed, kickoffTime, opponentOf, resultFor, shortDay, weekdayShort } from '../data/model';
import { neutralVenue } from '../data/neutral';
import type { Match } from '../data/snapshot';
import { windowLabel } from '../data/strip';
import { statusText, TeamLogo } from './Bits';
import type { FootyCtx } from './ctx';
import { useHoverPopup } from './hoverPopup';
import './clubAround.css';

/** How long the pointer rests on a name before its window opens (ms). */
export const AROUND_OPEN_MS = 200;

type Data = Pick<FootyCtx, 'model' | 'live' | 'timeZone'>;

function Square({ m, team, now, ctx, onMatch }: { m: Match; team: string; now: boolean; ctx: Data; onMatch: (m: Match) => void }) {
  const { model, timeZone } = ctx;
  const home = m.h === team;
  const opp = model.team(opponentOf(m, team));
  const day = model.dayOf(m);
  const r = resultFor(m, team);
  const scored = (r || m.st === 'in') && m.hs !== undefined && m.as !== undefined;
  const score = scored ? (home ? `${m.hs}-${m.as}` : `${m.as}-${m.hs}`) : undefined;
  const where = neutralVenue(m) ? 'neutral' : home ? 'home' : 'away';
  const comp = model.comp(m.c);
  const say = r ? `${{ W: 'Won', D: 'Drew', L: 'Lost' }[r]} ${score}` : score ? `Now ${score}` : statusText(m) ?? (m.tbd ? 'No time yet' : kickoffTime(m.t, timeZone));
  return (
    <button type="button" className={`fk-around-sq${r ? ` fk-around-${r}` : ''}`} style={{ '--fk-cup': compColor(m.c) } as CSSProperties} data-testid="around-match" data-match={m.id} data-comp={m.c} data-where={where} aria-current={now || undefined}
      aria-label={`${now ? 'This match: ' : ''}${weekdayShort(day)} ${shortDay(day)}, ${where === 'home' ? 'at home to' : where === 'away' ? 'away at' : 'on neutral ground against'} ${opp.name}, ${comp.name}. ${say}. Click: that day's matches`}
      title={`${comp.name}\nClick: every match of that day`} onClick={() => onMatch(m)}>
      <span className="fk-muted">{weekdayShort(day)} {shortDay(day)}</span>
      <span className="fk-around-opp"><TeamLogo id={opp.id} size={18} />{opp.abbr}</span>
      <span className="fk-muted">{where}</span>
      <b className={isPlayed(m) ? undefined : m.st === 'in' ? 'fk-live' : 'fk-around-time'}>{say}</b>
      <span className="fk-around-comp">{comp.code}</span>
      {now && <span className="fk-around-now">this match</span>}
    </button>
  );
}

/** The window's content; nothing for a match the club does not play (or a club whose schedule is not known in full). */
export function ClubAround({ team, matchId, ctx, onMatch }: { team: string; matchId: string; ctx: Data; onMatch: (m: Match) => void }) {
  const { model, live } = ctx;
  const windows = clubAround(model, team, matchId);
  if (!windows.length) return null;
  return (
    <>
      <div className="fk-around-head"><strong>{model.team(team).name}</strong> <span className="fk-muted">the matches before and after this one</span></div>
      <div className="fk-around" data-testid="around-windows">
        {windows.flatMap((w) => [
          w.free.length > 0 && (
            <span key={`free${w.start}`} className="fk-around-free" data-testid="around-free" data-n={w.free.length} title={`No match: ${w.free.map(windowLabel).join(', ')}`}>
              no match{w.free.length > 1 && <b>× {w.free.length}</b>}
            </span>
          ),
          <div key={w.start} className="fk-around-window" data-testid="around-window" data-window={w.start}>
            <span className="fk-around-kind" title={windowLabel(w)}>{w.kind === 'mid' ? 'Midweek' : 'Weekend'}</span>
            <span className="fk-around-row">{withLive(w.matches, live).map((m) => <Square key={m.id} m={m} team={team} now={m.id === matchId} ctx={ctx} onMatch={onMatch} />)}</span>
          </div>,
        ])}
      </div>
    </>
  );
}

/** The page's one such window: spread `handlers` on the wrapper, render `node` inside it. */
export function useClubAround(ctx: Data, onMatch: (m: Match) => void) {
  return useHoverPopup(
    'data-around',
    (value, close) => {
      const [team, matchId] = value.split('|');
      return <ClubAround team={team!} matchId={matchId!} ctx={ctx} onMatch={(m) => { close(); onMatch(m); }} />;
    },
    // on a Slate card the home club is the first line: its window goes over it, so neither covers the other club
    { className: 'fk-around-pop', label: 'The matches around this one', testId: 'around-popup', delay: AROUND_OPEN_MS, above: (el) => !!el.closest('.fk-card-row[data-side="home"]') },
  );
}
