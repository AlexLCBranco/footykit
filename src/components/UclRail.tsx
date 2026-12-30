// FK-87: "if the league phase ended now" in a rail to the right of the UCL table, kept in view while the 36 rows
// scroll. Only a copy of what the knockout section under the table shows (ifEndedNow, one source): nothing lives only
// here. It shows only where the whole table (every column it has now) and the rail fit side by side; the table's own
// width and its split into columns (SplitTable) come first, so the rail sits in an absolutely placed column that takes
// no room from them, and is left out when the room beside them is too small.
// FK-107 (owner's layout "Team first"): the column starts right after the tables and takes all the room left; with no
// team pinned it draws the "if it ended now" bracket; a clicked row pins its team (a points bar, games left, path), and
// "Compare" puts a second team beside it.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { shortDay } from '../data/model';
import { matchUrl } from '../data/snapshot';
import { remaining, UCL, type UclRow, type UclSlot, type UclTable } from '../data/ucl';
import { loadPastCuts, type PastCut } from '../data/uclPast';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';
import type { ifEndedNow } from './UclKnockout';

type Now = ReturnType<typeof ifEndedNow>;

/** FK-88: one team's picture for the rail, as the table stands. Pure, for the tests. */
export interface TeamPicture {
  row: UclRow;
  place: number;
  /** top8: waits in the round of 16; seeded / unseeded: plays a play-off; out: 25th or lower */
  role: 'top8' | 'seeded' | 'unseeded' | 'out';
  /** the play-off section the team is in or waits for (none when out) */
  section?: Now[number];
  /** out: the team in 24th place and how many points it is ahead (0 = same points, lower on the tie rules) */
  cut?: { team: string; pts: number; gap: number };
  /** its league-phase games left, in date order, each with the opponent's row and place now */
  left: { slot: UclSlot; opp: UclRow; place: number }[];
  /** FK-107: the most points it can still end on: its points now and 3 for each game left */
  max: number;
}

export function teamPicture(table: UclTable, now: Now, team: string): TeamPicture | undefined {
  const i = table.rows.findIndex((r) => r.team === team);
  if (i < 0) return undefined;
  const row = table.rows[i]!;
  const place = i + 1;
  const section = now.find((s) => [...s.places.seeded, ...s.places.unseeded, ...s.places.r16].includes(place));
  const role = !section ? 'out' : section.places.r16.includes(place) ? 'top8' : section.places.seeded.includes(place) ? 'seeded' : 'unseeded';
  const last = table.rows[23];
  const games = remaining(row);
  const left = games.flatMap((slot) => {
    const k = table.rows.findIndex((r) => r.team === slot.opp);
    return k < 0 ? [] : [{ slot, opp: table.rows[k]!, place: k + 1 }];
  });
  return { row, place, role, section, cut: role === 'out' && last ? { team: last.team, pts: last.pts, gap: last.pts - row.pts } : undefined, left, max: row.pts + 3 * games.length };
}

/** The rail's least width and its gap to the table, px: it takes all the free room right of the tables. */
export const RAIL_W = 360;
export const RAIL_GAP = 20;

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

/** Pure, for the tests: is there room for the rail beside tables that are `tablesW` wide in a holder `holderW` wide? */
export function railFits(holderW: number, tablesW: number): boolean {
  return holderW - tablesW >= RAIL_GAP + RAIL_W;
}

/** Pure, for the tests (FK-107): where the rail column goes, from the holder's left edge: right after the tables, to
 * the holder's right edge. Nothing when it does not fit. */
export function railBox(holderW: number, tablesW: number): { left: number; width: number } | undefined {
  if (!railFits(holderW, tablesW)) return undefined;
  const left = Math.ceil(tablesW + RAIL_GAP);
  return { left, width: Math.floor(holderW - left) };
}

/** Holds the table and, when it fits, the rail beside it. */
export function WithRail({ rail, children }: { rail: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // the rail column's place, none when it doesn't fit
  const [box, setBox] = useState<{ left: number; width: number } | undefined>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !rail) return;
    const check = () => {
      const split = el.querySelector<HTMLElement>('.fk-split');
      const tables = split ? [...split.querySelectorAll('table')] : [];
      if (!split || !tables.length) return;
      // the tables' right edge, not the split box's (it spans the whole width)
      const right = Math.max(...tables.map((t) => t.getBoundingClientRect().right));
      const b = el.getBoundingClientRect();
      // only the tables and the holder: never anything the rail itself changes (the page's scroll width once made it
      // show, widen the page, hide, and show again, a loop that blanked the page). Tables wider than the holder fail here.
      const next = railBox(b.width, right - b.left);
      setBox((o) => (o?.left === next?.left && o?.width === next?.width ? o : next));
    };
    check();
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(check);
    ro?.observe(el);
    el.querySelectorAll('table').forEach((t) => ro?.observe(t));
    window.addEventListener('resize', check);
    return () => { ro?.disconnect(); window.removeEventListener('resize', check); };
  });
  return (
    <div ref={ref} className="fk-ucl-body">
      {children}
      {rail && box && <div className="fk-ucl-rail-col" style={{ left: box.left, width: box.width }}>{rail}</div>}
    </div>
  );
}

/** FK-90: the points 8th and 24th place ended each past league phase on, at the bottom of the rail. Nothing until the
 * History data has arrived, and nothing at all when no past season can be rebuilt from it. */
export function PastCuts({ cuts }: { cuts: PastCut[] }) {
  const { onHistory } = useFooty();
  if (!cuts.length) return null;
  return (
    <section className="fk-rail-sec fk-rail-past" data-testid="ucl-rail-past">
      <div className="fk-rail-label">Past seasons</div>
      <div className="fk-muted">8th place is the last one that goes straight to the round of 16. 24th place is the last one that goes on at all. These are the points (pts) they finished with.</div>
      {cuts.map((c) => {
        const text = <><b>{c.label}</b> <span data-testid="ucl-past-8th">8th ended on {c.eighth} pts</span> · <span data-testid="ucl-past-24th">24th ended on {c.twentyFourth} pts</span></>;
        return onHistory
          ? <button key={c.year} type="button" className="fk-rail-past-line" data-testid="ucl-past-line" data-year={c.year} title={`Open the ${c.label} season in History`} onClick={() => onHistory(UCL, c.year)}>{text}</button>
          : <div key={c.year} className="fk-rail-past-line" data-testid="ucl-past-line" data-year={c.year}>{text}</div>;
      })}
    </section>
  );
}

/** FK-136: only the Champions League has past seasons in History; the others load nothing. */
function usePastCuts(comp: string): PastCut[] {
  const [cuts, setCuts] = useState<PastCut[]>([]);
  useEffect(() => {
    if (comp !== UCL) return;
    let alive = true;
    void loadPastCuts().then((c) => { if (alive) setCuts(c); });
    return () => { alive = false; };
  }, [comp]);
  return cuts;
}

const RESULT_WORD = { W: 'won', D: 'drew', L: 'lost' } as const;
const pts = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;

function RailTeam({ id, at, seeded, today }: { id: string; at: number; seeded?: boolean; today: string }) {
  return (
    <span className="fk-rail-team">
      <span className="fk-rail-pos">{at}</span>
      <TeamLink id={id} day={today} label="short" logoSize={16} />
      {seeded && <span className="fk-rail-seed" title="Seeded: plays the second game at home">S</span>}
    </span>
  );
}

/** FK-107: the points it has, the most it can still reach, and where 8th and 24th ended last season, as one bar. */
export function PointsBar({ pic, last }: { pic: TeamPicture; last?: PastCut }) {
  const { model } = useFooty();
  const { row, max, left } = pic;
  const name = model.team(row.team).short;
  // the most points a league phase gives (3 for a win in each game: 24 in 8, the Conference League's 18 in 6): the bar's full length
  const MOST = 3 * row.slots.length;
  const pct = (n: number) => `${(Math.min(n, MOST) / MOST) * 100}%`;
  const games = left.length;
  return (
    <section className="fk-rail-sec" data-testid="ucl-rail-bar" data-now={row.pts} data-max={max}>
      <div className="fk-rail-label">Points</div>
      <div className="fk-ptsbar" role="img" aria-label={`${name}: ${pts(row.pts)} now, ${pts(max)} at most`}>
        <div className="fk-ptsbar-now" style={{ width: pct(row.pts) }} title={`${pts(row.pts)} now`} />
        <div className="fk-ptsbar-can" style={{ left: pct(row.pts), width: `calc(${pct(max)} - ${pct(row.pts)})` }} title={`It can still reach ${pts(max)}`} />
        {last && ([['8th', last.eighth], ['24th', last.twentyFourth]] as const).map(([at, n]) => (
          <span key={at} className="fk-ptsbar-mark" style={{ left: pct(n) }} data-testid="ucl-bar-mark" data-place={at} data-pts={n} title={`${last.label}: ${at} place ended on ${pts(n)}`}>
            <span className="fk-ptsbar-mark-label">{at}</span>
          </span>
        ))}
      </div>
      <div className="fk-ptsbar-scale fk-muted"><span>0</span><span>{MOST}</span></div>
      <p className="fk-rail-line" data-testid="ucl-bar-text">
        Bright part: the {pts(row.pts)} it has now. {games
          ? <>Dim part: the most it can still reach, {pts(max)} (3 points for each of its {games} {games === 1 ? 'game' : 'games'} left).</>
          : <>It has played all {row.slots.length} games, so it ends on {pts(row.pts)}.</>}
      </p>
      {last && <p className="fk-rail-line fk-muted" data-testid="ucl-bar-last">
        Lines: where 8th place ({last.eighth}) and 24th place ({last.twentyFourth}) ended last season ({last.label}).
        {max < last.twentyFourth ? ' Even winning every game left, it would end below last season\'s 24th.' : row.pts >= last.eighth ? ' It already has as many points as last season\'s 8th ended on.' : ''}
      </p>}
    </section>
  );
}

/** FK-88: one team's picture: its place in plain words, the bar (FK-107), who it would face, and its games left. */
function TeamBody({ pic, today, last }: { pic: TeamPicture; today: string; last?: PastCut }) {
  const { model } = useFooty();
  const { row, place, role, section: s, cut } = pic;
  const where = role === 'top8' ? 'If the league phase ended now, it would go straight to the round of 16.'
    : role === 'seeded' ? 'If the league phase ended now, it would play a play-off: two games, the second one at home.'
      : role === 'unseeded' ? 'If the league phase ended now, it would play a play-off: two games, the first one at home.'
        : 'Out as it stands: only the first 24 teams go on.';
  return (
    <>
      <p className="fk-rail-line" data-testid="ucl-rail-place">{ord(place)} now, with {pts(row.pts)}. {where}</p>
      {cut && <p className="fk-rail-line" data-testid="ucl-rail-gap" data-gap={cut.gap}>
        {cut.gap > 0 ? `It is ${pts(cut.gap)} behind 24th place` : 'It has the same points as 24th place, but is lower in the table'} ({model.team(cut.team).short}, {pts(cut.pts)}).
      </p>}
      <PointsBar pic={pic} last={last} />
      {s && (role === 'seeded' || role === 'unseeded') && (() => {
        const opp = role === 'seeded' ? 'unseeded' : 'seeded';
        return (
          <section className="fk-rail-sec">
            <div className="fk-rail-label">In the play-off it would play</div>
            <div className="fk-rail-pair" data-testid="ucl-rail-opp"><RailTeam id={s[opp][0]} at={s.places[opp][0]} seeded={opp === 'seeded'} today={today} /><span className="fk-muted">or</span><RailTeam id={s[opp][1]} at={s.places[opp][1]} seeded={opp === 'seeded'} today={today} /></div>
            <div className="fk-muted">A draw picks which of the two.</div>
            <div className="fk-rail-label">If it wins, in the round of 16 it meets</div>
            <div className="fk-rail-pair" data-testid="ucl-rail-r16"><RailTeam id={s.r16[0]} at={s.places.r16[0]} today={today} /><span className="fk-muted">or</span><RailTeam id={s.r16[1]} at={s.places.r16[1]} today={today} /></div>
          </section>
        );
      })()}
      {s && role === 'top8' && (
        <section className="fk-rail-sec">
          <div className="fk-rail-label">In the round of 16 it would meet the winner of one of these two play-offs</div>
          {[0, 1].map((i) => (
            <div key={i} className="fk-rail-pair" data-testid="ucl-rail-pair">
              <RailTeam id={s.seeded[i]!} at={s.places.seeded[i]!} seeded today={today} />
              <span className="fk-muted">v</span>
              <span className="fk-rail-or"><RailTeam id={s.unseeded[0]} at={s.places.unseeded[0]} today={today} /><span className="fk-muted">or</span><RailTeam id={s.unseeded[1]} at={s.places.unseeded[1]} today={today} /></span>
            </div>
          ))}
          <div className="fk-muted">A draw picks which. S = plays the second game at home.</div>
        </section>
      )}
      <section className="fk-rail-sec">
        <div className="fk-rail-label">Games left in the league phase</div>
        {!pic.left.length && <div className="fk-muted" data-testid="ucl-rail-nogames">None: it has played all {pic.row.slots.length}.</div>}
        {pic.left.map(({ slot, opp, place: at }) => {
          const day = model.dayOf(slot.m);
          const form = opp.last5.length ? `${model.team(opp.team).short}'s last ${opp.last5.length} games, oldest first: ${opp.last5.map((x) => RESULT_WORD[x]).join(', ')}` : `${model.team(opp.team).short} has not played yet`;
          return (
            <div key={slot.m.id} className="fk-rail-game" data-testid="ucl-rail-game" data-opp={model.team(opp.team).abbr} data-place={at}>
              <a className="fk-rail-date" href={matchUrl(slot.m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title="Search the match on Google">{shortDay(day)}</a>
              <span className="fk-muted fk-rail-ha">{slot.home ? 'home' : 'away'}</span>
              <TeamLink id={opp.team} day={today} label="short" logoSize={16} match={slot.m.id} />
              <span className="fk-muted" title={`${model.team(opp.team).short} is ${ord(at)} now`}>{ord(at)}</span>
              <span className="fk-form fk-form-plain" title={form}>{Array.from({ length: 5 }, (_, k) => { const x = opp.last5[k - (5 - opp.last5.length)]; return <span key={k} className={`fk-form-sq${x ? ` fk-form-${x}` : ''}`} />; })}</span>
            </div>
          );
        })}
      </section>
    </>
  );
}

/** FK-107: the 8 play-off ties drawn as a bracket: each section's two ties joined by lines to the two top-8 teams whose
 * place the winners take. */
function Bracket({ now, today }: { now: Now; today: string }) {
  return (
    <div className="fk-brk" data-testid="ucl-rail-bracket">
      {now.map((s) => (
        <section key={s.id} className="fk-brk-sec" data-testid="ucl-rail-section">
          <div className="fk-brk-ties">
            {[0, 1].map((i) => (
              <div key={i} className="fk-brk-tie" data-testid="ucl-rail-pair">
                <RailTeam id={s.seeded[i]!} at={s.places.seeded[i]!} seeded today={today} />
                <span className="fk-muted">v</span>
                <span className="fk-rail-or"><RailTeam id={s.unseeded[0]} at={s.places.unseeded[0]} today={today} /><span className="fk-muted">or</span><RailTeam id={s.unseeded[1]} at={s.places.unseeded[1]} today={today} /></span>
              </div>
            ))}
          </div>
          <div className="fk-brk-join" aria-hidden="true" />
          <div className="fk-brk-r16" data-testid="ucl-rail-r16" title={`The winners meet the teams ${ord(s.places.r16[0])} and ${ord(s.places.r16[1])} in the round of 16`}>
            <RailTeam id={s.r16[0]} at={s.places.r16[0]} today={today} />
            <span className="fk-muted">or</span>
            <RailTeam id={s.r16[1]} at={s.places.r16[1]} today={today} />
          </div>
        </section>
      ))}
    </div>
  );
}

export interface RailProps {
  /** FK-136: the competition (past seasons only for the Champions League) */
  comp?: string;
  now: Now;
  today: string;
  /** the team shown (hovered or pinned); none: the bracket */
  pic?: TeamPicture;
  /** `pic` is pinned (clicked), not only hovered */
  pinned?: boolean;
  /** "Compare" was clicked: the next row clicked goes beside the pinned team */
  armed?: boolean;
  /** the second team, beside the pinned one */
  other?: TeamPicture;
  onUnpin?: () => void;
  onCompare?: () => void;
  onEndCompare?: () => void;
}

export function UclRail({ comp = UCL, now, today, pic, pinned, armed, other, onUnpin, onCompare, onEndCompare }: RailProps) {
  const { model } = useFooty();
  const cuts = usePastCuts(comp);
  const past = <PastCuts cuts={cuts} />;
  const last = cuts[0];
  if (pic && other) {
    return (
      <aside className="fk-ucl-rail fk-ucl-rail-team" data-testid="ucl-rail" data-team={model.team(pic.row.team).abbr} data-other={model.team(other.row.team).abbr} data-pinned="true" aria-label="Two teams side by side">
        <div className="fk-rail-title">
          <h3>Side by side</h3>
          <button type="button" className="fk-rail-btn" onClick={onEndCompare} data-testid="ucl-rail-endcompare" title="Show only the first team again">Stop comparing</button>
        </div>
        <div className="fk-rail-compare" data-testid="ucl-rail-compare">
          {[pic, other].map((p) => (
            <div key={p.row.team} className="fk-rail-col" data-testid="ucl-rail-compare-team" data-team={model.team(p.row.team).abbr}>
              <h3><TeamLink id={p.row.team} day={today} label="short" logoSize={18} /></h3>
              <TeamBody pic={p} today={today} last={last} />
            </div>
          ))}
        </div>
        {past}
      </aside>
    );
  }
  if (pic) {
    const t = model.team(pic.row.team);
    return (
      <aside className="fk-ucl-rail fk-ucl-rail-team" data-testid="ucl-rail" data-team={t.abbr} data-pinned={pinned ? 'true' : undefined} aria-label={`${t.name} if the league phase ended now`}>
        <div className="fk-rail-title">
          <h3><TeamLink id={pic.row.team} day={today} label="short" logoSize={18} /></h3>
          {pinned && <span className="fk-rail-actions">
            <button type="button" className={`fk-rail-btn${armed ? ' fk-rail-btn-on' : ''}`} onClick={onCompare} data-testid="ucl-rail-compare-btn" aria-pressed={!!armed} title="Put a second team beside this one">Compare</button>
            <button type="button" className="fk-rail-close" onClick={onUnpin} title="Unpin: back to all the pairings" aria-label="Unpin: back to all the pairings" data-testid="ucl-rail-close">×</button>
          </span>}
        </div>
        <p className="fk-rail-hint fk-muted" data-testid="ucl-rail-hint">
          {armed ? 'Now click another team in the table to see the two side by side.'
            : pinned ? 'Pinned: it stays here. Click another team to pin that one instead.'
              : 'Click the team\'s row to keep it here.'}
        </p>
        <TeamBody pic={pic} today={today} last={last} />
        {past}
      </aside>
    );
  }
  return (
    <aside className="fk-ucl-rail" data-testid="ucl-rail" aria-label="If the league phase ended now">
      <h3>If the league phase ended now</h3>
      <ul className="fk-rail-help fk-muted">
        <li>9th to 24th play a play-off: two games, home and away.</li>
        <li>S = seeded (9th to 16th): plays the second game at home.</li>
        <li>A draw picks which of the two teams after “v” it meets.</li>
        <li>The lines lead each winner to the two top-8 teams it can meet next.</li>
        <li>Point at a team in the table to see it here. Click it to keep it here.</li>
      </ul>
      <Bracket now={now} today={today} />
      {past}
    </aside>
  );
}
