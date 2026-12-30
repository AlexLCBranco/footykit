// FK-161 (calendarkit CK-100, CK-141): Slate › Spots: the clubs of a day, how rested each one is. At the top the four
// rules, each with its count (a click shows only those clubs), in plain words and with a real club as the example. Under
// them, by kick-off, one card per match with its two clubs; sorted by another column or narrowed to one spot, one card per
// club with its opponent. "Next 7 days" names the clubs day by day. The rules: src/data/spots.ts.

import { useMemo, useState, type ReactNode } from 'react';
import { inFocus } from '../data/focus';
import { groundText } from '../data/homeGround';
import { addDays, dayLabel, isOff } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { slateMatchesOn } from '../data/slateDays';
import type { Match } from '../data/snapshot';
import {
  againstText, exampleText, kmText, PART_WORD, SPOT_FLAGS, SPOT_LABEL, SPOT_RULE, spotCounts, spotExample, spotMatches, spotRows, sortSpots, WEEK_RULE,
  type SpotFlag, type SpotRow, type SpotSort,
} from '../data/spots';
import { nextWindowStart, prevWindowStart, windowEnd, windowOf } from '../data/windows';
import { CompMark, MatchLink, MatchPos, MatchTime, SeriesChip, StripCompIcon, TeamLink } from './Bits';
import { useFooty } from './ctx';
import { FocusMore } from './FocusSwitch';
import { DerbyTag } from './Tags';
import './spots.css';

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const Spot = ({ f }: { f: SpotFlag }) => <span className={`fk-spot-chip fk-spot-${f}`} data-testid={`spot-${f}`}>{SPOT_LABEL[f]}</span>;

export interface SpotsPageProps {
  day: string;
  /** only the clubs with this spot */
  spot?: SpotFlag;
  onSpot: (f: SpotFlag | undefined) => void;
  onDay: (day: string) => void;
  /** opens the match's day on the Slate, the match outlined */
  onMatch: (m: Match) => void;
}

export default function SpotsPage({ day, spot, onSpot, onDay, onMatch }: SpotsPageProps) {
  const { model, focus } = useFooty();
  const rows = useMemo(() => spotRows(model, spotMatches(model, day, focus)), [model, day, focus]);
  const hidden = useMemo(() => (focus ? slateMatchesOn(model, day).filter((m) => !isOff(m) && !inFocus(m.c, focus)).length : 0), [model, day, focus]);
  const counts = spotCounts(rows);
  const [sort, setSort] = useState<{ key: SpotSort; desc: boolean }>({ key: 'time', desc: false });
  const [week, setWeek] = useState(false);
  const byMatch = sort.key === 'time' && !spot;
  const cards = useMemo(() => sortSpots(model, spot ? rows.filter((r) => r.flags.has(spot)) : rows, sort.key, sort.desc, byMatch), [model, rows, spot, sort, byMatch]);
  const sortBy = (key: SpotSort) => setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: key !== 'time' && key !== 'team' }));
  const { start } = windowOf(day);
  const part = (s: string) => cap(PART_WORD[windowOf(s).kind]);
  const columns: [SpotSort | 'opp', string, string][] = [
    ['time', 'Time', 'The time the match starts'],
    ['team', 'Club', 'The club’s name, A to Z'],
    ...(byMatch ? [] : [['opp', 'Plays against', ''] as [SpotSort | 'opp', string, string]]),
    ['before', `${part(prevWindowStart(start))} before`, 'What the club plays just before. Clubs on their 2nd match this week come first'],
    ['after', `${part(nextWindowStart(start))} after`, 'What the club plays just after. Cup matches come first'],
    ['trip', 'Trip', 'How far this stadium is from the last one. The longest trip comes first'],
  ];
  return (
    <section className="fk-spots" aria-label="Spots" data-testid="spots-page" data-day={day} data-spot={spot}>
      <div className="fk-spots-top" data-capture-exclude="true">
        <p>{WEEK_RULE}</p>
        <button type="button" className="fk-tool" aria-pressed={week} data-testid="spots-week" title={week ? 'Back to this day’s clubs' : 'Name the clubs of each day, for 7 days from this one'} onClick={() => setWeek(!week)}>Next 7 days</button>
        <FocusMore n={hidden} noun="match" />
      </div>
      <div className="fk-spots-rules" role="group" aria-label="Show only" data-capture-exclude="true">
        {SPOT_FLAGS.map((f) => {
          const ex = spotExample(model, day, f, focus);
          return (
            <div key={f} className="fk-spots-rule" data-testid={`spot-rule-${f}`}>
              <button type="button" className={`fk-spot-go fk-spot-${f}`} aria-pressed={spot === f} data-testid={`spot-filter-${f}`} data-count={counts[f]} disabled={!week && !counts[f] && spot !== f}
                title={spot === f ? 'Show every club again' : counts[f] || week ? 'Click to see only these clubs' : 'No club on this day'} onClick={() => onSpot(spot === f ? undefined : f)}><b>{counts[f]}</b> {SPOT_LABEL[f]}</button>
              {SPOT_RULE[f].map((s) => <p key={s}>{s}</p>)}
              {ex && <p className="fk-muted fk-spots-example" data-testid="spot-example"><b>Example:</b> {exampleText(model, ex, f)}</p>}
            </div>
          );
        })}
      </div>
      {week ? <Week from={day} spot={spot} onDay={(d) => { setWeek(false); onDay(d); }} /> : !cards.length ? (
        <p className="fk-empty" data-testid="spots-empty">{rows.length ? 'No club has this on this day. Click the lit button to see every club.' : 'No matches on this day.'}</p>
      ) : (
        <div role="table" aria-label="The clubs of this day" className={`fk-spots-table${byMatch ? '' : ' fk-spots-single'}`} data-testid="spots-table" data-by-match={byMatch || undefined}>
          <div role="row" className="fk-spots-head">
            {columns.map(([key, label, tip]) => (
              <span key={key} role="columnheader" aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
                {key === 'opp' ? label : <button type="button" className="fk-spots-sort" title={`${tip}.\nClick to sort.`} data-testid={`spots-sort-${key}`} onClick={() => sortBy(key)}>{label}{sort.key === key && <span aria-hidden="true">{sort.desc ? ' ▾' : ' ▴'}</span>}</button>}
              </span>
            ))}
          </div>
          {cards.map((card) => <Card key={byMatch ? card[0]!.m.id : `${card[0]!.m.id}|${card[0]!.team}`} rows={card} day={day} byMatch={byMatch} onMatch={onMatch} />)}
        </div>
      )}
    </section>
  );
}

function Card({ rows, day, byMatch, onMatch }: { rows: SpotRow[]; day: string; byMatch: boolean; onMatch: (m: Match) => void }) {
  const { model, noteMark } = useFooty();
  const m = rows[0]!.m;
  const neutral = neutralVenue(m);
  return (
    <div role="rowgroup" className="fk-spots-card" data-testid="spots-card" data-game-id={m.id}>
      <div className="fk-spots-rail">
        <button type="button" className="fk-spots-time" data-testid="spots-time" title="Open this match on the Slate" onClick={() => onMatch(m)}><MatchTime m={m} /></button>
        <span className="fk-spots-marks">
          <CompMark m={m} to="page" />
          <MatchLink m={m} />
          {byMatch && <><SeriesChip m={m} /><DerbyTag m={m} /></>}
          {neutral && <span className="fk-neutral-tag" title={`Neutral ground: neither team plays at home here (${neutral.why})`}>N</span>}
          {noteMark?.(m)}
        </span>
      </div>
      <div className="fk-spots-rows">
        {rows.map((r) => (
          <div key={r.team} role="row" className="fk-spots-row" data-testid="spots-row" data-team={r.team} data-spots={[...r.flags].join(' ')}>
            <span role="cell" className="fk-spots-club"><TeamLink id={r.team} day={day} label="short" logoSize={28} match={m.id} /><MatchPos m={m} id={r.team} /></span>
            {!byMatch && <span role="cell">{againstText(model, m, r.team)}</span>}
            <span role="cell" className="fk-spots-cell"><Before r={r} /></span>
            <span role="cell" className="fk-spots-cell"><After r={r} /></span>
            <span role="cell" className="fk-spots-cell"><Trip r={r} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}

const Quiet = ({ children, title }: { children: ReactNode; title?: string }) => <span className="fk-muted" title={title}>{children}</span>;
const UNKNOWN = <Quiet title="FootyKit does not have all of this team’s matches">not known</Quiet>;

/** "Wed, Nov 18 · (cup's badge) Bayern (away)" */
function Other({ m, team }: { m: Match; team: string }) {
  const { model } = useFooty();
  return <span className="fk-spots-other" title={`${model.comp(m.c).name}: ${model.team(m.h).name} × ${model.team(m.a).name}`}>{dayLabel(model.dayOf(m))} <StripCompIcon slug={m.c} /> {againstText(model, m, team)}</span>;
}

function Before({ r }: { r: SpotRow }) {
  if (r.before) return <><Spot f="second" /><Other m={r.before} team={r.team} /></>;
  if (r.prev.state === 'free') return (
    <>
      <Spot f="rested" /><span>no match</span>
      {r.fifa && <span className="fk-chip fk-fifa-chip" data-testid="spot-fifa" title={'Days when players leave their clubs to play for their countries.\nSo some of this club’s players may have played.'}>FIFA</span>}
    </>
  );
  return r.prev.state === 'before' ? <Quiet>none: the season starts here</Quiet> : UNKNOWN;
}

function After({ r }: { r: SpotRow }) {
  if (r.cup) return <><Spot f="cup" /><Other m={r.cup} team={r.team} /></>;
  if (r.next.state === 'played') return <Other m={r.next.matches[0]!} team={r.team} />;
  return r.next.state === 'free' ? <span>no match</span> : r.next.state === 'unscheduled' ? <Quiet>no date yet</Quiet> : UNKNOWN;
}

function Trip({ r }: { r: SpotRow }) {
  if (r.stayedHome) return <Quiet title="It rested, and it plays in its own stadium">none: it was home</Quiet>;
  if (!r.trip) return r.prev.state === 'before' ? <Quiet>none: the season starts here</Quiet> : UNKNOWN;
  const { from, km } = r.trip;
  return (
    <>
      {r.flags.has('trip') && <Spot f="trip" />}
      <span title={`From ${groundText(from) ?? from.city ?? '?'}\nto ${groundText(r.m) ?? r.m.city ?? '?'}\nin a straight line`}>{km ? kmText(km) : 'same stadium'}</span>
    </>
  );
}

/** "Next 7 days": each day's clubs by spot (or only `spot`'s); a day's name opens that day. */
function Week({ from, spot, onDay }: { from: string; spot?: SpotFlag; onDay: (day: string) => void }) {
  const { model, focus } = useFooty();
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((day) => ({ day, rows: spotRows(model, spotMatches(model, day, focus)) })), [model, from, focus]);
  return (
    <ol className="fk-spots-week" data-testid="spots-week-list">
      {days.map(({ day, rows }) => {
        const { kind, start } = windowOf(day);
        const lines = (spot ? [spot] : SPOT_FLAGS).map((f) => ({ f, clubs: rows.filter((r) => r.flags.has(f)) })).filter((x) => x.clubs.length);
        return (
          <li key={day} data-day={day} data-testid="spots-week-day">
            <span className="fk-spots-week-name"><button type="button" title="Open this day" onClick={() => onDay(day)}>{dayLabel(day)}</button><small className="fk-muted" title={`${dayLabel(start)} to ${dayLabel(windowEnd(start))}`}>{PART_WORD[kind]}</small></span>
            <div>
              {!rows.length ? <Quiet>no matches</Quiet> : !lines.length ? <Quiet>no club has this</Quiet> : lines.map(({ f, clubs }) => (
                <p key={f}><Spot f={f} /> {clubs.map((r) => <TeamLink key={r.team} id={r.team} day={day} label="short" logoSize={16} match={r.m.id} />)}</p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
