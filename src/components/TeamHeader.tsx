// The header above a club's Calendar and List (FK-23, calendarkit's TeamHeader.tsx / team-header.css): its logo on a
// 48 px light disc, its full name, and the period on show at the right. Part of the page (so a whole-view copy has it,
// as calendarkit's copies do), not of the fixed bar. FK-85 (calendarkit CK-38 / CK-28): the club's domestic league
// place and its record in that league, on the same line (the header keeps its height): the place opens the league's
// table with the club's row outlined, the record opens the club's List.

import { useEffect, useState } from 'react';
import { fotmobClub } from '../../config/fotmob';
import { teamLogoUrl } from '../address';
import { monthLabel } from '../data/model';
import { leaguePosition } from '../data/position';
import { ordinal } from '../data/tags';
import { useFooty } from './ctx';
import { ClubPicker } from './ClubPicker';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const md = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`;

/** calendarkit's fmtRange: "Nov 15 – 21, 2026", "Nov 29 – Dec 5, 2026", "Dec 27, 2026 – Jan 2, 2027". */
export function fmtRange(from: string, to: string): string {
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${md(from)}, ${from.slice(0, 4)} – ${md(to)}, ${to.slice(0, 4)}`;
  const end = from.slice(0, 7) === to.slice(0, 7) ? String(Number(to.slice(8))) : md(to);
  return `${md(from)} – ${end}, ${to.slice(0, 4)}`;
}

/** calendarkit's fmtMonthSpan: "November 2026", "October – November 2026", "December 2026 – January 2027". */
export function fmtMonthSpan(from: string, to: string): string {
  if (from === to) return monthLabel(from);
  const [a, b] = [monthLabel(from), monthLabel(to)];
  return from.slice(0, 4) === to.slice(0, 4) ? `${a.replace(/ \d{4}$/, '')} – ${b}` : `${a} – ${b}`;
}

/** FK-130: "Compare with…": a club box; the club picked opens beside this one. */
function CompareWith({ team, onCompare }: { team: string; onCompare: (other: string) => void }) {
  const { compareAsk, onCompareAsked } = useFooty();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (compareAsk === team) { setOpen(true); onCompareAsked?.(); } }, [compareAsk, onCompareAsked, team]);
  return (
    <span className="fk-compare" data-capture-exclude="true">
      {open
        ? <span onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false); }}><ClubPicker compareWith={team} autoFocus onPick={(id) => { setOpen(false); if (id) onCompare(id); }} /></span>
        : <button type="button" className="fk-team-header-chip" data-testid="compare-with" onClick={() => setOpen(true)} title="See this club's matches next to another club's, day by day">Compare with…</button>}
    </span>
  );
}

export function TeamHeader({ team, period, compare = true }: { team: string; period: string; /** FK-130: the "Compare with…" box */ compare?: boolean }) {
  const { model, onLeagueTable, onTeamList, onCompare } = useFooty();
  const [failed, setFailed] = useState(false);
  const p = leaguePosition(model, team);
  const name = model.team(team).name;
  const league = p && model.comp(p.league).name;
  const fotmob = fotmobClub(team); // FK-168
  return (
    <div className="fk-team-header" data-testid="team-header">
      <span className="fk-logo-backing" aria-hidden="true">
        {!failed && <img src={teamLogoUrl(team)} alt="" width={48} height={48} onError={() => setFailed(true)} />}
      </span>
      <h2 data-rc-team={team} className="fk-team-header-name" data-testid="team-header-name">{name}</h2>
      {p && (
        <span className="fk-team-header-league">
          <button type="button" className="fk-team-header-chip" data-testid="team-header-place" onClick={() => onLeagueTable?.(p.league, team)}
            title={`${name} are ${ordinal(p.rank)} of ${p.teams} in the ${league} now.
Click: see the ${league} table.`}>
            {ordinal(p.rank)} in the {league}
          </button>
          <button type="button" className="fk-team-header-chip" data-testid="team-header-record" onClick={() => onTeamList?.(team)}
            title={`In the ${league}: won ${p.w}, drew ${p.d}, lost ${p.l}.
Click: see all of ${name}'s matches in a list.`}>
            {p.w}-{p.d}-{p.l}<span className="fk-team-header-key"> won-drew-lost</span>
          </button>
        </span>
      )}
      {fotmob && <a className="fk-team-header-chip" href={fotmob} target="_blank" rel="noopener noreferrer" data-testid="team-fotmob" data-capture-exclude="true"
        title="FotMob: this club's squad, form and next match, with the predicted lineup.">FotMob ↗</a>}
      {compare && onCompare && <CompareWith team={team} onCompare={(other) => onCompare(team, other, '')} />}
      <span className="fk-team-period" data-testid="team-period">{period}</span>
    </div>
  );
}
