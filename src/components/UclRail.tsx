// FK-87: "if the league phase ended now" in a rail to the right of the UCL table, kept in view while the 36 rows
// scroll. Only a copy of what the knockout section under the table shows (ifEndedNow, one source): nothing lives only
// here. It shows only where the whole table (every column it has now) and the rail fit side by side; the table's own
// width and its split into columns (SplitTable) come first, so the rail sits in an absolutely placed column that takes
// no room from them, and is left out when the room beside them is too small.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { TeamLink } from './Bits';
import type { ifEndedNow } from './UclKnockout';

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

export function UclRail({ now, today }: { now: ReturnType<typeof ifEndedNow>; today: string }) {
  const team = (id: string, place: number, seeded?: boolean) => (
    <span className="fk-rail-team">
      <span className="fk-rail-pos">{place}</span>
      <TeamLink id={id} day={today} label="short" logoSize={16} />
      {seeded && <span className="fk-rail-seed" title="Seeded: plays the 2nd leg at home">S</span>}
    </span>
  );
  return (
    <aside className="fk-ucl-rail" data-testid="ucl-rail" aria-label="If the league phase ended now">
      <h3>If the league phase ended now</h3>
      <ul className="fk-rail-help fk-muted">
        <li>9th to 24th play a play-off: two games, home and away.</li>
        <li>S = seeded (9th to 16th): plays the second game at home.</li>
        <li>A draw picks which of the two teams after “v” it meets.</li>
        <li>The winner meets one of the two top-8 teams after “then”.</li>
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
    </aside>
  );
}
