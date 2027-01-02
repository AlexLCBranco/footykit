// The small parts every view shares: team logo and link, competition mark, form squares, score, and the one-line
// match ("time [comp] [form] logo AWAY 2 @ 1 HOME logo [form]"). Click rule: a team (name or logo) opens its Team
// Calendar; the match (score, "@", time) opens a Google search for it in a new tab. Nothing with a pointer cursor is dead.

import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { compColor } from '../data/compColors';
import { compLogoUrl } from '../address';
import { CREST_TEXT_BOX, crestText, crestTextLength, logoSources } from '../data/crest';
import { formAt, noResults, noResultsText, playedUpTo, recordText, type FormLine } from '../data/form';
import { squareResult } from '../data/stripLook';
import { haWords } from '../data/homeAway';
import { HaMark } from './HaMark';
import { emptyWindowText, stripGame, stripWindows, windowLabel, type StripGame, type StripWindow } from '../data/strip';
import { kickoffTime, isPlayed, shortDay } from '../data/model';
import { neutralVenue } from '../data/neutral';
import { leaguePosition, matchPlace, placeTip, usePlaceMode } from '../data/position';
import { ordinal } from '../data/tags';
import { seasonSeries } from '../data/series';
import { googleMatchUrl, matchUrl, type Match } from '../data/snapshot';
import { compLabel, roundText } from '../data/compLabel';
import { markFor } from '../data/compContext';
import { CompPopup } from './CompPopup';
import { isLeagueViewComp } from './page';
import { hasCompPage } from '../data/compPage';
import { useFooty } from './ctx';
import { byKeyboard, createHoverGate, hoverAnchor, type HoverAnchor } from './hoverRule';
import { popScale } from './popupGate';
import { DerbyTag, TeamTags } from './Tags';
import { StreakChip } from './Streak';

/** FK-109: the picture to show for a team, moving on to the next source when one fails (`logoSources`); undefined
 * once none is left. The count is kept per team, so a reused part showing another team starts again. */
export function useLogo(id: string): [string | undefined, () => void] {
  const [miss, setMiss] = useState({ id, n: 0 });
  const n = miss.id === id ? miss.n : 0;
  return [logoSources(id)[n], () => setMiss({ id, n: n + 1 })];
}

/** A team's logo straight on the dark background (FK-100); a plain ring when no picture exists anywhere. */
export function TeamLogo({ id, size = 20 }: { id: string; size?: number }) {
  const [src, next] = useLogo(id);
  return (
    <span className="fk-logo" style={{ width: size, height: size }} aria-hidden="true">
      {src && <img key={src} src={src} alt="" width={size} height={size} loading="lazy" decoding="async" onError={next} />}
    </span>
  );
}

/** FK-109: a club's short name in place of its badge, when no picture exists anywhere: drawn inside a fixed box and
 * squeezed to fit it, so it is never cut and never covers what sits beside it. */
export function CrestText({ text, title, team }: { text: string; title?: string; team?: string }) {
  const { w, h } = CREST_TEXT_BOX;
  return (
    <svg className="fk-crest-text" data-testid="crest-text" data-team={team} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title ?? text}>
      <text x={w / 2} y={h / 2} dominantBaseline="central" textAnchor="middle" textLength={crestTextLength(text)} lengthAdjust="spacingAndGlyphs">{text}</text>
    </svg>
  );
}

/** Name and/or logo of a team, a link to its Team Calendar. `label`: abbr (default), short or full name. `match`: the match
 * the name is on: three dots after the name show the club's matches around that one (FK-158, ClubAround.tsx; the app
 * only). FK-165: the dots, never the name. */
export function TeamLink({ id, day, label = 'abbr', logo = 'before', logoSize, className = '', match }: { id: string; day: string; match?: string; label?: 'abbr' | 'short' | 'name' | 'none'; logo?: 'before' | 'after' | 'none'; logoSize?: number; className?: string }) {
  const { model, onTeam, teamHref } = useFooty();
  const t = model.team(id);
  const followed = model.followed.has(id);
  const text = label === 'abbr' ? t.abbr : label === 'short' ? t.short : label === 'name' ? t.name : '';
  const dots = match && text && followed && onTeam;
  const img = logo !== 'none' && <TeamLogo id={id} size={logoSize} />;
  const content = (
    <>
      {logo === 'before' && img}
      {text && <span className="fk-team-name">{text}</span>}
      {dots && <span className="fk-around-dots" data-around={`${id}|${match}`} data-testid="around-dots" data-capture-exclude="true" title="" aria-hidden="true"><i /><i /><i /></span>}
      {logo === 'after' && img}
    </>
  );
  // Only followed clubs have a Team Calendar; another team's name is plain text with its full name on hover.
  if (!followed || (!onTeam && !teamHref)) return <span className={`fk-team fk-team-plain ${className}`} title={t.name} data-rc-team={id}>{content}</span>;
  if (!onTeam && teamHref) {
    return (
      <a className={`fk-team fk-team-link ${className}`} href={teamHref(id, day)} target="_blank" rel="noopener noreferrer" title={`${t.name} — open its calendar`} data-team={t.abbr} draggable={false} onClick={(e) => e.stopPropagation()}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" className={`fk-team fk-team-link ${className}`} title={`${t.name} — open its calendar`} data-team={t.abbr} data-rc-team={id} onClick={(e) => { e.stopPropagation(); onTeam!(id, day); }}>
      {content}
    </button>
  );
}

/** The competition's small logo; its code and full name on hover. A code badge when there is no logo file.
 * `showName`: the name spelled out after the logo, in a fixed-width cell (list rows, so the team columns line up;
 * a long name ends in "…", the tooltip keeps it whole). FK-134: with the name, the match's round after it in its own
 * column (useRoundColumn: the list picks the full or the short text); `round` without the name (the Slate's cards): the
 * short round as a small chip after the logo. Either is part of the competition's link. */
export function CompMark({ m, showName = false, to = 'league', round: roundChip = false }: { m: Match; showName?: boolean; /** FK-110: what a click opens: the League view (FK-46), or the competition's own page (the Slate's cards) */ to?: 'league' | 'page'; /** FK-134: the short round after the logo */ round?: boolean }) {
  const { model, onLeague, onCompPage, compHref, onRules } = useFooty();
  const slug = m.c;
  const c = model.comp(slug);
  const [failed, setFailed] = useState(false);
  // FK-46: the competition and the match's round or stage ("Brasileirão · ~Round 35", "Copa do Brasil · Semi-final, 1st leg")
  const label = compLabel(model.snap, m, c.name);
  const round = showName || roundChip ? roundText(model.snap, m) : undefined;
  const chip = !showName && !!round;
  // FK-46: a click opens the League view on this competition and the match's day (competitions it has)
  // FK-82: the hover pop-up (label, then the table or tie) instead of the browser's tooltip; gone as the pointer leaves
  const [hover, setHover] = useState<{ at: HoverAnchor; s: number }>();
  const [gate] = useState(() => createHoverGate(() => null, () => setHover(undefined)));
  const { close } = gate;
  useEffect(() => close, [close]);
  // FK-82: a click also tells the League view which rows or tie to outline
  const href = to === 'page' && !onCompPage ? compHref?.(slug) : undefined;
  const open = to === 'page'
    ? (onCompPage && hasCompPage(slug) ? (e: MouseEvent) => { e.stopPropagation(); close(); onCompPage(slug); } : href ? (e: MouseEvent) => { e.stopPropagation(); close(); } : undefined)
    : onLeague && isLeagueViewComp(slug) ? (e: MouseEvent) => { e.stopPropagation(); close(); onLeague(slug, model.dayOf(m), markFor(model.snap, m)); } : undefined;
  const clickHint = !open ? undefined : to === 'page' ? `Click: the ${c.name} page${href ? ' (in a new tab)' : ''}` : `Click: ${c.name} in the League view`;
  // FK-128: the pop-up takes no pointer (it follows the icon), so the rules open with a key while the icon is hovered
  const rulesKey = !!onRules && !!hover;
  useEffect(() => {
    if (!rulesKey) return;
    const key = (e: KeyboardEvent) => { if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) { close(); onRules!(slug, model.dayOf(m)); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [rulesKey, onRules, slug, model, m, close]);
  const hint = onRules ? [clickHint, `Press R: how the ${c.name} works (the rules)`].filter(Boolean).join('\n') : clickHint;
  const title = hint ? `${label}\n${hint}` : label;
  const hoverProps = { onMouseEnter: (e: MouseEvent<HTMLElement>) => { const el = e.currentTarget; gate.rest(el, () => setHover({ at: hoverAnchor(el), s: popScale(el) })); }, onMouseLeave: close };
  // FK-165: in a row the logo alone opens it: the name's column is mostly empty space
  const onMark = showName || (!open && !chip);
  const pop = hover && <CompPopup m={m} at={hover.at} scale={hover.s} label={label} hint={hint} />;
  const mark = (
    <span className={`fk-comp fk-comp-${c.kind}`} data-rc-comp={slug} data-comp={showName ? undefined : c.code} data-testid={showName ? undefined : 'comp-mark'} {...(onMark ? hoverProps : {})}>
      {failed ? <span className="fk-comp-code">{c.code}</span> : <img src={compLogoUrl(slug)} alt={c.code} width={16} height={16} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
      {onMark && pop}
    </span>
  );
  const inner = showName
    ? <>{mark}<span className="fk-comp-name" data-testid="comp-name" title={label}>{c.name}</span>
      <span className="fk-comp-round" data-testid="comp-round" data-round-full={round?.full} data-round-short={round?.short}>
        {round && <><span className="fk-round-full">{round.full}</span><span className="fk-round-short">{round.short}</span></>}
      </span></>
    : chip ? <>{mark}<span className="fk-comp-round-chip" data-testid="comp-round">{round.short}</span></> : mark;
  if (href) {
    return (
      <a className={`fk-comp-btn${showName ? ' fk-comp-named' : chip ? ' fk-comp-chipped' : ''}`} href={href} target="_blank" rel="noopener noreferrer" aria-label={title} data-comp={c.code} data-testid="comp-link" draggable={false} onClick={open} {...(onMark ? {} : hoverProps)}>
        {inner}
        {!onMark && pop}
      </a>
    );
  }
  if (open) {
    return (
      <button type="button" className={`fk-comp-btn${showName ? ' fk-comp-named' : chip ? ' fk-comp-chipped' : ''}`} aria-label={title} data-comp={c.code} data-rc-comp={slug} data-testid="comp-link" onClick={open} {...(onMark ? {} : hoverProps)}>
        {inner}
        {!onMark && pop}
      </button>
    );
  }
  if (!showName && !chip) return mark;
  return <span className={`fk-comp-named${chip ? ' fk-comp-chipped' : ''}`} aria-label={title} data-comp={c.code} data-rc-comp={slug} {...(onMark ? {} : hoverProps)}>{inner}{!onMark && pop}</span>;
}

const RESULT_TEXT = { W: 'win', D: 'draw', L: 'defeat' } as const;

/** FK-124: a strip square's game, by the app's one rule for a game click (FK-91: the Google search, a new tab); the same
 * address as matchUrl gives that match. */
export const stripGameUrl = (model: { team: (id: string) => { name: string } }, teamId: string, g: StripGame) =>
  googleMatchUrl(model.team(g.home ? teamId : g.opp).name, model.team(g.home ? g.opp : teamId).name, g.day);
/** FK-124: a square's own click opens its game and nothing else (not the strip's window or standings). */
const stopClick = (e: MouseEvent) => e.stopPropagation();

/** Last 5 results as squares (oldest first); record, streak and runs in the tooltip; a click opens the standings. */
export function FormSquares({ line, teamId }: { line: FormLine; teamId: string }) {
  const { model, onStandings } = useFooty();
  const t = model.team(teamId);
  const none = noResults(model, teamId);
  const tip = none ? noResultsText(model, teamId) : [
    `${t.name}: last ${line.last5.length} — ${line.last5.map((r) => RESULT_TEXT[r]).join(', ') || 'no match played'}`,
    `League record ${recordText(line.record)} (W-D-L)`,
    line.streak && `Streak ${line.streak}${line.unbeaten ? ` · unbeaten in ${line.unbeaten}` : ''}${line.winless ? ` · winless in ${line.winless}` : ''}`,
    onStandings && 'Click: standings',
  ].filter(Boolean).join('\n');
  const squares = Array.from({ length: 5 }, (_, i) => {
    const r = line.last5[i - (5 - line.last5.length)];
    return <span key={i} className={`fk-form-sq${r ? ` fk-form-${r}` : ''}`} />;
  });
  // a host without the standings popup (the Slate part): plain squares, nothing clickable that does nothing
  // FK-102: the standings open only for a team in a table the app has
  if (!onStandings || !leaguePosition(model, teamId)) return <span className="fk-form fk-form-plain" title={tip} data-testid="form" data-none={none || undefined}>{squares}</span>;
  return (
    <button type="button" className="fk-form" title={tip} data-testid="form" onClick={(e) => { e.stopPropagation(); onStandings(teamId); }}>
      {squares}
    </button>
  );
}

/**
 * FK-47: the Slate card's strip by window — five slots, one window each (midweek Tue–Thu, weekend Fri–Mon): 2 windows
 * before, this match's window in the middle (accent colour, the competition's icon), 2 after. Played: the opponent's
 * crest on green / grey / red; to come: outlined; H / A (or a house / plane) in its corner (FK-103). A window without a match: a dashed "–" slot.
 * A window with two matches splits its slot. Hover a slot for its window; a click opens the standings.
 * FK-48: ◀ ▶ at the strip's ends, beside the slots (their room is kept; shown only while the pointer is on the strip), move it
 * one window earlier / later; a click on this match's square (or a reload: the shift is not kept) centres it again.
 */
export function FormGames({ m, teamId }: { m: Match; teamId: string }) {
  const { model, onStandings, onWindow } = useFooty();
  const [shift, setShift] = useState(0);
  const t = model.team(teamId);
  const line = formAt(model, teamId, m);
  const windows = stripWindows(model, teamId, m, shift);
  // FK-86: the hover names each game's competition (its border colour says it too)
  const text = (g: StripGame) => `${g.now ? `this match${g.r ? `, ${squareResult(g)!.words}` : ''}` : g.r ? squareResult(g)!.words : 'next'} ${haWords(g.home)} ${model.team(g.opp).name} (${shortDay(g.day)}, ${model.comp(g.c).name})`;
  const windowText = (w: StripWindow) => (w.games.length ? `${windowLabel(w)}: ${w.games.map(text).join(', ')}` : emptyWindowText(w));
  const tip = [
    shift ? `${t.name}: ${Math.abs(shift)} window${Math.abs(shift) > 1 ? 's' : ''} ${shift < 0 ? 'earlier' : 'later'} (click this match to centre)` : `${t.name}: the 2 windows before this match's, its own, the 2 after`,
    ...windows.map(windowText),
    `League record ${recordText(line.record)} (W-D-L)`,
    line.streak && `Streak ${line.streak}`,
    onWindow ? "Click a window: its days on the club's calendar" : onStandings && 'Click: standings',
  ].filter(Boolean).join('\n');
  // FK-86: the border tells the competition: one grey for every league match, a colour per cup; this match keeps the accent
  const square = (g: StripGame, half: boolean) => {
    const cup = g.now ? undefined : compColor(g.c);
    const res = squareResult(g);
    // FK-124: every square is its game's link; this match's square, while the strip is moved, centres it instead
    const click = (e: MouseEvent) => { e.stopPropagation(); if (shift && g.now) { e.preventDefault(); setShift(0); } };
    return (
    <a key={g.id} href={stripGameUrl(model, teamId, g)} target="_blank" rel="noopener noreferrer" draggable={false} onClick={click} data-match={g.id} className={`fk-fg-sq${half ? ' fk-fg-half' : ''}${g.now ? ' fk-fg-this' : g.r ? ` fk-form-${g.r}` : ' fk-fg-next'}${g.now ? '' : cup ? ' fk-fg-cup' : ' fk-fg-league'}`} style={cup ? ({ '--fk-cup': cup } as CSSProperties) : undefined} data-testid="form-game" data-comp={g.c} data-border={g.now ? undefined : (cup ?? 'league')} data-result={g.r} data-home={g.home || undefined} data-now={g.now || undefined}>
      {g.now ? <StripCompIcon slug={g.c} /> : <GameCrest id={g.opp} />}
      <HaMark home={g.home} />
      {/* FK-93: the result on show without pointing: a tab in the result's colour with the score on it (the team's
          goals first); the same in words for a screen reader, and in the hover */}
      {res && <span className="fk-fg-score" data-testid="form-score" aria-label={res.words}>{res.score}</span>}
    </a>
    );
  };
  const slots = windows.map((w) => {
    const now = w.games.some((g) => g.now);
    const side = w.offset < 0 ? 'before' : w.offset > 0 ? 'after' : 'now';
    if (!w.games.length) {
      return (
        <span key={w.start} className="fk-fg fk-fg-empty" data-testid="strip-slot" data-window={w.start} data-side={side} data-state={w.state} title={`${emptyWindowText(w)}${onWindow ? WINDOW_CLICK : ''}`}>
          <span className="fk-fg-sq fk-fg-free">–</span>
        </span>
      );
    }
    const games = w.games.slice(0, 2);
    return (
      <span key={w.start} className={`fk-fg${now ? ' fk-fg-now' : ''}`} data-testid="strip-slot" data-window={w.start} data-side={side} data-count={w.games.length} title={`${windowText(w)}${onWindow ? WINDOW_CLICK : ''}`}>
        {games.length === 1 ? square(games[0]!, false) : <span className="fk-fg-split">{games.map((g) => square(g, true))}</span>}
      </span>
    );
  });
  // a click beside the squares (a window without a match, a slot's edge): that window on the club's calendar, else the
  // standings. FK-124: the squares are links, so the strip is no longer one button (a link can't sit in a button).
  const onClick = (e: MouseEvent) => {
    e.stopPropagation();
    const slot = (e.target as HTMLElement).closest<HTMLElement>('[data-window]');
    if (onWindow && slot) onWindow(teamId, slot.dataset.window!);
    else onStandings?.(teamId);
  };
  const strip = <span className={`fk-form fk-form-games${onStandings || onWindow ? '' : ' fk-form-plain'}`} title={tip} data-testid="form" data-shift={shift} onClick={onStandings || onWindow ? onClick : undefined}>{slots}</span>;
  const arrow = (dir: -1 | 1) => (
    <button type="button" className={`fk-fgstrip-arrow fk-fgstrip-${dir < 0 ? 'prev' : 'next'}`} data-testid={`strip-${dir < 0 ? 'prev' : 'next'}`} data-capture-exclude="true"
      aria-label={`${t.name}: one window ${dir < 0 ? 'earlier' : 'later'}`} title={`One window ${dir < 0 ? 'earlier' : 'later'}`}
      onClick={(e) => { e.stopPropagation(); setShift(shift + dir); }}>
      {/* a drawn triangle, centred in a square's height (a ◀ ▶ glyph sits on the text baseline, below the squares' middle) */}
      <svg viewBox="0 0 6 8" width="5" height="7" aria-hidden="true"><path d={dir < 0 ? 'M6 0V8L0 4Z' : 'M0 0V8L6 4Z'} fill="currentColor" /></svg>
    </button>
  );
  return <span className={`fk-fgstrip${shift ? ' fk-fgstrip-moved' : ''}`} data-testid="strip">{arrow(-1)}{strip}{arrow(1)}</span>;
}

const WINDOW_CLICK = '\nClick: show it on the calendar';

/** FK-102: the Slate card's games slot for a team that is not followed. It has no calendar of windows (only the
 * followed clubs have every match to come), so it shows its last 5 played games (through this match once played):
 * the same squares in the same room as FormGames, so both sides of a card have one shape. Five empty grey squares
 * when the source gives no result. */
export function LastFiveGames({ m, teamId }: { m: Match; teamId: string }) {
  const { model } = useFooty();
  const t = model.team(teamId);
  const games = playedUpTo(model, teamId, m).slice(-5).map((x) => stripGame(model, teamId, x));
  const line = formAt(model, teamId, m);
  const text = (g: StripGame) => `${shortDay(g.day)}: ${squareResult(g)!.words} ${haWords(g.home)} ${model.team(g.opp).name} (${model.comp(g.c).name})`;
  const tip = games.length
    ? [`${t.name}: the last ${games.length} played, all competitions`, ...games.map(text), line.streak && `Streak ${line.streak}`].filter(Boolean).join('\n')
    : noResultsText(model, teamId);
  const slots = Array.from({ length: 5 }, (_, i) => {
    const g = games[i - (5 - games.length)];
    if (!g) return <span key={`none${i}`} className="fk-fg fk-fg-empty" data-testid="strip-slot" data-none="true"><span className="fk-fg-sq fk-fg-none" /></span>;
    const cup = compColor(g.c);
    const res = squareResult(g)!;
    return (
      <span key={g.id} className="fk-fg" data-testid="strip-slot">
        <a href={stripGameUrl(model, teamId, g)} target="_blank" rel="noopener noreferrer" draggable={false} onClick={stopClick} data-match={g.id} className={`fk-fg-sq fk-form-${g.r}${cup ? ' fk-fg-cup' : ' fk-fg-league'}`} style={cup ? ({ '--fk-cup': cup } as CSSProperties) : undefined} data-testid="form-game" data-comp={g.c} data-border={cup ?? 'league'} data-result={g.r} data-home={g.home || undefined}>
          <GameCrest id={g.opp} />
          <HaMark home={g.home} />
          <span className="fk-fg-score" data-testid="form-score" aria-label={res.words}>{res.score}</span>
        </a>
      </span>
    );
  });
  // the room of FormGames' arrows is kept (empty), so the squares sit at the same x as on a followed club's row
  const room = <span className="fk-fgstrip-arrow fk-fgstrip-room" aria-hidden="true" />;
  return <span className="fk-fgstrip fk-last5" data-testid="strip" data-last5="true">{room}<span className="fk-form fk-form-games fk-form-plain" title={tip} data-testid="form" data-none={games.length ? undefined : true}>{slots}</span>{room}</span>;
}

/** FK-47: the competition's icon in the middle slot (its code when there is no logo file). */
export function StripCompIcon({ slug }: { slug: string }) {
  const { model } = useFooty();
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="fk-fg-name">{model.comp(slug).code}</span>;
  return <img src={compLogoUrl(slug)} alt={model.comp(slug).code} width={14} height={14} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

/** A game square's badge: the opponent's own logo file, else ESPN's picture of it, else its short name drawn to fit
 * (FK-109). */
export function GameCrest({ id, size = 16 }: { id: string; size?: number }) {
  const { model } = useFooty();
  const [src, next] = useLogo(id);
  const t = model.team(id);
  if (!src) return <CrestText text={crestText(t)} title={t.name} team={id} />;
  return <img key={src} src={src} alt={t.abbr} width={size} height={size} loading="lazy" decoding="async" data-testid="crest-img" data-team={id} onError={next} />;
}

/** FK-28: a team's current place in its domestic league, small and muted beside its name ("3rd"); nothing for a team
 * in no followed league's table. */
export function LeaguePos({ id }: { id: string }) {
  const { model, onLeagueTable } = useFooty();
  const p = leaguePosition(model, id);
  if (!p) return null;
  const tip = `${model.team(id).name}: ${ordinal(p.rank)} of ${p.teams} in the ${model.comp(p.league).name} now`;
  // FK-123: a click opens that league's table with the team's row marked (the address carries the team)
  if (!onLeagueTable) return <span className="fk-pos" data-testid="league-pos" title={tip}>{ordinal(p.rank)}</span>;
  return (
    <button type="button" className="fk-pos fk-pos-btn" data-testid="league-pos" data-comp={p.league} data-pos-team={model.team(id).abbr} title={`${tip}\nClick to open that table.`} onClick={(e) => { e.stopPropagation(); onLeagueTable(p.league, id); }}>
      {ordinal(p.rank)}
    </button>
  );
}

/** FK-94: the place on a Slate card: in the match's own table or the home league (the Slate's "Place" switch). A place
 * that is not from the home league has that competition's small icon in front; the hover says both; a click opens
 * the table the number is from, with the team's row outlined. */
export function MatchPos({ m, id }: { m: Match; id: string }) {
  const { model, onLeague } = useFooty();
  const how = usePlaceMode();
  const [noIcon, setNoIcon] = useState(false);
  const p = matchPlace(model, m, id, how);
  if (!p) return null;
  const slug = p.shown.comp;
  const open = onLeague && isLeagueViewComp(slug) ? (e: MouseEvent) => { e.stopPropagation(); onLeague(slug, model.dayOf(m), { kind: 'rows', teams: [id, id] }); } : undefined;
  const tip = `${placeTip(model.team(id).name, p, (c) => model.comp(c).name)}${open ? '\nClick to open that table.' : ''}`;
  const inner = (
    <>
      {p.from === 'comp' && (noIcon
        ? <span className="fk-pos-code" data-testid="pos-icon">{model.comp(slug).code}</span>
        : <img className="fk-pos-icon" data-testid="pos-icon" src={compLogoUrl(slug)} alt={model.comp(slug).name} width={10} height={10} loading="lazy" decoding="async" onError={() => setNoIcon(true)} />)}
      {ordinal(p.shown.rank)}
    </>
  );
  const props = { className: `fk-pos fk-pos-match${open ? ' fk-pos-btn' : ''}`, 'data-testid': 'league-pos', 'data-from': p.from, 'data-comp': slug, title: tip };
  return open ? <button type="button" {...props} onClick={open}>{inner}</button> : <span {...props}>{inner}</span>;
}

/** "2-1 agg", "pens 4-5" — a second leg's or a shootout's line, from the home side. */
export function tieNote(m: Match): string | undefined {
  const parts: string[] = [];
  if (m.ha !== undefined && m.aa !== undefined) parts.push(`agg ${m.aa}-${m.ha}`);
  if (m.hp !== undefined && m.ap !== undefined) parts.push(`pens ${m.ap}-${m.hp}`);
  return parts.length ? parts.join(' · ') : undefined;
}

export const statusText = (m: Match): string | undefined =>
  m.st === 'ppd' ? 'Postponed' : m.st === 'can' ? 'Cancelled' : m.st === 'abd' ? 'Abandoned' : m.st === 'susp' ? 'Suspended' : undefined;

/** Kickoff ("21:30", "TBD"), "LIVE 67'" or nothing for a played match (its score says it). */
export function MatchTime({ m }: { m: Match }) {
  const { timeZone } = useFooty();
  if (m.st === 'in') return <span className="fk-time fk-live">{m.clk ?? 'LIVE'}</span>;
  const s = statusText(m);
  if (s) return <span className="fk-time fk-off">{s}</span>;
  if (isPlayed(m)) return <span className="fk-time fk-ft">FT</span>;
  return <span className="fk-time">{m.tbd ? 'TBD' : kickoffTime(m.t, timeZone)}</span>;
}

/** FK-101: "Villarreal (home) × Sabah (away)", or on neutral ground "Villarreal × Sabah, on neutral ground". */
export const matchWords = (m: Match, model: { team: (id: string) => { name: string } }) =>
  neutralVenue(m) ? `${model.team(m.h).name} × ${model.team(m.a).name}, on neutral ground` : `${model.team(m.h).name} (home) × ${model.team(m.a).name} (away)`;

const openMatch = (url: string) => (e: MouseEvent) => {
  e.stopPropagation();
  window.open(url, '_blank', 'noopener');
};

/** FK-101: HOME 2 × 1 AWAY, the home team on the left, the scores against the "×" (none before kickoff: no empty space
 * around it). A match on neutral ground keeps the competition's order (its home team first) and says "neutral". */
export function Scoreline({ m, day, label = 'abbr', form = true, logoSize = 20, tags = true }: { m: Match; day: string; label?: 'abbr' | 'short'; form?: boolean; logoSize?: number; tags?: boolean }) {
  const { model, onCompare } = useFooty();
  // FK-130: between two followed clubs the "×" opens their schedules side by side; with a club footykit doesn't follow
  // (only its matches against followed clubs are known) it searches the match on Google, as before
  const compare = onCompare && model.followed.has(m.h) && model.followed.has(m.a);
  const scored = m.hs !== undefined && m.as !== undefined && (isPlayed(m) || m.st === 'in' || m.st === 'abd' || m.st === 'susp');
  const neutral = neutralVenue(m);
  const tie = tieNote(m);
  const venue = [m.v, m.city].filter(Boolean).join(', ');
  // FK-102: every team, followed or not, so both sides of a row have the same shape
  const fa = form ? formAt(model, m.a, m) : undefined;
  const fh = form ? formAt(model, m.h, m) : undefined;
  return (
    <span className={`fk-line${neutral ? ' fk-neutral' : ''}${m.st === 'in' ? ' fk-line-live' : ''}`} data-match={m.id}>
      <span className="fk-side fk-left fk-home">
        {tags && <TeamTags m={m} side="h" align="end" />}
        {form && <StreakChip teamId={m.h} m={m} />}
        {fh && <FormSquares line={fh} teamId={m.h} />}
        <TeamLink id={m.h} day={day} label={label} logoSize={logoSize} match={m.id} />
        <LeaguePos id={m.h} />
      </span>
      <button type="button" className="fk-at" title={`${matchWords(m, model)}${venue ? ` — ${venue}` : ''}${neutral ? ` (neutral ground: ${neutral.why})` : ''}${tie ? `\n${tie}` : ''}\n${compare ? `Click: see ${model.team(m.h).short} and ${model.team(m.a).short}'s matches side by side` : 'Search the match on Google'}`}
        data-testid="match-x" data-compare={compare || undefined}
        onClick={compare ? (e) => { e.stopPropagation(); onCompare(m.h, m.a, day, m.id); } : openMatch(matchUrl(m, model))}>
        {scored && <span className="fk-score">{m.hs}</span>}
        <span className="fk-at-sign">×</span>
        {scored && <span className="fk-score">{m.as}</span>}
      </button>
      <span className="fk-side fk-right fk-away">
        <LeaguePos id={m.a} />
        <TeamLink id={m.a} day={day} label={label} logo="after" logoSize={logoSize} match={m.id} />
        {fa && <FormSquares line={fa} teamId={m.a} />}
        {form && <StreakChip teamId={m.a} m={m} />}
        {tags && <TeamTags m={m} side="a" />}
      </span>
      <span className="fk-line-extra">
        {tie && <span className="fk-tie" title={tie}>{tie}</span>}
        {tags && <DerbyTag m={m} />}
        {neutral && <span className="fk-neutral-tag" title={`Neutral ground: neither team plays at home here. ${venue || 'Stadium not known yet'} (${neutral.why})`}>N</span>}
      </span>
    </span>
  );
}

/** "2nd meeting" style chip when the two teams meet more than once this season; opens the season series. */
export function SeriesChip({ m }: { m: Match }) {
  const { model, onSeries, onSeriesLeave } = useFooty();
  const a = model.followed.has(m.a) ? m.a : m.h;
  const b = a === m.a ? m.h : m.a;
  const meetings = seasonSeries(model, a, b);
  if (meetings.length < 2) return null;
  const k = meetings.findIndex((x) => x.m.id === m.id) + 1;
  // FK-37: resting on the chip (or focusing it) opens the season series, like calendarkit's chip; a click pins it
  const open = (el: HTMLElement, hover?: 'rest' | 'now') => onSeries(a, b, el, m.id, hover);
  return (
    <button type="button" className="fk-chip fk-series-chip" data-testid="series-chip" title={`Meeting ${k} of ${meetings.length} this season — hover for all of them, click to keep it open`}
      onMouseEnter={(e) => open(e.currentTarget, 'rest')} onMouseLeave={() => onSeriesLeave?.()} onFocus={(e) => { if (byKeyboard(e.currentTarget)) open(e.currentTarget, 'now'); }} onBlur={() => onSeriesLeave?.()}
      onClick={(e) => { e.stopPropagation(); open(e.currentTarget); }}>
      {k}/{meetings.length}
    </button>
  );
}

export function Chip({ children, title, className = '' }: { children: ReactNode; title?: string; className?: string }) {
  return <span className={`fk-chip ${className}`} title={title}>{children}</span>;
}

/** The "↗" that searches a match on Google (list rows). */
export function MatchLink({ m }: { m: Match }) {
  const { model } = useFooty();
  return (
    <a className="fk-ext" href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" title="Search the match on Google" onClick={(e) => e.stopPropagation()}>
      ↗
    </a>
  );
}
