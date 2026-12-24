// The two popups: the season series (every meeting of two teams this season as clickable squares, the aggregate on a
// two-leg tie) and the quick standings (movable by its header, resizable by its edges and corners, place remembered
// in localStorage `fk:stpop:v1`, "↺" resets; like calendarkit's).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { shortDay } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { meetingWinner, seasonSeries, seriesStatus, type Meeting } from '../data/series';
import { matchUrl } from '../data/snapshot';
import { CompMark, StripCompIcon, TeamLink, TeamLogo } from './Bits';
import { notStarted } from '../data/position';
import { PAST_SEASONS_BACK, pastSeason, pastTies, tieKey, tieLine, type PastMeeting } from '../data/pastSeries';
import type { Model } from '../data/model';
import type { Match } from '../data/snapshot';
import { useFooty } from './ctx';
import { EDGES, useFloatBox } from './floatBox';
import { claimPopup, popScale, popScaleStyle, releasePopup, slatePopupLayer } from './popupGate';
import { createPortal } from 'react-dom';
import { SplitTable } from './SplitTable';

/** The season series popup: where, the chip that opened it (its match outlined). */
export interface SeriesOpen { a: string; b: string; x: number; y: number; /** the chip's top: the popup goes above it when there is no room below */ top?: number; current?: string; /** opened by hovering the chip (FK-37): closes when the pointer leaves */ hover?: boolean; /** FK-116: the host's --slate-pop-scale */ s?: number }

/** FK-37: how long the series popup stays after the pointer leaves the chip and the popup (calendarkit CK-6). */
export const SERIES_CLOSE_MS = 100;

/**
 * The season series popup's state for a widget (the app, the Slate part): `onSeries` opens it — on hover (FK-37,
 * calendarkit's chip popup: it stays while the pointer is on the chip or in the popup, closes SERIES_CLOSE_MS after
 * it leaves both) or pinned by a click (stays until Escape or a click outside); `onSeriesLeave` is the chip's leave.
 * No timer at rest: only the short close delay after the pointer leaves.
 */
export function useSeriesPopup(): { onSeries: (a: string, b: string, el: HTMLElement, current?: string, hover?: boolean) => void; onSeriesLeave: () => void; node: ReactNode } {
  const [open, setOpen] = useState<SeriesOpen | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hover = useRef(false);
  // FK-108: a hover window holds the page's one-window gate (another window opening closes it at once); a pinned one
  // does not
  const [close] = useState(() => { const c = () => { clearTimeout(timer.current); hover.current = false; releasePopup(c); setOpen(null); }; return c; });
  const stay = useCallback(() => clearTimeout(timer.current), []);
  const leave = useCallback(() => {
    clearTimeout(timer.current);
    if (hover.current) timer.current = setTimeout(close, SERIES_CLOSE_MS);
  }, [close]);
  const onSeries = useCallback((a: string, b: string, el: HTMLElement, current?: string, byHover = false) => {
    clearTimeout(timer.current);
    // a click pins the popup a hover opened; a hover never unpins a clicked one
    if (byHover && open && !hover.current && open.a === a && open.b === b && open.current === current) return;
    hover.current = byHover;
    if (byHover) claimPopup(close); else releasePopup(close);
    const r = el.getBoundingClientRect();
    setOpen({ a, b, x: r.left, y: r.bottom, top: r.top, current, hover: byHover, s: popScale(el) });
  }, [open, close]);
  useEffect(() => () => { clearTimeout(timer.current); releasePopup(close); }, [close]);
  // FK-108: in the host's layer when it gave one (an item over the cards never covers it), else inside the widget
  const node = useMemo(() => {
    if (!open) return null;
    const pop = <SeriesPopup open={open} onClose={close} onEnter={stay} onLeave={leave} />;
    const layer = slatePopupLayer();
    return layer ? createPortal(pop, layer) : pop;
  }, [open, close, stay, leave]);
  return { onSeries, onSeriesLeave: leave, node };
}

/** FK-78: an earlier season's meetings, loaded on the first ◀ (never before: the site must not get slower). */
type PastState = { year: number; meetings: PastMeeting[]; missing: string[] } | 'loading' | 'failed';
function usePastSeason(model: Model, a: string, b: string, back: number): PastState | undefined {
  const [st, setSt] = useState<{ key: string; v: PastState }>();
  const key = `${a}|${b}|${back}`;
  useEffect(() => {
    if (!back) return;
    let live = true;
    setSt({ key, v: 'loading' });
    import('../data/pastSeriesLoad').then((x) => x.loadPastSeason(model, a, b, back)).then((v) => live && setSt({ key, v }), () => live && setSt({ key, v: 'failed' }));
    return () => { live = false; };
  }, [model, a, b, back, key]);
  return back && st?.key === key ? st.v : back ? 'loading' : undefined;
}

/** One meeting's card: where (the home crest, "HOME × AWAY", FK-101), the winner and score when played, the date, the
 * competition's icon. The whole card searches the match on Google, in a new tab. */
function MeetingCard({ m, current, tie, past, compName, year }: { m: Match; current?: boolean; tie?: Meeting['tie']; past?: boolean; compName: string; year?: boolean }) {
  const { model } = useFooty();
  const abbr = (id: string) => model.team(id).abbr;
  const w = meetingWinner(m);
  const day = model.dayOf(m);
  const date = year ? `${shortDay(day)} ${day.slice(0, 4)}` : shortDay(day);
  const where = `${abbr(m.h)} × ${abbr(m.a)}${neutralVenue(m) ? ' (neutral ground)' : ''}`;
  const hi = Math.max(m.hs ?? 0, m.as ?? 0), lo = Math.min(m.hs ?? 0, m.as ?? 0);
  const pens = m.hp !== undefined && m.ap !== undefined ? ` (p ${Math.max(m.hp, m.ap)}–${Math.min(m.hp, m.ap)})` : '';
  const comp = `${compName}${m.r ? ` · ${m.r}` : ''}${m.leg ? ` · leg ${m.leg}` : ''}`;
  const label = w ? `${date}, ${where}: ${w === 'draw' ? `draw ${hi}–${lo}` : `${abbr(w)} won ${hi}–${lo}${pens}`}` : `${date}, ${where}: to come`;
  return (
    <a className={`fk-series-sq${w ? ' fk-series-played' : ' fk-series-next'}${current ? ' fk-series-current' : ''}${past ? ' fk-series-past' : ''}${past && tie ? ' fk-series-ko' : ''}`} href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer"
      data-testid="series-square" data-current={current || undefined} data-ko={past && tie ? 'true' : undefined} aria-label={`${label}. Search on Google`}
      title={`${comp}${tie ? `\nOver the two games: ${tie.agg[0]}-${tie.agg[1]}${tie.pens ? `, penalties ${tie.pens[0]}-${tie.pens[1]}` : ''}` : ''}\nSearch the match on Google`}>
      <span className="fk-series-match" data-testid="series-match"><TeamLogo id={m.h} size={18} />{where}</span>
      {w && <span className="fk-series-win">{w === 'draw' ? 'Draw' : abbr(w)}</span>}
      {w && <span className="fk-series-score" data-testid="series-score">{hi}–{lo}{pens}</span>}
      <span className="fk-series-date">{date}</span>
      <span className="fk-series-comp">{past ? <StripCompIcon slug={m.c} /> : <CompMark m={m} />}</span>
    </a>
  );
}

/** FK-33: calendarkit's season series popup ("G2/4"): a header "A – B · N meetings" with the series' state on the
 * right, one card per meeting across all competitions, oldest first (where: the home crest and "AWAY @ HOME"; played:
 * the winner and score; the date; the match that opened it outlined). A card searches the match on Google.
 * FK-78: ◀ season ▶ in the header shows the two seasons before (every competition with free past data, loaded on the
 * first ◀); a past knockout meeting is drawn in its own colour, with its tie's line and "View tie" (History, FK-64). */
export function SeriesPopup({ open, onClose, onEnter, onLeave }: { open: SeriesOpen; onClose: () => void; onEnter?: () => void; onLeave?: () => void }) {
  const { model, onTeam, onHistory } = useFooty();
  const ref = useRef<HTMLDivElement>(null);
  const [back, setBack] = useState(0);
  // FK-78: never off the window: below the chip when it fits, else above it, else pinned to the window's bottom
  const [size, setSize] = useState({ w: 0, h: 0 });
  // FK-116: drawn at the host's --slate-pop-scale, placed by its drawn size
  const s = open.s ?? 1;
  const past = usePastSeason(model, open.a, open.b, back);
  useLayoutEffect(() => setSize({ w: ref.current?.offsetWidth ?? 0, h: ref.current?.offsetHeight ?? 0 }), [back, past, open]);
  useEffect(() => {
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [onClose]);
  const meetings = seasonSeries(model, open.a, open.b);
  const pastList = typeof past === 'object' ? past.meetings : undefined;
  const ta = model.team(open.a), tb = model.team(open.b);
  const abbr = (id: string) => model.team(id).abbr;
  const shownCount = back ? pastList?.length : meetings.length;
  const seasonName = back ? pastSeason(model, open.a, open.b, back).label : calendarThisSeason(model, open.a, open.b);
  const name = (id: string) => (onTeam && model.followed.has(id)
    ? <button type="button" className="fk-series-team" onClick={() => { onTeam(id, meetings[0] ? model.dayOf(meetings[0].m) : model.firstDay); onClose(); }} title={`${model.team(id).name}: open its calendar`}>{abbr(id)}</button>
    : <span title={model.team(id).name}>{abbr(id)}</span>);
  const status = !back ? seriesStatus(meetings, open.a, open.b, abbr)
    : past === 'failed' ? 'Could not load' : past === 'loading' || !pastList ? 'Loading…'
      : pastList.length ? seriesStatus(pastList.map((p) => ({ m: p.m })), open.a, open.b, abbr) : 'They did not meet';
  const ties = pastList ? pastTies(pastList) : [];
  const compName = (slug: string) => model.comp(slug).name;
  return (
    <div ref={ref} className="fk-pop fk-series-pop" role="dialog" aria-label={`${ta.abbr} – ${tb.abbr}, ${seasonName}`} data-testid="series-popup" data-hover={open.hover || undefined} onMouseEnter={onEnter} onMouseLeave={onLeave} style={{ left: Math.max(8, Math.min(open.x, innerWidth - size.w * s - 8)), top: popupTop(open, size.h * s), ...popScaleStyle(s, '720px') }}>
      <div className="fk-series-head">
        <span className="fk-series-title">{name(open.a)} – {name(open.b)}<span data-testid="series-count">{shownCount === undefined ? '' : ` · ${shownCount} meeting${shownCount === 1 ? '' : 's'}`}</span></span>
        <span className="fk-series-seasons" role="group" aria-label="Season">
          <button type="button" className="fk-series-step" disabled={back >= PAST_SEASONS_BACK} onClick={() => setBack(back + 1)} aria-label="Season before" title="The season before" data-testid="series-prev-season">◀</button>
          <span className="fk-series-season" data-testid="series-season">{seasonName}</span>
          <button type="button" className="fk-series-step" disabled={back === 0} onClick={() => setBack(back - 1)} aria-label="Season after" title="The season after" data-testid="series-next-season">▶</button>
        </span>
        <span className="fk-series-status" data-testid="series-status">{status}</span>
      </div>
      <div className="fk-series-row">
        {!back
          ? meetings.map(({ m, tie }) => <MeetingCard key={m.id} m={m} tie={tie} current={m.id === open.current} compName={compName(m.c)} />)
          : pastList?.map((p) => <MeetingCard key={p.m.id} m={p.m} past year compName={compName(p.comp)}
            tie={p.tie && { agg: p.tie.a === open.a ? [p.tie.goalsA, p.tie.goalsB] : [p.tie.goalsB, p.tie.goalsA], pens: p.tie.pensA !== undefined && p.tie.pensB !== undefined ? (p.tie.a === open.a ? [p.tie.pensA, p.tie.pensB] : [p.tie.pensB, p.tie.pensA]) : undefined }} />)}
      </div>
      {back > 0 && pastList && !pastList.length && <p className="fk-muted fk-series-note" data-testid="series-none">{ta.abbr} and {tb.abbr} did not play each other in {seasonName}{typeof past === 'object' && past.missing.length ? ' (in the competitions we have)' : ''}.</p>}
      {ties.map(({ comp, tie }) => (
        <div key={`${comp}-${tie.round}`} className="fk-series-tie" data-testid="series-tie">
          <span className="fk-series-tie-dot" aria-hidden="true" />
          <span data-testid="series-tie-line">{tieLine(tie, compName(comp), abbr)}</span>
          {onHistory && <button type="button" className="fk-series-view" data-testid="series-view-tie" title={`Open ${compName(comp)} ${seasonName} in History, on this tie`}
            onClick={() => { onHistory(comp, (past as { year: number }).year, tieKey(tie.a, tie.b)); onClose(); }}>View tie</button>}
        </div>
      ))}
      {back > 0 && typeof past === 'object' && past.missing.length > 0 && (
        <p className="fk-muted fk-series-note" data-testid="series-missing">No free past data for {past.missing.map(compName).join(', ')}: meetings there in {seasonName} are not shown.</p>
      )}
    </div>
  );
}

/** Below the chip if it fits; else above it if that fits; else as low as the window allows (never above its top). */
export const popupTop = (open: Pick<SeriesOpen, 'y' | 'top'>, height: number, winH = innerHeight): number => {
  if (open.y + 6 + height <= winH - 8) return open.y + 6;
  if (open.top !== undefined && open.top - 6 - height >= 8) return open.top - 6 - height;
  return Math.max(8, winH - 8 - height);
};

/** This season's name, as the clubs' league says it ("2026" in Brazil, "2026-27" in Europe). */
const calendarThisSeason = (model: Model, a: string, b: string) => pastSeason(model, a, b, 0).label;

export const STANDINGS_BOX_KEY = 'fk:stpop:v1';
const MIN = { w: 380, h: 220 };

/** Tables a club appears in, its league first. */
function tablesFor(model: ReturnType<typeof useFooty>['model'], team?: string): string[] {
  const all = Object.keys(model.snap.tables);
  const league = team ? model.clubById.get(team)?.league : undefined;
  const mine = all.filter((s) => model.snap.tables[s]!.some((t) => t.rows.some((r) => r.team === team)));
  const rest = all.filter((s) => !mine.includes(s));
  return [...(league && mine.includes(league) ? [league] : []), ...mine.filter((s) => s !== league), ...rest];
}

export function StandingsPopup({ team, onClose }: { team?: string; onClose: () => void }) {
  const { model, now } = useFooty();
  const order = tablesFor(model, team);
  const [slug, setSlug] = useState(order[0]);
  useEffect(() => setSlug(tablesFor(model, team)[0]), [model, team]);
  const { ref, style, dragProps, edgeProps, reset } = useFloatBox(STANDINGS_BOX_KEY, MIN);
  const tables = slug ? model.snap.tables[slug] ?? [] : [];
  const shown = tables.length > 1 && team ? tables.filter((t) => t.rows.some((r) => r.team === team)) : tables;
  const day = new Intl.DateTimeFormat('en-CA').format(now);
  // No scrolling box inside: the popup grows with its tables (they split to fit its width). Taller than the window,
  // it stops being pinned to the window and sits on the page, so the page scrolls to its end; the margin keeps it
  // where it was on screen.
  const [tall, setTall] = useState<number>();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const over = el.offsetHeight > window.innerHeight - 16;
    if (over && tall === undefined) setTall(window.scrollY);
    else if (!over && tall !== undefined && el.offsetHeight < window.innerHeight - 80) setTall(undefined);
  }, [ref, tall, slug, team, style]);
  return (
    <div ref={ref} className={`fk-float fk-standings${tall !== undefined ? ' fk-float-tall' : ''}`} style={tall !== undefined ? { ...style, marginTop: tall } : style} role="dialog" aria-label="Quick standings" data-testid="standings-popup" data-no-marquee="true" data-capture-exclude="true">
      <div className="fk-float-head" {...dragProps}>
        <span className="fk-float-title">Standings</span>
        <span className="fk-float-tools">
          <button type="button" className="fk-icon" title="Reset place and size" onClick={reset}>↺</button>
          <button type="button" className="fk-icon fk-float-close" title="Close" aria-label="Close" onClick={onClose}>×</button>
        </span>
      </div>
      <div className="fk-float-body">
        {/* FK-65: every competition visible as a chip, not a <select> */}
        <div className="fk-chips fk-st-chips" role="radiogroup" aria-label="Competition" data-testid="standings-comps">
          {order.map((c) => <button key={c} type="button" role="radio" aria-checked={c === slug} className={c === slug ? 'fk-chip-btn fk-chip-on' : 'fk-chip-btn'} data-value={c} data-text={model.comp(c).name} onClick={() => setSlug(c)}>{model.comp(c).name}</button>)}
        </div>
        {shown.map((t) => (
          <SplitTable key={t.name} className="fk-table" bound="parent" testId="standings-split" caption={shown.length > 1 || tables.length > 1 ? t.name : undefined}
            head={<tr><th>#</th><th className="fk-tl">Team</th><th title="Points">Pts</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th></tr>}
            rows={t.rows.map((r) => (
                <tr key={r.team} className={r.team === team ? 'fk-me' : undefined}>
                  <td className="fk-rank" style={r.zc ? { boxShadow: `inset 3px 0 ${r.zc}` } : undefined} title={r.zone}>{notStarted(t.rows) ? '–' : r.rank}</td>
                  <td className="fk-tl"><TeamLink id={r.team} day={day} label="short" logoSize={16} /></td>
                  <td className="fk-pts" data-testid="pts">{r.pts}</td><td>{r.p}</td><td>{r.w}</td><td>{r.d}</td><td>{r.l}</td><td>{r.gf}</td><td>{r.ga}</td><td>{r.gf - r.ga > 0 ? '+' : ''}{r.gf - r.ga}</td>
                </tr>
              ))} />
        ))}
        <p className="fk-muted fk-pop-foot">ESPN's table as of the last snapshot ({new Date(model.snap.generatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}). Zone colours are ESPN's.</p>
      </div>
      {EDGES.map((e) => <span key={e} className={`fk-edge fk-edge-${e}`} {...edgeProps(e)} />)}
    </div>
  );
}
