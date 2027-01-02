// FK-40: a Slate card's game button and its pop-up of outside links, like calendarkit's CK-15 — links only, never
// betting in the app: each club's suspensions and injuries page (Transfermarkt, config/injuryLinks.ts) and the betting
// site's football section (a link to one match's props needs the site's own event id, which ESPN doesn't give).
// The button sits in the first row's empty "@" cell, so the card keeps calendarkit's size; it is never in a copy.
// The pop-up opens by the hover rule (FK-165, hoverRule.ts) or a click, stays while the pointer is on the button or in it,
// and closes on Escape.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BETTING_FOOTBALL_URL, TRANSFERMARKT } from '../../config/injuryLinks';
import { fotmobClub } from '../../config/fotmob';
import type { Model } from '../data/model';
import type { Match } from '../data/snapshot';
import { useFooty } from './ctx';
import { byKeyboard, createHoverGate, hoverAnchor, putHover, type HoverAnchor } from './hoverRule';
import { popScale, popScaleStyle, slatePopupLayer } from './popupGate';

/** A club's suspensions and injuries page: its Transfermarkt page, else Transfermarkt's search for its name. */
export function injuryLink(model: Model, teamId: string): { url: string; exact: boolean } {
  const tm = TRANSFERMARKT[teamId];
  if (tm) return { url: `https://www.transfermarkt.com/-/sperrenundverletzungen/verein/${tm}`, exact: true };
  return { url: `https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?${new URLSearchParams({ query: model.team(teamId).name })}`, exact: false };
}

/** The pop-up's links, in calendarkit's order (FK-122: its Slate's "⋯" lists player props first, then each team as the
 * card's rows go): the betting site's football page, the home club's injuries and its FotMob matches (FK-168; only a club
 * with a FotMob number), then the away club's. calendarkit's last line,
 * the NBA's official injury report, has no football twin: no league publishes one list for all its clubs. */
export function gameLinks(model: Model, m: Match): { label: string; url: string; testId: string; tip?: string }[] {
  const team = (id: string) => {
    const l = injuryLink(model, id);
    const fm = fotmobClub(id, 'fixtures');
    return [
      { label: `${model.team(id).short}: injuries & suspensions${l.exact ? '' : ' (search)'}`, url: l.url, testId: 'injury-link' },
      ...(fm ? [{ label: `${model.team(id).short}: FotMob`, url: fm, testId: 'fotmob-link', tip: "FotMob: this club's matches. Open the next one to see who may play and who is hurt." }] : []),
    ];
  };
  return [{ label: 'Match odds & player props (FanDuel soccer)', url: BETTING_FOOTBALL_URL, testId: 'props-link' }, ...team(m.h), ...team(m.a)];
}

/** The card's game button ("⋯") and its pop-up. `extra`: more lines on top of the links (the weather, FK-39). */
export function GameMenu({ m, extra, mark }: { m: Match; extra?: ReactNode; mark?: ReactNode }) {
  const { model, share } = useFooty();
  const [at, setAt] = useState<HoverAnchor>();
  const [s, setS] = useState(1);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [gate] = useState(() => createHoverGate(() => pop.current, () => setAt(undefined)));
  const { close } = gate;
  const show = () => { setS(popScale(btn.current)); setAt(hoverAnchor(btn.current!)); };
  useEffect(() => {
    if (!at) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [at, close]);
  useEffect(() => close, [close]);
  const label = `${model.team(m.h).name} vs ${model.team(m.a).name}`;
  const width = 320;
  // FK-116: drawn at the host's --slate-pop-scale, measured and placed by its drawn size
  useLayoutEffect(() => putHover(pop.current, at, s));
  return (
    <>
      <button ref={btn} type="button" className="fk-game-menu" data-testid="game-menu" data-capture-exclude="true" aria-haspopup="dialog" aria-expanded={!!at}
        aria-label={`Links for ${label}: injuries, odds and props`} onMouseEnter={(e) => (at ? gate.keep() : gate.rest(e.currentTarget, show))} onMouseLeave={gate.leave} onFocus={(e) => { if (byKeyboard(e.currentTarget)) gate.now(show); }} onBlur={gate.leave}
        onClick={(e) => { e.stopPropagation(); if (at) close(); else gate.now(show); }}>
        {mark ?? '⋯'}
      </button>
      {at && createPortal(
        <div ref={pop} className="fk-pop fk-game-links-pop" role="dialog" aria-label={`Links for ${label}`} data-testid="game-links-popup" data-capture-exclude="true"
          style={{ width, ...popScaleStyle(s) }} onMouseEnter={gate.keep} onMouseLeave={gate.leave}>
          <strong className="fk-game-links-title">{label}</strong>
          {extra}
          <ul className="fk-game-links">
            {gameLinks(model, m).map((l) => (
              <li key={l.label}>
                <a className="fk-game-link" href={l.url} target="_blank" rel="noopener noreferrer" title={l.tip} data-testid={l.testId}>{l.label} ↗</a>
              </li>
            ))}
          </ul>
          {share?.lines(m)}
        </div>,
        slatePopupLayer() ?? document.body,
      )}
    </>
  );
}
