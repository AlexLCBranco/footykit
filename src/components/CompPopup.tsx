// FK-82 (calendarkit CK-27 / CK-26): the pop-up over a match's competition icon. Its first line is FK-46's label (the
// competition and the round or stage) and what a click does; under it, the table the match counts in with both teams'
// rows lit (the Quick standings layout; a 36-team league phase in two columns), or the knockout tie it belongs to
// (both legs, the score over the legs, who is through). It follows the pointer's icon only: it closes as soon as the
// pointer leaves, so it takes no pointer itself. Drawn on the page's body (fixed), never in a copied image.

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { compContext } from '../data/compContext';
import { chunks } from './SplitTable';
import { isPlayed, shortDay } from '../data/model';
import type { Match, TableRow } from '../data/snapshot';
import { TeamLogo } from './Bits';
import { useFooty } from './ctx';

const LEG = ['', '1st leg', '2nd leg'];

function TableBox({ rows, lit, caption }: { rows: TableRow[]; lit: string[]; caption?: string }) {
  const { model } = useFooty();
  const cols = chunks(rows, rows.length > 20 ? 2 : 1);
  return (
    <div className="fk-cc-tables">
      {cols.map((c, i) => (
        <table key={i} className="fk-table fk-cc-table" data-testid="cc-table">
          {caption && <caption>{i === 0 ? caption : ' '}</caption>}
          <thead><tr><th>#</th><th className="fk-tl">Team</th><th title="Points">Pts</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th></tr></thead>
          <tbody>
            {c.map((r) => {
              const on = lit.includes(r.team);
              const gd = r.gf - r.ga;
              return (
                <tr key={r.team} className={on ? 'fk-cc-lit' : undefined} data-testid="cc-row" data-team={model.team(r.team).abbr} data-lit={on || undefined}>
                  <td className="fk-rank" style={r.zc ? { boxShadow: `inset 3px 0 ${r.zc}` } : undefined}>{r.rank}</td>
                  <td className="fk-tl"><span className="fk-cc-team"><TeamLogo id={r.team} size={14} />{model.team(r.team).short}</span></td>
                  <td className="fk-pts">{r.pts}</td><td>{r.p}</td><td>{r.w}</td><td>{r.d}</td><td>{r.l}</td><td>{r.gf}</td><td>{r.ga}</td><td>{gd > 0 ? `+${gd}` : gd}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ))}
    </div>
  );
}

export function CompPopupBody({ m }: { m: Match }) {
  const { model } = useFooty();
  const ctx = compContext(model.snap, m);
  if (!ctx) return null;
  if (ctx.kind === 'table') return <TableBox rows={ctx.table.rows} lit={[m.h, m.a]} caption={ctx.grouped ? ctx.table.name : undefined} />;
  const { tie, legs } = ctx;
  const nm = (id: string) => model.team(id).short.trim();
  const played = tie.legs.filter(isPlayed);
  const lines: ReactNode[] = tie.legs.map((x, i) => {
    const day = shortDay(model.dayOf(x));
    const which = legs === 2 ? LEG[x.leg ?? i + 1] ?? `Leg ${i + 1}` : 'The match';
    return (
      <li key={x.id} className={x.id === m.id ? 'fk-cc-this' : undefined} data-testid="cc-leg">
        <span className="fk-muted">{which}, {day}:</span>{' '}
        {isPlayed(x) ? <>{nm(x.h)} <b>{x.hs}-{x.as}</b> {nm(x.a)}{x.hp !== undefined && x.ap !== undefined ? ` (penalties ${x.hp}-${x.ap})` : ''}</> : <>{nm(x.h)} v {nm(x.a)}, to come</>}
      </li>
    );
  });
  if (legs === 2 && tie.legs.length < 2) lines.push(<li key="missing" className="fk-muted" data-testid="cc-leg">{LEG[tie.legs[0]?.leg === 2 ? 1 : 2]}: not in the schedule yet</li>);
  const through = tie.winner
    ? `${nm(tie.winner)} ${legs === 2 ? 'go through' : 'won'}${tie.pensA !== undefined && tie.goalsA === tie.goalsB ? ' on penalties' : ''}.`
    : played.length ? 'Nobody is through yet.' : 'Not played yet.';
  return (
    <div className="fk-cc-tie" data-testid="cc-tie">
      <ul>{lines}</ul>
      {legs === 2 && played.length > 0 && <div data-testid="cc-agg">Over the two games: {nm(tie.a)} <b>{tie.goalsA}-{tie.goalsB}</b> {nm(tie.b)}</div>}
      <div className="fk-cc-through" data-testid="cc-through">{through}</div>
    </div>
  );
}

/** The pop-up beside the icon `at` (its rectangle when hovered): below it, above it when there is no room below. */
export function CompPopup({ m, at, label, hint }: { m: Match; at: DOMRect; label: string; hint?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = `${Math.max(8, Math.min(at.left, window.innerWidth - w - 8))}px`;
    const below = at.bottom + 6;
    el.style.top = `${below + h <= window.innerHeight - 8 ? below : at.top - 6 - h >= 8 ? at.top - 6 - h : Math.max(8, window.innerHeight - 8 - h)}px`;
  });
  return createPortal(
    <div ref={ref} className="fk-pop fk-cc-pop" role="tooltip" data-testid="comp-popup" data-capture-exclude="true" data-no-marquee="true">
      <div className="fk-cc-label" data-testid="comp-popup-label">{label}</div>
      {hint && <div className="fk-muted fk-cc-hint">{hint}</div>}
      <CompPopupBody m={m} />
    </div>,
    document.body,
  );
}
