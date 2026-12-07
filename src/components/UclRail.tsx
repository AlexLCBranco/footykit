// FK-87: "if the league phase ended now" in a rail to the right of the UCL table, kept in view while the 36 rows
// scroll. Only a copy of what the knockout section under the table shows (ifEndedNow, one source): nothing lives only
// here. It shows only where the whole table (every column it has now) and the rail fit side by side; the table's own
// width and its split into columns (SplitTable) come first, so the rail sits in an absolutely placed column that takes
// no room from them, and is left out when the room beside them is too small.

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
}

export function teamPicture(table: UclTable, now: Now, team: string): TeamPicture | undefined {
  const i = table.rows.findIndex((r) => r.team === team);
  if (i < 0) return undefined;
  const row = table.rows[i]!;
  const place = i + 1;
  const section = now.find((s) => [...s.places.seeded, ...s.places.unseeded, ...s.places.r16].includes(place));
  const role = !section ? 'out' : section.places.r16.includes(place) ? 'top8' : section.places.seeded.includes(place) ? 'seeded' : 'unseeded';
  const last = table.rows[23];
  const left = remaining(row).flatMap((slot) => {
    const k = table.rows.findIndex((r) => r.team === slot.opp);
    return k < 0 ? [] : [{ slot, opp: table.rows[k]!, place: k + 1 }];
  });
  return { row, place, role, section, cut: role === 'out' && last ? { team: last.team, pts: last.pts, gap: last.pts - row.pts } : undefined, left };
}

/** The rail's least and most width and its gap to the table, px: it takes the free room right of the tables, up to RAIL_MAX. */
export const RAIL_W = 360;
export const RAIL_MAX = 460;
export const RAIL_GAP = 28;

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

/** Pure, for the tests: is there room for the rail beside tables that are `tablesW` wide in a holder `holderW` wide? */
export function railFits(holderW: number, tablesW: number): boolean {
  return holderW - tablesW >= RAIL_GAP + RAIL_W;
}

/** Holds the table and, when it fits, the rail beside it. */
export function WithRail({ rail, children }: { rail: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // the rail's width, 0 when it doesn't fit
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !rail) return;
    const check = () => {
      const split = el.querySelector<HTMLElement>('.fk-split');
      const tables = split ? [...split.querySelectorAll('table')] : [];
      if (!split || !tables.length) return;
      // the tables' right edge, not the split box's (it spans the whole width)
      const right = Math.max(...tables.map((t) => t.getBoundingClientRect().right));
      const box = el.getBoundingClientRect();
      // only the tables and the holder: never anything the rail itself changes (the page's scroll width once made it
      // show, widen the page, hide, and show again, a loop that blanked the page). Tables wider than the holder fail here.
      const w = railFits(box.width, right - box.left) ? Math.min(RAIL_MAX, Math.floor(box.width - (right - box.left) - RAIL_GAP)) : 0;
      setWidth(w);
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
      {rail && width > 0 && <div className="fk-ucl-rail-col" style={{ width }}>{rail}</div>}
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

function usePastCuts(): PastCut[] {
  const [cuts, setCuts] = useState<PastCut[]>([]);
  useEffect(() => {
    let alive = true;
    void loadPastCuts().then((c) => { if (alive) setCuts(c); });
    return () => { alive = false; };
  }, []);
  return cuts;
}

const RESULT_WORD = { W: 'won', D: 'drew', L: 'lost' } as const;
const pts = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;

/** FK-88: the rail as one team's picture: its place in plain words, who it would face, and its games left. */
function TeamRail({ pic, today, onClose, past }: { pic: TeamPicture; today: string; onClose: () => void; past: ReactNode }) {
  const { model } = useFooty();
  const { row, place, role, section: s, cut } = pic;
  const t = model.team(row.team);
  const team = (id: string, at: number, seeded?: boolean) => (
    <span className="fk-rail-team">
      <span className="fk-rail-pos">{at}</span>
      <TeamLink id={id} day={today} label="short" logoSize={16} />
      {seeded && <span className="fk-rail-seed" title="Seeded: plays the second game at home">S</span>}
    </span>
  );
  const where = role === 'top8' ? 'If the league phase ended now, it would go straight to the round of 16.'
    : role === 'seeded' ? 'If the league phase ended now, it would play a play-off: two games, the second one at home.'
      : role === 'unseeded' ? 'If the league phase ended now, it would play a play-off: two games, the first one at home.'
        : 'Out as it stands: only the first 24 teams go on.';
  return (
    <aside className="fk-ucl-rail fk-ucl-rail-team" data-testid="ucl-rail" data-team={t.abbr} aria-label={`${t.name} if the league phase ended now`}>
      <div className="fk-rail-title">
        <h3><TeamLink id={row.team} day={today} label="short" logoSize={18} /></h3>
        <button type="button" className="fk-rail-close" onClick={onClose} title="Back to all the pairings" aria-label="Back to all the pairings" data-testid="ucl-rail-close">×</button>
      </div>
      <p className="fk-rail-line" data-testid="ucl-rail-place">{ord(place)} now, with {pts(row.pts)}. {where}</p>
      {cut && <p className="fk-rail-line" data-testid="ucl-rail-gap" data-gap={cut.gap}>
        {cut.gap > 0 ? `It is ${pts(cut.gap)} behind 24th place` : 'It has the same points as 24th place, but is lower in the table'} ({model.team(cut.team).short}, {pts(cut.pts)}).
      </p>}
      {s && (role === 'seeded' || role === 'unseeded') && (() => {
        const opp = role === 'seeded' ? 'unseeded' : 'seeded';
        return (
          <section className="fk-rail-sec">
            <div className="fk-rail-label">In the play-off it would play</div>
            <div className="fk-rail-pair" data-testid="ucl-rail-opp">{team(s[opp][0], s.places[opp][0], opp === 'seeded')}<span className="fk-muted">or</span>{team(s[opp][1], s.places[opp][1], opp === 'seeded')}</div>
            <div className="fk-muted">A draw picks which of the two.</div>
            <div className="fk-rail-label">If it wins, in the round of 16 it meets</div>
            <div className="fk-rail-pair" data-testid="ucl-rail-r16">{team(s.r16[0], s.places.r16[0])}<span className="fk-muted">or</span>{team(s.r16[1], s.places.r16[1])}</div>
          </section>
        );
      })()}
      {s && role === 'top8' && (
        <section className="fk-rail-sec">
          <div className="fk-rail-label">In the round of 16 it would meet the winner of one of these two play-offs</div>
          {[0, 1].map((i) => (
            <div key={i} className="fk-rail-pair" data-testid="ucl-rail-pair">
              {team(s.seeded[i]!, s.places.seeded[i]!, true)}
              <span className="fk-muted">v</span>
              <span className="fk-rail-or">{team(s.unseeded[0], s.places.unseeded[0])}<span className="fk-muted">or</span>{team(s.unseeded[1], s.places.unseeded[1])}</span>
            </div>
          ))}
          <div className="fk-muted">A draw picks which. S = plays the second game at home.</div>
        </section>
      )}
      <section className="fk-rail-sec">
        <div className="fk-rail-label">Games left in the league phase</div>
        {!pic.left.length && <div className="fk-muted" data-testid="ucl-rail-nogames">None: it has played all 8.</div>}
        {pic.left.map(({ slot, opp, place: at }) => {
          const day = model.dayOf(slot.m);
          const form = opp.last5.length ? `${model.team(opp.team).short}'s last ${opp.last5.length} games, oldest first: ${opp.last5.map((x) => RESULT_WORD[x]).join(', ')}` : `${model.team(opp.team).short} has not played yet`;
          return (
            <div key={slot.m.id} className="fk-rail-game" data-testid="ucl-rail-game" data-opp={model.team(opp.team).abbr} data-place={at}>
              <a className="fk-rail-date" href={matchUrl(slot.m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title="Search the match on Google">{shortDay(day)}</a>
              <span className="fk-muted fk-rail-ha">{slot.home ? 'home' : 'away'}</span>
              <TeamLink id={opp.team} day={today} label="short" logoSize={16} />
              <span className="fk-muted" title={`${model.team(opp.team).short} is ${ord(at)} now`}>{ord(at)}</span>
              <span className="fk-form fk-form-plain" title={form}>{Array.from({ length: 5 }, (_, k) => { const x = opp.last5[k - (5 - opp.last5.length)]; return <span key={k} className={`fk-form-sq${x ? ` fk-form-${x}` : ''}`} />; })}</span>
            </div>
          );
        })}
      </section>
      {past}
    </aside>
  );
}

/** `pic` (FK-88): the team to show instead of the 8 pairings; `onClose` returns to them. */
export function UclRail({ now, today, pic, onClose }: { now: Now; today: string; pic?: TeamPicture; onClose?: () => void }) {
  const team = (id: string, place: number, seeded?: boolean) => (
    <span className="fk-rail-team">
      <span className="fk-rail-pos">{place}</span>
      <TeamLink id={id} day={today} label="short" logoSize={16} />
      {seeded && <span className="fk-rail-seed" title="Seeded: plays the 2nd leg at home">S</span>}
    </span>
  );
  const past = <PastCuts cuts={usePastCuts()} />;
  if (pic && onClose) return <TeamRail pic={pic} today={today} onClose={onClose} past={past} />;
  return (
    <aside className="fk-ucl-rail" data-testid="ucl-rail" aria-label="If the league phase ended now">
      <h3>If the league phase ended now</h3>
      <ul className="fk-rail-help fk-muted">
        <li>9th to 24th play a play-off: two games, home and away.</li>
        <li>S = seeded (9th to 16th): plays the second game at home.</li>
        <li>A draw picks which of the two teams after “v” it meets.</li>
        <li>The winner meets one of the two top-8 teams after “then”.</li>
        <li>Point at a team in the table to see only that team here.</li>
      </ul>
      {now.map((s) => (
        <section key={s.id} className="fk-rail-sec" data-testid="ucl-rail-section">
          <div className="fk-rail-pairs">
            {[0, 1].map((i) => (
              <div key={i} className="fk-rail-pair" data-testid="ucl-rail-pair">
                {team(s.seeded[i]!, s.places.seeded[i]!, true)}
                <span className="fk-muted">v</span>
                <span className="fk-rail-or">{team(s.unseeded[0], s.places.unseeded[0])}<span className="fk-muted">or</span>{team(s.unseeded[1], s.places.unseeded[1])}</span>
              </div>
            ))}
          </div>
          <div className="fk-rail-next" title={`The winners meet the teams ${ord(s.places.r16[0])} and ${ord(s.places.r16[1])} in the round of 16`} data-testid="ucl-rail-r16">
            <span className="fk-muted">then</span>
            {team(s.r16[0], s.places.r16[0])}
            <span className="fk-muted">or</span>
            {team(s.r16[1], s.places.r16[1])}
          </div>
        </section>
      ))}
      {past}
    </aside>
  );
}
