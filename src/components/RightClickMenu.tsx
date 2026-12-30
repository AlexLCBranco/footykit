// FK-153: the right-click menu: the thing's name, then its lines, each what a left click already does somewhere; a line
// shows only where it does something. It opens at the pointer and closes on a press outside, Escape, a scroll, a resize or
// a page change; a copy says "Copied ✓" first. Shift + right-click is the browser's own menu.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { compLabel } from '../data/compLabel';
import { markFor } from '../data/compContext';
import { withLive } from '../data/live';
import { dayLabel, isPlayed, kickoffTime, type Model } from '../data/model';
import { matchUrl, type Match } from '../data/snapshot';
import { copyNode } from './Copy';
import type { FootyCtx } from './ctx';
import { gameLinks } from './GameLinks';
import { filledSlots, localNotesStore } from '../slate/notes';
import { openNotes } from './NoteMark';
import { isLeague, isLeagueViewComp, isLpComp, vsOf, WC_SLUG, type Page } from './page';
import { closeSlatePopups } from './popupGate';
import { thingAt, type Thing } from './rightClick';
import { ActionLine, menuKeys } from './ShareMenu';
import { copyText } from './share';
import { statusText } from './Bits';

type Line = { id: string; text: string } & ({ href: string } | { go: () => void } | { copy: () => Promise<unknown> });

/** "Arsenal 2 × 1 Chelsea · Sat, Nov 21, 2026 · Premier League · Round 12" (before it is played: the kick-off time). */
export function matchText(m: Match, model: Model, timeZone?: string): string {
  const [h, a] = [model.team(m.h).name, model.team(m.a).name];
  const scored = m.hs !== undefined && m.as !== undefined && (isPlayed(m) || m.st === 'in');
  const day = model.dayOf(m);
  const when = `${dayLabel(day)}, ${day.slice(0, 4)}`;
  const state = scored ? (m.st === 'in' ? 'playing now' : '') : statusText(m) ?? (m.tbd ? '' : kickoffTime(m.t, timeZone));
  return [scored ? `${h} ${m.hs} × ${m.as} ${a}` : `${h} × ${a}`, [when, state].filter(Boolean).join(', '), compLabel(model.snap, m, model.comp(m.c).name)].join(' · ');
}

function matchLines(m: Match, el: HTMLElement, c: FootyCtx): Line[] {
  const { model } = c;
  const day = model.dayOf(m);
  // a calendar's cell with its day number; a pop-up closes as the menu opens, so nothing in one can be pictured
  const picture = el.closest('.fk-pop, .fk-notes-page') ? undefined : el.closest<HTMLElement>('.fk-cal-cell') ?? el;
  return [
    { id: 'open', text: 'Look this match up on Google', href: matchUrl(m, model) },
    ...(c.onLeague && isLeagueViewComp(m.c) ? [{ id: 'comp', text: `Open the ${model.comp(m.c).name}`, go: () => c.onLeague!(m.c, day, markFor(model.snap, m)) }] : []),
    ...[m.h, m.a].flatMap((id, i) => (c.onTeam && model.followed.has(id) ? [{ id: i ? 'away' : 'home', text: `Open ${model.team(id).short.trim()}’s calendar`, go: () => c.onTeam!(id, day) }] : [])),
    // FK-155: the note's window beside the match (a first note is written from here); the Notes page shows the words itself
    ...(c.noteMark && !el.closest('.fk-notes-page') ? [{ id: 'note', text: filledSlots(localNotesStore().get(m.id)).length ? 'Open your note' : 'Write a note', go: () => openNotes(m, el.getBoundingClientRect(), true) }] : []),
    ...(picture ? [{ id: 'copy-picture', text: 'Copy as a picture', copy: () => copyNode(picture) }] : []),
    { id: 'copy-text', text: 'Copy as text', copy: () => copyText(matchText(m, model, c.timeZone)) },
    ...(c.share ? [{ id: 'copy-link', text: 'Copy link to this match’s day', copy: () => copyText(c.share!.match(m)) }] : []),
    ...gameLinks(model, m).map((l, i) => ({ id: `link-${i}`, text: l.label, href: l.url })),
  ];
}

function teamLines(id: string, el: HTMLElement, c: FootyCtx, page: Page, onCompareWith: (team: string) => void): Line[] {
  const { model } = c;
  const here = page.team === id && !page.zoom && !vsOf(page);
  // beside the club it plays in the match clicked, or the club whose page is open
  const matchId = el.closest<HTMLElement>('[data-game-id]')?.dataset.gameId;
  const m = matchId ? model.snap.matches.find((x) => x.id === matchId) : undefined;
  const other = m && (m.h === id || m.a === id) ? (m.h === id ? m.a : m.h) : page.view === 'cal' || page.view === 'list' ? page.team : undefined;
  return [
    ...(here && page.view === 'cal' ? [] : [{ id: 'calendar', text: 'Open its calendar', go: () => c.onTeam!(id, page.day) }]),
    ...(here && page.view === 'list' ? [] : [{ id: 'list', text: 'Open its list of matches', go: () => c.onTeamList!(id) }]),
    ...(other && other !== id && model.followed.has(other) ? [{ id: 'compare', text: `Compare with ${model.team(other).short.trim()}`, go: () => c.onCompare!(id, other, m ? model.dayOf(m) : page.day, m?.id) }] : []),
    { id: 'compare-with', text: 'Compare with another club…', go: () => onCompareWith(id) },
  ];
}

function compLines(slug: string, c: FootyCtx, page: Page): Line[] {
  if (slug === WC_SLUG) return [{ id: 'page', text: 'Open its page', go: () => c.onCompPage!(slug) }];
  return [
    { id: 'page', text: 'Open its page: games and teams', go: () => c.onLeague!(slug, page.day) },
    { id: 'table', text: isLeague(slug) || isLpComp(slug) ? 'Open its table' : 'Open its rounds', go: () => c.onCompPage!(slug) },
  ];
}

function Menu({ title, kind, lines, x, y, onClose }: { title: string; kind: string; lines: Line[]; x: number; y: number; onClose: () => void }) {
  const menu = useRef<HTMLDivElement>(null);
  // its corner at the pointer, on the pointer's other side where the window ends
  useLayoutEffect(() => {
    const el = menu.current!;
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    el.style.left = `${Math.max(4, x + w > document.documentElement.clientWidth - 4 ? x - w : x)}px`;
    el.style.top = `${Math.max(4, y + h > window.innerHeight - 4 ? y - h : y)}px`;
    el.focus({ preventScroll: true });
  }, [x, y]);
  useEffect(() => {
    const outside = (e: Event) => { if (!menu.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return onClose();
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation(); // the menu alone, not what is under it
      onClose();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', key, true);
    window.addEventListener('scroll', outside, true);
    window.addEventListener('wheel', onClose, { passive: true });
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('scroll', outside, true);
      window.removeEventListener('wheel', onClose);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);
  return (
    <div ref={menu} className="fk-pop fk-menu fk-rc-menu" role="menu" tabIndex={-1} aria-label={title} data-testid="right-click-menu" data-kind={kind} data-capture-exclude="true" data-no-marquee="true"
      onKeyDown={menuKeys} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      <span className="fk-rc-title" data-testid="rc-title">{title}</span>
      {lines.map((l) => ('href' in l
        ? <a key={l.id} role="menuitem" className="fk-menu-line" href={l.href} target="_blank" rel="noopener noreferrer" data-testid={`rc-${l.id}`} onClick={() => setTimeout(onClose)}>{l.text} ↗</a>
        : 'go' in l
          ? <button key={l.id} type="button" role="menuitem" className="fk-menu-line" data-testid={`rc-${l.id}`} onClick={() => { onClose(); l.go(); }}>{l.text}</button>
          : <ActionLine key={l.id} text={l.text} testId={`rc-${l.id}`} run={l.copy} after={onClose} />))}
    </div>
  );
}

/** The menu for the whole widget: `onContextMenu` goes on its root, `node` inside it. `onCompareWith`: open a club's
 * calendar with its "Compare with…" box open. */
export function useRightClick(c: FootyCtx, page: Page, onCompareWith: (team: string) => void): { onContextMenu: (e: MouseEvent) => void; node: ReactNode } {
  const [at, setAt] = useState<{ thing: Thing; x: number; y: number; n: number }>();
  const close = useCallback(() => setAt(undefined), []);
  useEffect(close, [page, close]);
  const { model } = c;
  const known = useMemo(() => {
    const ids = new Set(model.snap.matches.map((m) => m.id));
    return { match: (id: string) => ids.has(id), team: (id: string) => model.followed.has(id), comp: (s: string) => isLeagueViewComp(s) || s === WC_SLUG };
  }, [model]);
  const onContextMenu = (e: MouseEvent) => {
    if (e.shiftKey || !(e.target instanceof Element)) return;
    const thing = thingAt(e.target, known);
    if (!thing) return close();
    e.preventDefault();
    closeSlatePopups();
    setAt({ thing, x: e.clientX, y: e.clientY, n: (at?.n ?? 0) + 1 });
  };
  // the lines as the page was when the menu opened
  const content = useMemo(() => {
    if (!at) return undefined;
    const { kind, id, el } = at.thing;
    if (kind === 'team') return { title: model.team(id).name, lines: teamLines(id, el, c, page, onCompareWith) };
    if (kind === 'comp') return { title: id === WC_SLUG ? 'World Cup' : model.comp(id).name, lines: compLines(id, c, page) };
    const m = withLive([model.snap.matches.find((x) => x.id === id)!], c.live)[0]!;
    return { title: `${model.team(m.h).short.trim()} × ${model.team(m.a).short.trim()} · ${dayLabel(model.dayOf(m))}`, lines: matchLines(m, el, c) };
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  return { onContextMenu, node: at && content && <Menu key={at.n} {...content} kind={at.thing.kind} x={at.x} y={at.y} onClose={close} /> };
}
