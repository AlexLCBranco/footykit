// FK-82 (calendarkit CK-27 / CK-26): the pop-up over a match's competition icon. Its first line is FK-46's label (the
// competition and the round or stage) and what a click does; under it, for a knockout match only, the tie it belongs to
// (both legs, the score over the legs, who is through). FK-104: the table the match counts in is no longer shown. It follows the pointer's icon only: it closes as soon as the
// pointer leaves, so it takes no pointer itself. Drawn on the page's body (fixed), never in a copied image.

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { compContext } from '../data/compContext';
import { isPlayed, shortDay } from '../data/model';
import type { Match } from '../data/snapshot';
import { useFooty } from './ctx';
import { popPlace, popScaleStyle, slatePopupLayer } from './popupGate';

const LEG = ['', '1st leg', '2nd leg'];

export function CompPopupBody({ m }: { m: Match }) {
  const { model } = useFooty();
  const ctx = compContext(model.snap, m);
  if (!ctx) return null;
  // FK-104 (owner, 2026-12-09): no standings on a hover; the click opens the competition's page for them
  if (ctx.kind === 'table') return null;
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
export function CompPopup({ m, at, label, hint, scale = 1 }: { m: Match; at: DOMRect; label: string; hint?: string; /** FK-116: the host's --slate-pop-scale */ scale?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // FK-116: placed by its drawn size (its size times the scale)
    const { left, top } = popPlace(at, at.left, el.offsetWidth * scale, el.offsetHeight * scale);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  });
  return createPortal(
    <div ref={ref} className="fk-pop fk-cc-pop" role="tooltip" data-testid="comp-popup" data-capture-exclude="true" data-no-marquee="true" style={popScaleStyle(scale)}>
      <div className="fk-cc-label" data-testid="comp-popup-label">{label}</div>
      {/* FK-134: the row shows "~R17": say what the "~" means */}
      {label.includes('~Round') && <div className="fk-muted fk-cc-hint" data-testid="comp-popup-approx">~ means "about": some games were moved to other dates, so this round is our best guess.</div>}
      {hint && <div className="fk-muted fk-cc-hint">{hint}</div>}
      <CompPopupBody m={m} />
    </div>,
    slatePopupLayer() ?? document.body,
  );
}
