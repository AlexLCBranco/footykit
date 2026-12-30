// FK-145: Leagues › a league › Grid (calendarkit's LeagueGridView): one row per club, A to Z, one column per day for two
// weeks, every match of every competition in its cell, so a club that plays twice a week is seen at once. The weekend
// (Fri to Mon) and midweek (Tue to Thu) windows are faint bands: tiredness is counted in windows here. The whole league
// is on one screen (the rows' height comes from the window's, footy.css).

import { useMemo, type CSSProperties } from 'react';
import { compColor } from '../data/compColors';
import { compLabel } from '../data/compLabel';
import { groundText } from '../data/homeGround';
import { withLive } from '../data/live';
import { addDays, dayLabel, isPlayed, kickoffTime, shortDay, weekdayShort, type Model } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { gridRows } from '../data/schedule';
import { matchUrl, type Match } from '../data/snapshot';
import { windowOf } from '../data/windows';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';
import { HaMark } from './HaMark';
import { GRID_DAYS } from './page';

const scored = (m: Match) => m.hs !== undefined && m.as !== undefined && (isPlayed(m) || m.st === 'in');

/** A cell's hover: when, who (home first), which competition and round, where. */
export function gridTip(m: Match, model: Model, timeZone?: string): string {
  const h = model.team(m.h).name, a = model.team(m.a).name;
  const when = m.st === 'ppd' ? 'Postponed: no new day yet' : m.st === 'in' ? 'Being played now' : isPlayed(m) ? 'Played' : m.tbd ? 'Time not known yet' : kickoffTime(m.t, timeZone);
  return [
    `${dayLabel(model.dayOf(m))} · ${when}`,
    scored(m) ? `${h} ${m.hs} × ${m.as} ${a}` : `${h} × ${a}`,
    compLabel(model.snap, m, model.comp(m.c).name),
    `${groundText(m) ?? 'Stadium not known yet'}${neutralVenue(m) ? ' (neutral ground: nobody plays at home)' : ''}`,
    'Click: look the match up on Google',
  ].join('\n');
}

function GridGame({ m, team }: { m: Match; team: string }) {
  const { model, timeZone, noteMark } = useFooty();
  const home = m.h === team;
  const color = compColor(m.c);
  return (
    <a className={`fk-grid-game${color ? ' fk-grid-cup' : ''}${m.st === 'in' ? ' fk-grid-live' : ''}${m.st === 'ppd' ? ' fk-grid-off' : ''}`} style={color ? { '--fk-cup': color } as CSSProperties : undefined}
      href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title={gridTip(m, model, timeZone)} data-testid="grid-game" data-match={m.id} data-comp={m.c}>
      {!neutralVenue(m) && <HaMark home={home} />}
      <span className="fk-grid-opp">{model.team(home ? m.a : m.h).short.trim()}</span>
      {scored(m) && <b className="fk-grid-score">{home ? `${m.hs}-${m.as}` : `${m.as}-${m.hs}`}</b>}
      {noteMark?.(m, true)}
    </a>
  );
}

export default function LeagueGrid({ league, start, today, onDay }: { league: string; start: string; today: string; /** a day's head clicked: that day in Matches */ onDay: (day: string) => void }) {
  const { model, live } = useFooty();
  const days = useMemo(() => Array.from({ length: GRID_DAYS }, (_, i) => addDays(start, i)), [start]);
  const rows = useMemo(() => gridRows(model, league, start, GRID_DAYS), [model, league, start]);
  // the key names only the cups on screen
  const cups = useMemo(() => [...new Set(rows.flatMap((r) => r.cells.flat().map((m) => m.c)))].filter((c) => compColor(c)).sort((a, b) => model.comp(a).name.localeCompare(model.comp(b).name)), [rows, model]);
  const partial = rows.some((r) => !r.full);
  return (
    <section className="fk-grid" data-testid="league-grid" data-league={league} data-start={start} aria-label={`${model.comp(league).name}: every club by days`} style={{ '--fk-grid-rows': rows.length } as CSSProperties}>
      <table className="fk-grid-table">
        <thead>
          <tr>
            <th scope="col" className="fk-grid-club">Club</th>
            {days.map((d) => (
              <th key={d} scope="col" className={`fk-grid-${windowOf(d).kind}${d === today ? ' fk-grid-today' : ''}`} data-testid="grid-day" data-day={d} data-window={windowOf(d).kind}>
                <button type="button" onClick={() => onDay(d)} title={`Open ${dayLabel(d)} in Matches`}>{weekdayShort(d)} <span className="fk-muted">{shortDay(d)}</span></button>
              </th>
            ))}
            <th scope="col" className="fk-grid-n" title="How many matches the club plays in these two weeks">Matches</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.team} data-testid="grid-row" data-team={model.team(r.team).abbr}>
              <th scope="row" className="fk-grid-club"><TeamLink id={r.team} day={today} label="short" logoSize={18} />{!r.full && <span className="fk-muted" title="Some of this club's cup games may be missing">*</span>}</th>
              {r.cells.map((list, i) => (
                <td key={days[i]} className={`fk-grid-${windowOf(days[i]!).kind}`} data-day={days[i]}>
                  {list.length > 0 && <span className="fk-grid-cell">{withLive(list, live).map((m) => <GridGame key={m.id} m={m} team={r.team} />)}</span>}
                </td>
              ))}
              <td className="fk-grid-n" data-testid="grid-n">{r.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="fk-grid-key" data-testid="grid-key">
        <span><span className="fk-grid-game fk-grid-sample"><HaMark home /></span> at home</span>
        <span><span className="fk-grid-game fk-grid-sample"><HaMark home={false} /></span> away</span>
        <span><span className="fk-grid-game fk-grid-sample" /> {model.comp(league).name}</span>
        {cups.map((c) => <span key={c} data-comp={c}><span className="fk-grid-game fk-grid-sample fk-grid-cup" style={{ '--fk-cup': compColor(c) } as CSSProperties} /> {model.comp(c).name}</span>)}
        <span><span className="fk-grid-swatch fk-grid-wkd" /> weekend (Friday to Monday)</span>
        <span><span className="fk-grid-swatch fk-grid-mid" /> midweek (Tuesday to Thursday)</span>
        <span>Empty: no match that day</span>
      </div>
      {partial && <p className="fk-grid-key" data-testid="grid-partial">* We know all the league games of these clubs. Some of their cup games may be missing here.</p>}
    </section>
  );
}
