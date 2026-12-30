// FK-147: the lit rows of a league table (the table page, the relegation race, the League view's standings): a click on
// a row lights it, another turns it off; "3 picked · Clear" by the title; the box about the lit teams (src/data/picked.ts).
// Which rows are lit is the page's (`Page.lit`, in the address); these parts only draw it and raise changes.

import { useEffect, useMemo, useRef, type MouseEvent } from 'react';
import type { LeagueSlug } from '../../config/season';
import { leagueMatchdays } from '../data/matchdays';
import { dayLabel, isPlayed, kickoffTime, shortDay } from '../data/model';
import { isOff, meetings, nextGames, pickedTable } from '../data/picked';
import { matchUrl, type Match } from '../data/snapshot';
import { ordinal } from '../data/tags';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';

/** The rows a page lights, and what raises a change. */
export interface LitProps {
  lit?: readonly string[];
  onLit?: (teams: string[]) => void;
}

/** Things in a row that a click is for: links, buttons, the numbers that list their games. */
const OWN_CLICK = 'a, button, [role="button"]';
/** Something open over the page: Esc is for it first. */
const OPEN_OVER = '[role="dialog"], [role="menu"], [role="listbox"], [data-testid="selection-bar"]';

/** `members`: the teams the table has; one the address names from elsewhere is left out. */
export function useLitRows({ lit = [], onLit }: LitProps, members: readonly string[]) {
  const teams = lit.filter((t) => members.includes(t));
  const key = teams.join('-');
  // the last choice made here: rows that arrive lit from elsewhere (a place chip, a link) are brought into view, a
  // clicked one never moves the page
  const own = useRef('');
  const change = (next: string[]) => { own.current = next.join('-'); onLit?.(next); };
  const clear = () => change([]);
  const clearRef = useRef(clear);
  useEffect(() => { clearRef.current = clear; });
  useEffect(() => {
    if (key && key !== own.current) document.querySelector('.fk-row-lit')?.scrollIntoView({ block: 'nearest' });
    own.current = key;
  }, [key]);
  const some = teams.length > 0;
  useEffect(() => {
    if (!some) return;
    // before the pop-ups' own listeners, while the one Esc closes is still on the page
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector(OPEN_OVER)) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
      clearRef.current();
    };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [some]);
  const row = (team: string) => {
    const on = teams.includes(team);
    return {
      className: `${onLit ? ' fk-row-pick' : ''}${on ? ' fk-row-lit' : ''}`,
      props: {
        'data-mark': on || undefined,
        title: onLit && (on ? 'Click the row to turn it off' : 'Click the row to light it up'),
        onClick: onLit && ((e: MouseEvent) => {
          if ((e.target as Element).closest(OWN_CLICK)) return;
          change(on ? teams.filter((t) => t !== team) : [...teams, team]);
        }),
      },
    };
  };
  return { teams, clear, row };
}

/** "3 picked · Clear", beside the table's title. */
export function PickedCount({ n, onClear }: { n: number; onClear: () => void }) {
  if (!n) return null;
  return (
    <span className="fk-picked-count" data-testid="picked-count" data-capture-exclude="true">
      {n} picked · <button type="button" className="fk-picked-clear" onClick={onClear} title="Turn off every lit row (Esc)" data-testid="picked-clear">Clear</button>
    </span>
  );
}

const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

function When({ m }: { m: Match }) {
  const { model, timeZone } = useFooty();
  if (isOff(m)) return <span className="fk-picked-day" title="Called off. It has no new day yet.">No day yet</span>;
  const day = model.dayOf(m);
  return <span className="fk-picked-day" title={`${dayLabel(day)}${m.tbd || isPlayed(m) ? '' : `, ${kickoffTime(m.t, timeZone)}`}`}>{shortDay(day)}</span>;
}

function Meeting({ m, today }: { m: Match; today: string }) {
  const { model } = useFooty();
  return (
    <li className="fk-picked-game" data-testid="picked-game" data-match={m.id} data-played={isPlayed(m) || undefined}>
      <When m={m} />
      <span className="fk-picked-home"><TeamLink id={m.h} day={today} label="short" logo="after" logoSize={16} match={m.id} /></span>
      <a className="fk-picked-score" href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title="Search the match on Google">{isPlayed(m) ? `${m.hs} × ${m.as}` : '×'}</a>
      <TeamLink id={m.a} day={today} label="short" logoSize={16} match={m.id} />
    </li>
  );
}

/**
 * The box about the lit teams. `rows` = the table on show (its points and gaps), `when` = which table that is;
 * `places` = the table now (the places of a single team's next opponents, which are always the games really to come).
 */
export function PickedBox({ league, teams, rows, places, when, today }: {
  league: LeagueSlug; teams: readonly string[]; today: string; when: string;
  rows: readonly { team: string; rank: number; pts: number }[]; places: readonly { team: string; rank: number; p: number }[];
}) {
  const { model } = useFooty();
  const { matches } = useMemo(() => leagueMatchdays(model.snap, league), [model, league]);
  const name = (id: string) => model.team(id).short.trim();
  if (!teams.length) return null;
  if (teams.length === 1) {
    const team = teams[0]!;
    const next = nextGames(matches, team);
    const started = places.some((r) => r.p > 0);
    return (
      <section className="fk-picked" data-testid="picked-box" data-teams={1}>
        <h3>{name(team)}: next league games</h3>
        {next.length ? (
          <ul>
            {next.map((m) => {
              const opp = m.h === team ? m.a : m.h;
              const at = started ? places.find((r) => r.team === opp)?.rank : undefined;
              return (
                <li key={m.id} className="fk-picked-next" data-testid="picked-next" data-match={m.id}>
                  <When m={m} />
                  <a className="fk-picked-ha" href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title="Search the match on Google">{m.h === team ? 'at home to' : 'away at'}</a>
                  <TeamLink id={opp} day={today} label="short" logoSize={16} match={m.id} />
                  {at !== undefined && <span className="fk-muted" title={`${name(opp)}'s place in the table now`} data-testid="picked-place">{ordinal(at)}</span>}
                </li>
              );
            })}
          </ul>
        ) : <p className="fk-muted">No games left this season.</p>}
        <p className="fk-muted">Click another row to see the two teams side by side.</p>
      </section>
    );
  }
  const table = pickedTable(rows, teams);
  const { played, toCome } = meetings(matches, teams);
  const [a, b] = table;
  const gap = a!.pts - b!.pts;
  return (
    <section className="fk-picked" data-testid="picked-box" data-teams={teams.length}>
      <h3>Side by side <span className="fk-muted">{when}</span></h3>
      <table className="fk-picked-table" data-testid="picked-table">
        <thead>
          <tr>
            <th>#</th><th className="fk-tl">Team</th><th title="Points">Pts</th>
            {table.map((r) => <th key={r.team} title={`Points more (+) or fewer (−) than ${name(r.team)}`}><TeamLink id={r.team} day={today} label="none" logoSize={16} /></th>)}
          </tr>
        </thead>
        <tbody>
          {table.map((r, i) => (
            <tr key={r.team} data-testid="picked-row" data-team={model.team(r.team).abbr}>
              <td>{r.rank}</td>
              <td className="fk-tl"><TeamLink id={r.team} day={today} label="short" logo="none" /></td>
              <td className="fk-pts">{r.pts}</td>
              {r.gaps.map((g, j) => {
                const other = name(table[j]!.team);
                return i === j
                  ? <td key={table[j]!.team} className="fk-muted">·</td>
                  : <td key={table[j]!.team} className={`fk-picked-gap fk-picked-gap-${g > 0 ? 'up' : g < 0 ? 'down' : 'same'}`} data-testid="picked-gap" title={g ? `${name(r.team)}: ${points(Math.abs(g))} ${g > 0 ? 'more' : 'fewer'} than ${other}` : `${name(r.team)}: the same points as ${other}`}>{signed(g)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fk-muted" data-testid="picked-help">
        Each badge is a team. The number under it says how many points more (+) or fewer (−) the team on that line has.<br />
        {name(a!.team)} {gap ? `has ${points(gap)} more than` : 'has the same points as'} {name(b!.team)}.
      </p>
      <h3>Games between them, played</h3>
      {played.length ? <ul data-testid="picked-played">{played.map((m) => <Meeting key={m.id} m={m} today={today} />)}</ul> : <p className="fk-muted">None yet.</p>}
      <h3>Games between them, still to come</h3>
      {toCome.length ? <ul data-testid="picked-to-come">{toCome.map((m) => <Meeting key={m.id} m={m} today={today} />)}</ul> : <p className="fk-muted">None left.</p>}
    </section>
  );
}
