// The footykit widget: the pinned header (FK-65), the page rows and the view of the page. Widget API (as calendarkit's): it takes the data
// (`model`), its size, optional `now` / `timeZone`, the page to show, and raises page changes; it never touches the
// URL or history (App.tsx does).

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { compColorKey } from '../data/compColors';
import { GAUNTLET_DAY_TYPE, gauntletDayText, throughDay } from '../data/gauntletDay';
import { DEFAULT_TRAILING } from '../data/trailing';
import { localNotesStore } from '../slate/notes';
import { pageWeatherStore } from '../slate/weather';
import { Ctx, type FootyCtx } from './ctx';
import { MatchShareLines, ShareMenu } from './ShareMenu';
import { shareUrl } from './share';
import { useRightClick } from './RightClickMenu';
import { DayList } from './DayList';
import { pickedDays, stepDay } from '../data/slateDays';
import { localPicksStore, usePicks } from '../slate/picks';
import { DayStrip } from './DayStrip';
import type { RankBy } from '../data/leagueSplits';
import { GRID_DAYS, WC_LATEST, allMatchesPage, historyPage, DEFAULT_CUP, DEFAULT_LEAGUE, windowClickPage, leagueViewPage, playerPage, monthStep, simLeague, isLeague, litIn, litOf, rankIn, rankOf, lpOf, stepPage, shareSearch, matchDaySearch, pagePart, teamClickPage, teamPage, zoomOf, vsOf, comparePage, type Page } from './page';
import { CompareView } from './CompareView';
import { ZoomView } from './ZoomView';
import type { LeagueSlug } from '../../config/season';
import { ClubsPage } from './ClubsPage';
import { Header, type History } from './Header';
import { compName, controlsInHeader, dayChangePage, rulesTargetOf, tablesPage } from './nav';
import type { RulesTarget } from './RulesBox';
import { liveEditionOn } from '../data/edition';
import { DateBlock, PageRows } from './PageRows';
import { StandingsPopup, useSeriesPopup } from './Popups';
import { Slate } from './Slate';
import { SideArrows } from './SideArrows';
import { useStreakPopup } from './Streak';
import { createSelectionStore, useMarqueeSelection, useShiftClickSelection } from './selection';
import { SelectionBar, SelectionStyle } from './SelectionBar';
import { TeamCalendar } from './TeamCalendar';
import { TeamList } from './TeamList';
import { saveHiddenTags, savedHiddenTags, saveTagVariant, savedTagVariant, TagMenu, TagVariantPicker, type TagVariant } from './Tags';
import { useLive } from './useLive';
import { playsToday, shownRound } from '../data/schedule';
import type { Model } from '../data/model';
import { addDays, addMonths } from '../data/model';
import './footy.css';

// the Champions League page is its own chunk: the day views never download it
const UclPage = lazy(() => import('./UclPage'));
const WhatIfPage = lazy(() => import('./WhatIfPage'));
const RulesBox = lazy(() => import('./RulesBox').then((m) => ({ default: m.RulesBox })));
const LeagueTablePage = lazy(() => import('./LeagueTablePage'));
const RelegationPage = lazy(() => import('./RelegationPage'));
const LeagueWhatIfPage = lazy(() => import('./LeagueWhatIfPage'));
const CupsPage = lazy(() => import('./CupsPage'));
const TrailingPage = lazy(() => import('./TrailingPage'));
const WorldCupPage = lazy(() => import('./WorldCupPage'));
const HistoryPage = lazy(() => import('./HistoryPage'));
const LeagueView = lazy(() => import('./LeagueView'));
const LeagueGrid = lazy(() => import('./LeagueGrid'));
const LeagueRounds = lazy(() => import('./LeagueRounds'));
const PlayerPage = lazy(() => import('./PlayerPage'));

export interface FootyProps {
  model: Model;
  page: Page;
  today: string;
  now: number;
  timeZone?: string;
  width: number;
  history: History;
  /** `here`: the page on screen changed a detail (its history entry is updated, not a new step) */
  onPage: (p: Page, here?: boolean) => void;
  /** FK-152: the matches outlined when the page opens (a shared link's) */
  outlined?: readonly string[];
  /** off in tests that must not fetch the day layer */
  live?: boolean;
}

function Info({ model, timeZone, calendarKey }: { model: Model; timeZone?: string; calendarKey?: boolean }) {
  const [open, setOpen] = useState(false);
  const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(Date.parse(model.snap.generatedAt));
  const zone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <span className="fk-pop-wrap">
      <button type="button" className="fk-icon-btn" aria-label="About this page" aria-expanded={open} title={`Times in ${zone}\nData updated ${when}`} onClick={() => setOpen(!open)} data-testid="bar-info">
        <span className="fk-info">i</span>
      </button>
      {open && (
        <div className="fk-pop fk-info-pop" role="dialog">
          <span>Times in your zone ({zone}).</span>
          <span data-testid="data-updated">Schedule data updated {when}; scores and odds of the day on screen refresh every minute while a match is live.</span>
          <span className="fk-pop-head">Key</span>
          <span><span className="fk-form-sq fk-form-W" /> <span className="fk-form-sq fk-form-D" /> <span className="fk-form-sq fk-form-L" /> last 5 results, all competitions (after a played match, going into one to come). Click: standings.</span>
          <span data-testid="comp-colors-key">Slate last / next games: green is a win, grey is a draw, red is a defeat. The square's border is the competition. <span className="fk-key-sq fk-fg-league" /> every league match (all six leagues the same grey) · {compColorKey().map((c) => <span key={c.slug} className="fk-key-comp" data-comp={c.slug}><span className="fk-key-sq fk-fg-cup" style={{ '--fk-cup': c.color } as CSSProperties} /> {c.name}</span>)}</span>
          <span>Every match reads home team × away team: the team on the left plays at home.</span>
          <span><span className="fk-neutral-tag">N</span> neutral ground: neither team plays at home; the competition's order is kept.</span>
          <span><span className="fk-chip">2/3</span> meeting k of n this season — hover for the season series (click keeps it open).</span>
          <span><span className="fk-chip fk-fifa-chip">FIFA</span> inside a FIFA window (Brasileirão matches flagged).</span>
          <span>Odds: DraftKings via ESPN, decimal, Slate only.</span>
          {calendarKey && (
            // the club Calendar's key lives here, as calendarkit keeps its Team Calendar free of a legend (FK-24)
            <div className="fk-info-key" data-testid="calendar-key">
              <span className="fk-pop-head">Club calendar</span>
              <span><span className="fk-key fk-key-free" /> free window (no match that midweek Tue–Thu / weekend Fri–Mon)</span>
              <span><span className="fk-key fk-key-fifa">FIFA</span> FIFA window</span>
              <span><span className="fk-run-label" data-run="road">Road trip · 2/4</span> <span className="fk-run-label" data-run="home">Homestand · 1/3</span> 3+ matches in a row away / at home</span>
            </div>
          )}
          <span className="fk-pop-head">Settled for sure (leagues)</span>
          <span data-testid="stakes-key"><span className="fk-stake fk-stake-good">Champs</span> <span className="fk-stake fk-stake-good">Top 4</span> <span className="fk-stake fk-stake-good">Safe</span> good news that can't change any more · <span className="fk-stake fk-stake-bad">Down</span> <span className="fk-stake fk-stake-bad">No 4</span> relegated, or a place the team can't reach any more. Only when it is sure whatever happens.</span>
          <span><span className="fk-chip fk-settle">⚑ Title</span> this match can settle something: hover it to see which result settles what.</span>
          <span className="fk-pop-head">Tags (hover them for details)</span>
          <span><span className="fk-tag fk-tag-cup">◂UCL</span> <span className="fk-tag fk-tag-free">free▸</span> previous / next window (midweek Tue–Thu, weekend Fri–Mon): free, league or cup / continental; a second leg shows the first-leg score.</span>
          <span><span className="fk-tag fk-tag-streak">5th</span> straight window with a match · <span className="fk-tag fk-tag-rest">REST</span> had the previous window free while the opponent played · <span className="fk-tag fk-tag-alive">3C</span> competitions still alive · <span className="fk-tag fk-tag-z4">Z4R</span> relegation race · <span className="fk-chip fk-derby">DERBY</span> rivalry.</span>
        </div>
      )}
    </span>
  );
}

export function Footy({ model, page, today, now, timeZone, width, history, onPage, outlined, live: liveOn = true }: FootyProps) {
  const dayView = page.view === 'day' || page.view === 'slate';
  // FK-97: the picked matches; the widget itself follows them only on "My Slate" (its arrows go by the picked days)
  const picks = useMemo(() => localPicksStore(), []);
  const mine = page.view === 'slate' && !page.scomp && !!page.smine;
  const picked = usePicks(picks, mine);
  // FK-144: a league's round keeps today's scores fresh too, only while one of its games is today; FK-145: and the Grid
  // while today is one of its days
  const roundToday = (page.view === 'rounds' && playsToday(model, page.league ?? DEFAULT_LEAGUE, page.round, today))
    || (page.view === 'grid' && page.day <= today && today < addDays(page.day, GRID_DAYS));
  const live = useLive(roundToday ? today : page.day, timeZone, liveOn && (dayView || roundToday));
  const series = useSeriesPopup();
  const streak = useStreakPopup();
  const [standings, setStandings] = useState<{ team?: string } | null>(null);
  // FK-128: the Rules box: 'page' = the competition and edition the page is about (it follows the page); a target = one
  // opened from a Slate card's competition pop-up (that match's competition and edition)
  const [rulesOn, setRulesOn] = useState<'page' | { comp: string; edition: string }>();
  const pageRules = rulesTargetOf(page, model.snap);
  const rulesAt = rulesOn === 'page' ? pageRules : rulesOn;
  const rulesTarget: RulesTarget | undefined = rulesAt && { ...rulesAt, name: compName(model, rulesAt.comp) };
  const closeRules = useMemo(() => () => setRulesOn(undefined), []);
  const notes = useMemo(() => localNotesStore(), []);
  // FK-98: the Slates' note boxes: hidden when the page opens, shown / hidden from the notes bar, never remembered (calendarkit's rule)
  const [showNotes, setShowNotes] = useState(false);
  // Team List rest rows: on at every load, unchecking lasts until a reload (calendarkit's rule; not in the address)
  const [showRest, setShowRest] = useState(true);
  const [tags, setTags] = useState<TagVariant>(savedTagVariant);
  const [hiddenTags, setHiddenTags] = useState(savedHiddenTags);
  // Marquee selection (mouse): only to copy several matches as one image. A new view or day starts with none.
  const [selection] = useState(createSelectionStore);
  const marquee = useRef<HTMLDivElement>(null);
  // FK-132: the box may start anywhere on the page below the header, not only on the view (a press on the document)
  const rootRef = useRef<HTMLDivElement>(null);
  const onMarquee = useMarqueeSelection(selection, marquee, { page: () => rootRef.current, area: () => rootRef.current?.querySelector<HTMLElement>('.fk-capture') ?? null });
  // FK-135: Shift + click picks games one by one into the same selection (and Esc clears it)
  const [shiftArea] = useState(() => () => rootRef.current?.querySelector<HTMLElement>('.fk-capture') ?? null);
  useShiftClickSelection(selection, shiftArea);
  const onMarqueeRef = useRef(onMarquee);
  onMarqueeRef.current = onMarquee;
  useEffect(() => {
    const down = (e: PointerEvent) => onMarqueeRef.current(e);
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, []);
  const viewKey = `${page.view}|${page.scomp}|${page.smine}|${page.lcomp}|${page.lmode}|${page.league}|${page.round}|${page.cup}|${page.comp}|${page.uclTab}|${page.wcYear}|${page.wcTeam}|${page.wcSim}|${page.wcAt}|${page.hcomp}|${page.hseason}|${page.day}|${page.team}|${page.span}|${page.week}|${page.month}|${page.zoom?.from}|${page.zoom?.to}|${page.vs}|${page.focus}`;
  useEffect(() => selection.clear(), [viewKey, selection]);
  // FK-152: a shared link's matches, once the first page is drawn (after the clear above)
  const [firstPick] = useState(outlined);
  useEffect(() => {
    if (!firstPick?.length) return;
    selection.set(firstPick);
    const el = document.querySelector<HTMLElement>(`.fk-capture [data-game-id="${firstPick[0]}"]`);
    if (el && el.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({ block: 'center' });
  }, [firstPick, selection]);
  // What a copy takes: the Slate's cards, the day's list (not the map column beside it: the map is never in a copy, and
  // its space shouldn't be either), else the whole view.
  const captureTarget = () => {
    const root = document.querySelector<HTMLElement>('[data-testid="footy"] .fk-capture');
    return root?.querySelector<HTMLElement>('.fk-slate, .fk-daylist') ?? root;
  };

  // FK-131 (calendarkit CK-76): a copied table or bracket carries the day it shows, for the gauntlet's whiteboard: the
  // day of the competition's latest played match. Simulators show picks, not a day: their copies carry none.
  const [copyComp, copyWhat] = page.view === 'table' || page.view === 'relegation' ? [page.league ?? DEFAULT_LEAGUE, 'table']
    : page.view === 'ucl' ? [lpOf(page), 'ucl']
    : page.view === 'cups' && !page.cupSim ? [page.cup ?? DEFAULT_CUP, 'cup']
    : [];
  const copyDay = useMemo(() => copyComp && copyWhat ? { day: throughDay(model, copyComp, today), what: copyWhat } : undefined, [model, copyComp, copyWhat, today]);

  // FK-153: "Compare with another club…" opens the club's calendar with that box open
  const [compareAsk, setCompareAsk] = useState<string>();
  const onCompareAsked = useMemo(() => () => setCompareAsk(undefined), []);
  const ctx: FootyCtx = useMemo(() => ({
    compareAsk, onCompareAsked,
    model, now, timeZone, live, tags, hiddenTags, gameMenu: true, weather: pageWeatherStore(), picks,
    focus: page.focus,
    onFocusOff: () => onPage({ ...page, focus: undefined }),
    onTeam: (id, day) => onPage(teamClickPage(page, id, day, today)),
    // FK-147: one team's row in a league's table arrives lit, like a clicked one
    onLeague: (comp, day, mark) => onPage({ ...leagueViewPage(page, comp, day), rank: undefined, ...(isLeague(comp) && mark?.kind === 'rows' && mark.teams[0] === mark.teams[1] ? { lit: litIn(comp, [mark.teams[0]]) } : { lmark: mark && { comp, mark } }) }),
    onWindow: (id, start) => onPage(windowClickPage(page, id, start)),
    onHistory: (comp, season, tie) => onPage(historyPage(page, comp, season, tie)),
    onSeries: series.onSeries,
    onSeriesLeave: series.onSeriesLeave,
    onStandings: (team) => setStandings({ team }),
    onLeagueTable: (league, team) => onPage({ ...page, view: 'table', league: league as LeagueSlug, lit: litIn(league as LeagueSlug, [team]), rank: undefined }),
    onTeamList: (team) => onPage(teamPage(page, team, today, 'list')),
    onCompare: (a, b, day, match) => onPage(comparePage(page, a, b, day || (page.view === 'cal' && page.span !== 'month' ? page.week : `${page.month}-01`), match)),
    onBigDay: (day) => onPage(allMatchesPage(page, day)),
    onCompPage: (comp) => onPage(tablesPage(page, comp, today)),
    onRules: (comp, day) => setRulesOn({ comp, edition: liveEditionOn(comp, day, model.snap) }),
    onPlayer: (id) => onPage(playerPage(page, id)),
    share: {
      // a League's List with no round picked shows the round being played: the link names it, so it stays that round
      page: (games) => shareUrl(shareSearch(page.view === 'rounds' ? { ...page, round: shownRound(model, page.league ?? DEFAULT_LEAGUE, page.round, today) } : page, games)),
      match: (m) => shareUrl(matchDaySearch(page, m, model)),
      lines: (m) => <MatchShareLines m={m} />,
    },
  }), [compareAsk, onCompareAsked, model, now, timeZone, live, tags, hiddenTags, picks, page, onPage, today, series.onSeries, series.onSeriesLeave]);

  const rightClick = useRightClick(ctx, page, (team) => { setCompareAsk(team); if (page.view !== 'cal' || page.team !== team || zoomOf(page) || vsOf(page)) onPage(teamClickPage(page, team, today, today)); });

  // FK-49: a month back / forward beside every calendar view (disabled at the data's first / last month)
  const monthNav = (dir: 1 | -1) => { const p = monthStep(page, dir, model); return p && (() => onPage(p)); };
  const zoom = zoomOf(page);
  const vs = vsOf(page);
  const side = (page.view === 'cal' && page.team && !zoom) || (page.view === 'league' && page.lmode === 'cal') ? <SideArrows onPrev={monthNav(-1)} onNext={monthNav(1)} /> : undefined;
  // FK-147: the lit rows of the league table on show
  const litLeague = page.view === 'league' ? page.lcomp ?? DEFAULT_LEAGUE : page.league ?? DEFAULT_LEAGUE;
  const lit = { lit: litOf(page), onLit: isLeague(litLeague) ? (teams: string[]) => onPage({ ...page, lit: litIn(litLeague, teams) }, true) : undefined };
  // FK-150: the record that table is ranked by: like the lit rows, a change of the page on screen, not a step of ← →
  const rank = { rank: rankOf(page), onRank: isLeague(litLeague) ? (by?: RankBy) => onPage({ ...page, rank: rankIn(litLeague, by) }, true) : undefined };
  let view: ReactNode;
  // FK-129: a zoomed stretch of the club's Calendar or List
  // FK-130: two clubs side by side
  if (vs && page.team) view = <CompareView a={page.team} b={vs} mode={page.view === 'list' ? 'list' : 'cal'} month={page.month} week={page.week} today={today} focus={page.vsMatch} side={side}
    onSwap={() => onPage({ ...page, team: vs, vs: page.team })} onStop={() => onPage({ ...page, vs: undefined, vsMatch: undefined })} />;
  else if (zoom && page.team) view = <ZoomView team={page.team} span={zoom} today={today} onBack={() => onPage({ ...page, zoom: undefined })} onMove={(d) => onPage(stepPage(page, d, model))}
    backLabel={page.view === 'list' ? 'Back to list' : page.span === 'month' ? 'Back to month' : page.span === 1 ? 'Back to week' : 'Back to 2 weeks'} />;
  else if (page.view === 'cal' && page.team) view = <TeamCalendar team={page.team} span={page.span} week={page.week} month={page.month} today={today} highlight={page.hl?.team === page.team ? page.hl.start : undefined} side={side} />;
  else if (page.view === 'list' && page.team) view = <TeamList team={page.team} today={today} from={page.listFrom} to={page.month} showRest={showRest} onEarlier={() => onPage({ ...page, listFrom: addMonths(page.listFrom, -1) })} />;
  else if (page.view === 'ucl') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><UclPage key={lpOf(page)} comp={lpOf(page)} today={today} tab={page.uclTab ?? 'table'} /></Suspense>;
  else if (page.view === 'whatif' && simLeague(page)) view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><LeagueWhatIfPage key={simLeague(page)} league={simLeague(page)!} today={today} /></Suspense>;
  else if (page.view === 'whatif') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><WhatIfPage key={lpOf(page)} comp={lpOf(page)} today={today} /></Suspense>;
  else if (page.view === 'table') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><LeagueTablePage league={page.league ?? DEFAULT_LEAGUE} today={today} {...lit} {...rank} onRace={() => onPage({ ...page, view: 'relegation' })} /></Suspense>;
  else if (page.view === 'relegation') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><RelegationPage league={page.league ?? DEFAULT_LEAGUE} today={today} {...lit} onTable={() => onPage({ ...page, view: 'table' })} /></Suspense>;
  else if (page.view === 'cups') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><CupsPage cup={page.cup ?? DEFAULT_CUP} today={today} fit simOn={!!page.cupSim} /></Suspense>;
  else if (page.view === 'history') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><HistoryPage comp={page.hcomp ?? DEFAULT_LEAGUE} season={page.hseason} tie={page.htie} onPage={(c, y) => onPage(historyPage(page, c, y))} /></Suspense>;
  else if (page.view === 'wc') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><WorldCupPage year={page.wcYear ?? WC_LATEST} team={page.wcTeam} sim={!!page.wcSim} how={page.wcHow} at={page.wcAt} onAt={(at, how) => onPage({ ...page, view: 'wc', wcAt: at, ...(how ? { wcSim: undefined, wcHow: how } : {}) })} onPage={(year, team) => onPage({ ...page, view: 'wc', wcYear: year, wcTeam: team })} /></Suspense>;
  else if (page.view === 'trailing') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><TrailingPage comp={page.comp ?? DEFAULT_TRAILING} today={today} /></Suspense>;
  else if (page.view === 'player') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><PlayerPage pid={page.pid} today={today} onPlayer={(id) => onPage(playerPage(page, id))} /></Suspense>;
  else if (page.view === 'league') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><LeagueView comp={page.lcomp ?? DEFAULT_LEAGUE} mode={page.lmode ?? 'list'} day={page.day} today={today} {...lit} {...rank} mark={page.lmark?.comp === page.lcomp ? page.lmark?.mark : undefined} onList={(d) => onPage({ ...page, day: d, lmode: undefined })} side={side} /></Suspense>;
  else if (page.view === 'rounds') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><LeagueRounds league={page.league ?? DEFAULT_LEAGUE} round={page.round} today={today} /></Suspense>;
  else if (page.view === 'grid') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><LeagueGrid league={page.league ?? DEFAULT_LEAGUE} start={page.day} today={today} onDay={(d) => onPage({ ...page, view: 'day', team: undefined, day: d })} /></Suspense>;
  else if (page.view === 'clubs') view = <ClubsPage onClub={(id) => onPage(teamClickPage(page, id, today, today))} />;
  else if (page.view !== 'slate') view = <DayList key={page.day} day={page.day} width={width} />;

  // FK-97: "My Slate" steps to the nearest day with a picked match (no such day: the same page, the arrow is off)
  const stepTo = (d: 1 | -1): Page => { if (!mine) return stepPage(page, d, model); const day = stepDay(pickedDays(model, picked, page.focus), page.day, d); return day ? { ...page, day } : page; };
  // FK-111: the day picker (‹ day ›, the date box, Today) is not in the menu on a page with a day: on a Slate it leads
  // the notes row (the row right above the Slate's top line), on Today the day strip's row (the first under the menu)
  // FK-120: a new day the open competition doesn't play on goes to "All matches"
  const onDayPage = (p: Page) => onPage(dayChangePage(page, p, model));
  const dayPicker = dayView ? <DateBlock page={page} today={today} onPage={onDayPage} stepTo={stepTo} /> : undefined;
  const notesBar = { store: notes, onShow: setShowNotes, lead: dayPicker };
  if (page.view === 'slate') view = <Slate key={mine ? '*mine' : page.scomp ?? ''} day={page.day} comp={page.scomp} mine={mine} notes={notes} showNotes={showNotes} lookSwitch onDay={(d) => onDayPage({ ...page, day: d })} notesBar={notesBar} />;
  // FK-75: Today's and Clubs' controls sit in the header's tabs row; the other places keep their rows under the header
  const inHeader = controlsInHeader(page, width);
  const rows = (
    <PageRows page={page} today={today} onPage={onDayPage} stepTo={stepTo} inHeader={inHeader} rules={pageRules && { on: rulesOn === 'page', toggle: () => setRulesOn(rulesOn === 'page' ? undefined : 'page') }} extra={<>
      {page.view === 'list' && page.team && (
        <label className="fk-check" title="A quiet row for each day without a match between the club's first and last match (until a reload)"><input type="checkbox" checked={showRest} onChange={(e) => setShowRest(e.target.checked)} data-testid="show-rest" aria-label="Rest days" /> Rest days</label>
      )}
    </>} />
  );
  return (
    <Ctx.Provider value={ctx}>
      <div ref={rootRef} className="fk-root" style={{ width }} data-testid="footy" onMouseOver={streak.onOver} onFocus={streak.onOver} onMouseLeave={streak.onLeave} onContextMenu={rightClick.onContextMenu}>
        <Header page={page} today={today} history={history} onPage={onPage} controls={inHeader ? rows : undefined}
          end={<>
            <TagVariantPicker value={tags} onChange={(v) => { setTags(v); saveTagVariant(v); }} />
            {tags !== 'off' && <TagMenu hidden={hiddenTags} onChange={(s) => { setHiddenTags(s); saveHiddenTags(s); }} />}
            <ShareMenu target={captureTarget} name={pagePart(page, model)} extras={copyDay ? { [GAUNTLET_DAY_TYPE]: gauntletDayText(copyDay.day, copyDay.what) } : undefined} />
            <button type="button" className="fk-icon-btn" title="Quick standings" aria-label="Quick standings" onClick={() => setStandings(standings ? null : { team: page.team })} data-testid="standings-button">
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M2 2.5h12v2H2zM2 6.5h12v1.6H2zM2 10h12v1.6H2zM2 13.4h12V15H2z" /><path fill="currentColor" d="M5.2 6.5h1.2V15H5.2z" opacity=".55" /></svg>
            </button>
            <Info model={model} timeZone={timeZone} calendarKey={page.view === 'cal' && !!page.team} />
          </>} />
        {!inHeader && rows}
        {/* the strip counts every followed club's matches: not shown on one competition's Slate (FK-95) */}
        {page.view === 'day' ? (
          <div className="fk-day-row">
            <span className="fk-day-picker" data-testid="day-picker" data-capture-exclude="true">{dayPicker}</span>
            <DayStrip day={page.day} today={today} onDay={(d) => onPage({ ...page, day: d })} />
          </div>
        ) : dayView && !(page.scomp || page.smine) && <DayStrip day={page.day} today={today} onDay={(d) => onPage({ ...page, day: d })} />}
        <div className="fk-capture fk-select-area" key={page.view}>{view}</div>
        <div ref={marquee} className="fk-marquee" aria-hidden="true" data-testid="marquee" />
        <SelectionStyle store={selection} />
        <SelectionBar store={selection} target={captureTarget} {...(page.team && (page.view === 'cal' || page.view === 'list') && !zoom && !vs ? {
          zoom: (z) => onPage({ ...page, zoom: z }),
          dayOf: (id) => { const m = model.byTeam.get(page.team!)?.find((x) => x.id === id); return m && model.dayOf(m); },
        } : {})} />
        {series.node}
        {rightClick.node}
        {streak.node}
        {rulesTarget && <Suspense fallback={null}><RulesBox target={rulesTarget} onClose={closeRules} /></Suspense>}
        {standings && <StandingsPopup team={standings.team} onClose={() => setStandings(null)} />}
      </div>
    </Ctx.Provider>
  );
}
