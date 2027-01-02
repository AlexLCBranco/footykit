// The Champions League page (PLAN.md Phase 4, step 1): the league-phase table of all 36 teams with each team's 8
// matches as squares (calendarkit's Cup squares, with draws and pots), zones, where each position leads, the remaining
// opponents, and the rules it follows (config/ucl.ts). Its own chunk: the day views never download it.
// FK-136 / FK-137: the Europa League's and the Conference League's page too (`comp`): their teams, dates and games per
// team come from the schedule, their rules from config/uefaLeaguePhase.ts (src/data/lpComps.ts); no pots, no past seasons.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { lpSpec, type LpSpec } from '../data/lpComps';
import { dayLabel, kickoffTime, shortDay } from '../data/model';
import { matchUrl } from '../data/snapshot';
import { phaseFromData, positionPath, remaining, UCL, uclBoxWidth, uclTable, zoneOf, type UclSlot, type Zone } from '../data/ucl';
import { finishRange, stakeChips } from '../data/uclStakes';
import { TeamLink } from './Bits';
import { HaMark } from './HaMark';
import { haWords } from '../data/homeAway';
import { useFooty } from './ctx';
import { FotmobCompLine } from './FotmobLink';
import { useLvMark } from './markCtx';
import { rowMarked } from '../data/compContext';
import { ifEndedNow, uclBracketOf, UclKnockout } from './UclKnockout';
import { teamPicture, UclRail, WithRail } from './UclRail';
import './ucl.css';
import { SplitTable } from './SplitTable';

const RESULT = { W: 'Won', D: 'Drew', L: 'Lost' } as const;
/** Stakes chips from the eve of the second-to-last matchday (Alex, 2026-11-15: matchday 7 of 8): earlier the sure bounds
 * rarely settle anything. FK-137: counted from the end, so the Conference League's 6 games get them from matchday 5. */
const STAKES_LEFT = 2;
/** FK-89: the "Can finish" column from 3 matchdays before the end (owner, 2026-12-05: matchday 5 of 8) until the league phase is over. */
const RANGE_LEFT = 3;

/** FK-88: how long the pointer rests on a row before the rail follows it, ms. Without it the rail would change team
 * on every row the pointer crosses on its way from the table to the rail, and its links could never be reached. */
const RAIL_HOVER_MS = 100;

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

/** FK-89: "3rd–19th", in the zone's colour when the whole range is in one zone. */
function CanFinish({ best, worst, zones }: { best: number; worst: number; zones: readonly Zone[] }) {
  const zone = zoneOf(best, zones).id === zoneOf(worst, zones).id ? zoneOf(best, zones) : undefined;
  const text = best === worst ? ord(best) : `${ord(best)}–${ord(worst)}`;
  const where = best === worst ? `Can only finish ${ord(best)}` : `Can still finish anywhere from ${ord(best)} to ${ord(worst)}`;
  const tip = [`${where}.`, zone ? `Whatever happens: ${zone.label.toLowerCase()}.` : '', 'This counts points only, so the real range can be smaller, but never bigger.'].filter(Boolean).join('\n');
  return <span className={`fk-ucl-range${zone ? ` fk-range-${zone.id}` : ''}`} title={tip} data-testid="ucl-range" data-best={best} data-worst={worst}>{text}</span>;
}

/** One match box: the home / away mark in its corner (FK-103), the opponent's three letters (FK-125, the owner: back from
 * FK-96's logos), the score or the date. Its hover names the opponent in full, with its pot and place now (FK-92: the
 * "Left" column that had them is gone). */
function Square({ s, team, today, place }: { s: UclSlot; team: string; today: string; place?: number }) {
  const { model, timeZone, noteMark } = useFooty();
  const opp = model.team(s.opp);
  const day = model.dayOf(s.m);
  const when = `${dayLabel(day)}${s.m.tbd ? '' : `, ${kickoffTime(s.m.t, timeZone)}`}`;
  const where = haWords(s.home);
  const venue = [s.m.v, s.m.city].filter(Boolean).join(', ');
  const tip = [
    s.played ? `${RESULT[s.res!]} ${s.gf}-${s.ga} ${where} ${opp.name}` : `${model.team(team).short} ${where} ${opp.name}`,
    s.pot ? `${opp.name}: pot ${s.pot}${place ? `, ${ord(place)} in the table now` : ''}` : place ? `${opp.name}: ${ord(place)} in the table now` : '',
    when + (venue ? ` · ${venue}` : ''),
    s.m.st === 'ppd' ? 'Postponed' : '',
    'Search the match on Google',
  ].filter(Boolean).join('\n');
  const now = s.m.st === 'in' || (!s.played && day === today);
  return (
    <a className={`fk-usq fk-usq-${s.res ?? 'next'}${now ? ' fk-usq-now' : ''}`} href={matchUrl(s.m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title={tip} data-testid="ucl-square" data-opp={opp.abbr}>
      <span className="fk-usq-opp" data-testid="ucl-square-opp">{opp.abbr}</span>
      <span className="fk-usq-res">{s.played ? `${s.gf}-${s.ga}` : shortDay(day)}</span>
      <HaMark home={s.home} />
      {noteMark?.(s.m, true)}
    </a>
  );
}

/** The Pots tab: the 36 teams in their draw pots, one column per pot. */
function Pots({ today, spec }: { today: string; spec: LpSpec }) {
  return (
    <div className="fk-ucl-pots-tab" data-testid="ucl-pots">
      <div className="fk-ucl-pots">
        {(spec.pots ?? []).map((p) => (
          <section key={p.pot} className="fk-ucl-pot-col" data-testid="ucl-pot" data-pot={p.pot}>
            <h3>Pot {p.pot}</h3>
            {p.teams.map((t) => (
              <div key={t} className="fk-ucl-pot-team" data-testid="ucl-pot-team"><TeamLink id={t} day={today} label="name" logoSize={22} /></div>
            ))}
          </section>
        ))}
      </div>
      <p className="fk-muted">Each team plays two teams of each pot, one at home and one away.</p>
      <p className="fk-ucl-src">Source: <a href={spec.potsSource} target="_blank" rel="noopener noreferrer">Wikipedia, 2026–27 league phase</a></p>
      <FotmobCompLine comp={spec.slug} />
    </div>
  );
}

export type UclTab = 'table' | 'pots';

/** FK-65: the main page's How row switches the tab and opens the simulator and history; the League view's copy passes
 * `onTab` and keeps its own tabs. */
export default function UclPage({ comp = UCL, today, tab: askedTab = 'table', onTab }: { comp?: string; today: string; tab?: UclTab; onTab?: (t: UclTab) => void }) {
  const { model } = useFooty();
  const lvMark = useLvMark();
  const spec = lpSpec(comp);
  const name = model.comp(comp).name;
  // FK-136: only the Champions League has pots
  const tab: UclTab = spec.pots ? askedTab : 'table';
  const table = useMemo(() => uclTable(model.snap, (id) => model.team(id).name, phaseFromData(model.snap, comp)), [model, comp]);
  const zones = spec.zones;
  const path = (pos: number) => positionPath(pos, spec.pairs, spec.outWords);
  // FK-88: one row hover feeds both the lit places (while the pointer is on the #) and the rail's team
  const [over, setOver] = useState<{ pos: number; onPlace: boolean } | null>(null);
  const hover = over?.onPlace ? over.pos : null;
  const related = hover ? new Set(path(hover).related) : undefined;
  // FK-107: a hovered row previews its team in the rail until the pointer leaves the table; a clicked row pins it (it
  // stays until another row is clicked or it is unpinned); "Compare" then puts the next clicked team beside it
  const [preview, setPreview] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [second, setSecond] = useState<string | null>(null);
  const comparing = armed || !!second;
  const railTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(railTimer.current), []);
  const overRow = (pos: number, team: string, e: MouseEvent) => {
    const onPlace = !!(e.target as Element).closest('.fk-rank');
    setOver((o) => (o && o.pos === pos && o.onPlace === onPlace ? o : { pos, onPlace }));
    clearTimeout(railTimer.current);
    if (!comparing) railTimer.current = setTimeout(() => setPreview(team), RAIL_HOVER_MS);
  };
  const leaveTable = () => { setOver(null); clearTimeout(railTimer.current); setPreview(null); };
  const clickRow = (team: string, e: MouseEvent) => {
    // a link or button in the row does its own thing
    if ((e.target as Element).closest('a, button')) return;
    clearTimeout(railTimer.current);
    setPreview(null);
    if (comparing && pinned && team !== pinned) { setSecond(team); setArmed(false); return; }
    setPinned(team); setSecond(null); setArmed(false);
  };
  const unpin = () => { setPinned(null); setSecond(null); setArmed(false); };
  const ranks = new Map(table.rows.map((r) => [r.team, r.rank]));
  const boxW = uclBoxWidth(Math.max(...table.rows.map((r) => remaining(r).length)), table.games);
  const showStakes = !table.complete && table.matchday >= table.games - STAKES_LEFT;
  const showRange = !table.complete && table.matchday >= table.games - RANGE_LEFT;
  const stakes = useMemo(() => new Map(showStakes ? table.rows.map((r) => { const next = remaining(r)[0]; return [r.team, stakeChips(table, r.team, next ? model.team(next.opp).name : undefined)]; }) : []), [table, showStakes, model]);
  // FK-87: the rail, until the real play-off ties exist
  const now = useMemo(() => ifEndedNow(table, uclBracketOf(table, model.snap.matches, spec.pairs)), [table, model, spec]);
  const shown = (!comparing && preview) || pinned;
  const pic = useMemo(() => (shown ? teamPicture(table, now, shown) : undefined), [table, now, shown]);
  const other = useMemo(() => (second && pinned ? teamPicture(table, now, second) : undefined), [table, now, second, pinned]);
  const levelText = table.complete ? 'level on criteria 1–8: decided by cards or club coefficient (not in the data)' : 'level on criteria 1–5 (the rest apply once the league phase is over)';
  return (
    <div className="fk-ucl" data-testid="ucl-page" style={{ '--fk-usq-w': `${boxW}px` } as CSSProperties}>
      <div className="fk-ucl-head">
        <h2 data-testid="ucl-title">{name} <span className="fk-muted">· {tab === 'pots' ? 'pots' : 'league phase'}</span></h2>
        <span className="fk-muted" data-testid="ucl-matchday">{table.complete ? 'final table' : `after matchday ${table.matchday} of ${table.games}`}</span>
        {onTab && spec.pots && <span className="fk-tabs fk-ucl-tabs" role="tablist" aria-label={`${name} page`} data-testid="ucl-tabs">
          {([['table', 'League phase'], ['pots', 'Pots']] as const).map(([t, text]) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={`fk-tab${tab === t ? ' fk-tab-on' : ''}`} data-text={text} onClick={() => onTab?.(t)}>{text}</button>
          ))}
        </span>}
        {tab === 'table' && <span className="fk-ucl-key">
          {zones.map((z) => <span key={z.id} className={`fk-ucl-zone-key fk-zone-${z.id}`}>{z.from}–{z.to} {z.label}</span>)}
        </span>}
      </div>
      {tab === 'pots' ? <Pots today={today} spec={spec} /> : <>
      <WithRail rail={now.length ? <UclRail comp={comp} now={now} today={today} pic={pic} pinned={!!pinned && shown === pinned} armed={armed} other={other} onUnpin={unpin} onCompare={() => setArmed((a) => !a)} onEndCompare={() => { setSecond(null); setArmed(false); }} /> : null}>
      <SplitTable className="fk-table fk-ucl-table" onMouseLeave={leaveTable} testId="ucl-split" head={<tr>
            <th>#</th><th className="fk-tl">Team</th><th title="Points">Pts</th><th className="fk-c-p">P</th><th className="fk-c-wdl">W</th><th className="fk-c-wdl">D</th><th className="fk-c-wdl">L</th><th className="fk-c-goals">GF</th><th className="fk-c-goals">GA</th><th>GD</th>
            <th className="fk-tl fk-c-last5">Last 5</th><th className="fk-tl" title={`Each team's ${table.games} games, first to last. A box with a date is a game still to play. Hover a box to see the other team's ${spec.pots ? 'pot and its ' : ''}place now.`}>Matches</th>
            {showRange && <th className="fk-ucl-range" title="The best and the worst place each team can still end the league phase in (counting points only)" data-testid="ucl-range-head">Can finish</th>}
            {showStakes && <th className="fk-tl fk-ucl-stakes" title="What is settled, and what the next match can settle (points only: a claim holds whatever else happens)">Stakes</th>}
          </tr>} rows={table.rows.map((r, i) => {
            const pos = i + 1;
            const zone = zoneOf(pos, zones);
            const where = path(pos).text;
            const lit = rowMarked(lvMark, r.team);
            const cls = `fk-zone-${zone.id}${zone.to === pos ? ' fk-zone-end' : ''}${hover === pos ? ' fk-ucl-hover' : ''}${related?.has(pos) ? ' fk-ucl-related' : ''}${lit ? ' fk-row-mark' : ''}${now.length && (r.team === pinned || r.team === second) ? ' fk-ucl-pinned' : ''}${now.length ? ' fk-ucl-pickable' : ''}`;
            return (
              <tr key={r.team} className={cls} data-testid="ucl-row" data-team={model.team(r.team).abbr} data-outline={lit || undefined} onMouseOver={(e) => overRow(pos, r.team, e)} onClick={(e) => clickRow(r.team, e)} data-pinned={r.team === pinned || r.team === second || undefined}>
                <td className="fk-rank" title={`${where}${r.level ? `\nShared place: ${levelText}` : ''}`} data-testid="ucl-rank">
                  {r.rank}{r.level && <span className="fk-ucl-eq">=</span>}
                </td>
                <td className="fk-tl fk-ucl-team" title={r.pot ? `${model.team(r.team).name} · pot ${r.pot}` : model.team(r.team).name}>
                  <TeamLink id={r.team} day={today} label="short" />
                </td>
                <td className="fk-pts" data-testid="pts">{r.pts}</td><td className="fk-c-p">{r.p}</td><td className="fk-c-wdl">{r.w}</td><td className="fk-c-wdl">{r.d}</td><td className="fk-c-wdl">{r.l}</td><td className="fk-c-goals">{r.gf}</td><td className="fk-c-goals">{r.ga}</td>
                <td>{r.gd > 0 ? `+${r.gd}` : r.gd < 0 ? `−${-r.gd}` : 0}</td>
                <td className="fk-tl fk-c-last5"><span className="fk-form fk-form-plain" title="Last 5 league-phase results">{Array.from({ length: 5 }, (_, k) => { const x = r.last5[k - (5 - r.last5.length)]; return <span key={k} className={`fk-form-sq${x ? ` fk-form-${x}` : ''}`} />; })}</span></td>
                <td className="fk-tl"><span className="fk-ucl-squares">{r.slots.map((s) => <Square key={s.m.id} s={s} team={r.team} today={today} place={ranks.get(s.opp)} />)}</span></td>
                {showRange && <td className="fk-ucl-range"><CanFinish {...finishRange(table, r.team)} zones={zones} /></td>}
                {showStakes && <td className="fk-tl fk-ucl-stakes">{stakes.get(r.team)!.map((c) => <span key={c.text} className={`fk-stake fk-stake-${c.kind}`} title={c.tip} data-testid="ucl-stake">{c.text}</span>)}</td>}
              </tr>
            );
          })} />
      </WithRail>
      <UclKnockout table={table} today={today} spec={spec} />
      <div className="fk-ucl-rules" data-testid="ucl-rules">
        <section>
          <h3>Where each place leads</h3>
          <p>Hover a place (#) to see its path; the places it can meet light up.</p>
          <ul>
            <li>1st–8th: round of 16, seeded. 9th–24th: knockout play-off, 9th–16th seeded (2nd leg at home). 25th–36th: out, {comp === UCL ? 'no Europa League place' : 'no place in another competition'}.</li>
            <li>Play-offs: {spec.pairs.map((p) => `${ord(p.seeded[0])}/${ord(p.seeded[1])} v ${ord(p.unseeded[0])}/${ord(p.unseeded[1])} → meets ${ord(p.r16[0])}/${ord(p.r16[1])}`).join(' · ')}. Which of the two is drawn.</li>
            <li>No country protection in the knockout phase. Ties: aggregate, then extra time, then penalties (no away goals).</li>
          </ul>
          <p className="fk-ucl-src">Sources: <a href={spec.regs} target="_blank" rel="noopener noreferrer">UEFA regulations 2026/27</a> (Art. 19) · <a href={spec.knockoutSource[1]} target="_blank" rel="noopener noreferrer">Wikipedia</a></p>
        </section>
        <section>
          <h3>Equal on points</h3>
          <ol>{spec.tiebreakers.map((t) => <li key={t}>{t}</li>)}</ol>
          <p>During the league phase the table uses 1–5 and shows teams still level as sharing a place (=); after the last matchday it uses 1–8. Places decided by 9–10 are marked, not guessed.</p>
          <p className="fk-ucl-src">Source: <a href={spec.tiebreakersSource} target="_blank" rel="noopener noreferrer">UEFA regulations 2026/27, Art. 18</a></p>
          <FotmobCompLine comp={comp} />
        </section>
        {!spec.pots && <section data-testid="ucl-missing">
          <h3>Not shown here</h3>
          <ul>
            <li>The draw pots. footykit's data source does not give them, so they are left out.</li>
            <li>Past seasons. There is no free record of them, so this page has no history.</li>
          </ul>
        </section>}
      </div>
      </>}
    </div>
  );
}
