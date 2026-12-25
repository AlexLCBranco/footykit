// FK-121: a league's top scorers and assist makers, in the empty space right of its table. Read from the snapshot
// (ESPN's league statistics, fetched with the tables), so it costs no request of its own. It never moves or narrows the
// table: it sits beside the tables' right edge when the room is there, and under them when it isn't.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Leader } from '../data/snapshot';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';

const GAP = 40;

function List({ title, tip, rows, kind, today }: { title: string; tip: string; rows: Leader[]; kind: 'g' | 'a'; today: string }) {
  const { model, onPlayer } = useFooty();
  return (
    <section className="fk-ll-list" data-testid="leaders-list" data-kind={kind}>
      <h3 title={tip}>{title}</h3>
      <ol>
        {rows.map((l, i) => (
          <li key={`${l.p}-${i}`} data-testid="leader" title={`${l.p}, ${model.team(l.t).name}: ${l.v} ${kind === 'g' ? (l.v === 1 ? 'goal' : 'goals') : (l.v === 1 ? 'assist' : 'assists')}`}>
            <TeamLink id={l.t} day={today} label="none" logoSize={18} />
            {/* FK-138: the name opens his Player page (snapshots from before FK-138 have no id: plain text) */}
            {l.i && onPlayer
              ? <button type="button" className="fk-ll-name fk-ll-player" onClick={() => onPlayer(l.i!)} data-testid="leader-player" title={`Who is ${l.p}? Open his Player page`}>{l.p}</button>
              : <span className="fk-ll-name">{l.p}</span>}
            <span className="fk-ll-v">{l.v}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** `children`: the table (or its SplitTable); `aside` is placed after measuring it, so the table lays out exactly as
 * without it. The holder is there with nothing beside the table too: something appearing never re-mounts the table. */
export function BesideTable({ aside: content, children }: { aside: ReactNode; children: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLElement>(null);
  const [at, setAt] = useState<{ left: number; h: number } | null>(null);

  const some = !!content;
  useLayoutEffect(() => {
    const el = holder.current;
    if (!el || !some) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      const tables = [...el.querySelectorAll(':scope > .fk-split > table, :scope > table')];
      const right = Math.max(0, ...tables.map((t) => t.getBoundingClientRect().right - box.left));
      const w = aside.current?.offsetWidth ?? 0;
      const left = Math.ceil(right + GAP);
      const next = left + w <= el.clientWidth ? { left, h: aside.current?.offsetHeight ?? 0 } : null;
      setAt((was) => (was?.left === next?.left && was?.h === next?.h ? was : next));
    };
    place();
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    ro?.observe(el);
    const split = el.querySelector(':scope > .fk-split, :scope > table');
    if (split) ro?.observe(split);
    // what is beside the table changes size too (FK-147: another team picked)
    if (aside.current) ro?.observe(aside.current);
    window.addEventListener('resize', place);
    return () => { ro?.disconnect(); window.removeEventListener('resize', place); };
  }, [some]);

  return (
    <div ref={holder} className="fk-ll-holder" style={some && at ? { minHeight: at.h } : undefined}>
      {children}
      {some && <aside ref={aside} className={`fk-ll${at ? ' fk-ll-beside' : ''}`} style={at ? { left: at.left } : undefined} data-testid="beside-table" data-place={at ? 'beside' : 'below'}>{content}</aside>}
    </div>
  );
}

/** `picked`: FK-147's box about the lit rows, above the lists. */
export function LeagueLeaders({ league, today, picked, children }: { league: string; today: string; picked?: ReactNode; children: ReactNode }) {
  const { model } = useFooty();
  const l = model.snap.leaders?.[league];
  const lists = l && (l.g.length > 0 || l.a.length > 0) && (
    <div data-testid="leaders">
      <p className="fk-ll-head">Best players this season, in league games only</p>
      <div className="fk-ll-lists">
        {l.g.length > 0 && <List title="Goals" tip="Who scored the most goals" rows={l.g} kind="g" today={today} />}
        {l.a.length > 0 && <List title="Assists" tip="An assist is the last pass to the player who scores" rows={l.a} kind="a" today={today} />}
      </div>
    </div>
  );
  return <BesideTable aside={picked || lists ? <>{picked}{lists}</> : null}>{children}</BesideTable>;
}
