// The footykit widget: the pinned header (FK-65), the page rows and the view of the page. Widget API (as calendarkit's): it takes the data
// (`model`), its size, optional `now` / `timeZone`, the page to show, and raises page changes; it never touches the
// URL or history (App.tsx does).

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { GAUNTLET_DAY_TYPE, gauntletDayText, throughDay } from '../data/gauntletDay';
import { DEFAULT_TRAILING } from '../data/trailing';
import { localNotesStore } from '../slate/notes';
import { pageWeatherStore } from '../slate/weather';
import { Ctx, type FootyCtx } from './ctx';
import { MatchShareLines, ShareMenu } from './ShareMenu';
import { shareUrl } from './share';
import { HeadPop } from './HeadPop';
import { KeyButton } from './PageKey';
import { NotesBackup } from './NotesBackup';
import { useRightClick } from './RightClickMenu';
import { DayList } from './DayList';
import { openNotes, NoteMark, NotePopHost } from './NoteMark';
import type { NotesFilter } from '../data/notesList';
import { inFocus } from '../data/focus';
import { pickedDays, stepDay } from '../data/slateDays';
import { localPicksStore, usePicks } from '../slate/picks';
import { DayStrip } from './DayStrip';
import type { RankBy } from '../data/leagueSplits';
import { GRID_DAYS, WC_LATEST, allMatchesPage, historyPage, DEFAULT_CUP, DEFAULT_LEAGUE, windowClickPage, leagueViewPage, playerPage, monthStep, simLeague, isLeague, litIn, litOf, rankIn, rankOf, lpOf, stepPage, shareSearch, matchDayPage, matchDaySearch, notesPage, spotsPage, pagePart, pageSearch, teamClickPage, teamPage, zoomOf, vsOf, comparePage, type Page } from './page';
import { CompareView } from './CompareView';
import { ZoomView } from './ZoomView';
import type { LeagueSlug } from '../../config/season';
import { ClubsPage } from './ClubsPage';
import { Header, type History } from './Header';
import { behindView, compName, controlsInHeader, dayChangePage, rulesTargetOf, tablesPage } from './nav';
import type { RulesTarget } from './RulesBox';
import { liveEditionOn } from '../data/edition';
import { DateBlock, PageRows } from './PageRows';
import { StandingsPopup, useSeriesPopup } from './Popups';
import { Slate } from './Slate';
import { DayNote } from '../slate/DayNote';
import { SpotsLine } from './SpotsLine';
import { SLATE_PAGE_CARDS } from '../slate/layout';
import './slateCards.css';
import { SideArrows } from './SideArrows';
import { useStreakPopup } from './Streak';
import { useClubAround } from './ClubAround';
import { InjuryChips, useInjuryPopup } from './Injuries';
import { createSelectionStore, useMarqueeSelection, useShiftClickSelection } from './selection';
import { SelectionBar, SelectionStyle } from './SelectionBar';
import { TeamCalendar } from './TeamCalendar';
import { TeamList } from './TeamList';
import { saveHiddenTags, savedHiddenTags, saveTagVariant, savedTagVariant, TagMenu, TagVariantPicker, type TagVariant } from './Tags';
import { useLive } from './useLive';
import { playsToday, shownRound } from '../data/schedule';
import type { Model } from '../data/model';
import type { Match } from '../data/snapshot';
import { addDays, addMonths } from '../data/model';
import './footy.css';
import './leagueGrid.css';
import './narrow.css';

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
const NotesPage = lazy(() => import('./NotesPage'));
const SpotsPage = lazy(() => import('./SpotsPage'));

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
  const viewKey = `${page.view}|${page.scomp}|${page.smine}|${page.lcomp}|${page.lmode}|${page.league}|${page.round}|${page.cup}|${page.comp}|${page.uclTab}|${page.wcYear}|${page.wcTeam}|${page.wcSim}|${page.wcAt}|${page.hcomp}|${page.hseason}|${page.day}|${page.team}|${page.span}|${page.week}|${page.month}|${page.zoom?.from}|${page.zoom?.to}|${page.vs}|${page.focus}|${page.spot}`;
  useEffect(() => selection.clear(), [viewKey, selection]);
  // FK-152: a shared link's matches, once the first page is drawn (after the clear above)
  const [firstPick] = useState(outlined);
  useEffect(() => {
    if (!firstPick?.length) return;
    selection.set(firstPick);
    const el = document.querySelector<HTMLElement>(`.fk-capture [data-game-id="${firstPick[0]}"]`);
    if (el && el.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({ block: 'center' });
  }, [firstPick, selection]);
  // FK-155: a match opened from the Notes page is outlined on its day's Slate, in view (after the clear above)
  const [notesFilter, setNotesFilter] = useState<NotesFilter>({});
  const opened = useRef<string>(undefined);
  useEffect(() => {
    const id = opened.current;
    opened.current = undefined;
    if (!id) return;
    selection.set([id]);
    document.querySelector(`.fk-capture [data-game-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [viewKey, selection]);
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
    noteMark: (m, small) => <NoteMark m={m} small={small} />,
    onNote: (m, slot, at) => openNotes(m, at, true, slot),
    injuryChips: (m) => <InjuryChips m={m} />,
    share: {
      // a League's List with no round picked shows the round being played: the link names it, so it stays that round
      page: (games) => shareUrl(shareSearch(page.view === 'rounds' ? { ...page, round: shownRound(model, page.league ?? DEFAULT_LEAGUE, page.round, today) } : page, games)),
      match: (m) => shareUrl(matchDaySearch(page, m, model)),
      lines: (m) => <MatchShareLines m={m} />,
    },
  }), [compareAsk, onCompareAsked, model, now, timeZone, live, tags, hiddenTags, picks, page, onPage, today, series.onSeries, series.onSeriesLeave]);

  // a match opened from another place: its day's Slate, the match outlined (the effect on viewKey, above)
  const openMatchDay = (m: Match) => {
    const to = { ...matchDayPage(page, m, model), focus: inFocus(m.c, page.focus) ? page.focus : undefined };
    if (pageSearch(to) === pageSearch(page)) { selection.set([m.id]); return; }
    opened.current = m.id;
    onPage(to);
  };
  // FK-158: a club's name on a match: its matches around that one
  const around = useClubAround(ctx, openMatchDay);
  const { close: closeAround } = around;
  const injuries = useInjuryPopup(ctx);
  const { close: closeInjuries } = injuries;
  useEffect(() => { closeAround(); closeInjuries(); }, [viewKey, closeAround, closeInjuries]);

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
  else if (page.view === 'grid') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><LeagueGrid league={page.league ?? DEFAULT_LEAGUE} start={page.day} today={today} onDay={(d) => onPage({ ...page, view: 'day', team: undefined, day: d })} onStart={(d) => onPage({ ...page, day: d })} /></Suspense>;
  else if (page.view === 'notes') view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><NotesPage filter={notesFilter} onFilter={setNotesFilter} matchHref={(m) => shareUrl(matchDaySearch(page, m, model))} onSlate={() => onPage(allMatchesPage(page, today))}
    // FK-156: a day opened from its own note has the notes on show, else that note would not be there
    onDay={(d) => { setShowNotes(true); onPage(allMatchesPage(page, d)); }} dayHref={(d) => shareUrl(shareSearch(allMatchesPage(page, d)))}
    onMatch={openMatchDay} /></Suspense>;
  else if (page.view === 'clubs') view = <ClubsPage onClub={(id) => onPage(teamClickPage(page, id, today, today))} />;
  else if (page.view !== 'slate' && page.view !== 'spots') view = <DayList key={page.day} day={page.day} width={width} />;

  // FK-97: "My Slate" steps to the nearest day with a picked match (no such day: the same page, the arrow is off)
  const stepTo = (d: 1 | -1): Page => { if (!mine) return stepPage(page, d, model); const day = stepDay(pickedDays(model, picked, page.focus), page.day, d); return day ? { ...page, day } : page; };
  // FK-111: the day picker (‹ day ›, the date box, Today) is not in the menu on a page with a day: on a Slate it leads
  // the notes row (the row right above the Slate's top line), on Today the day strip's row (the first under the menu)
  // FK-120: a new day the open competition doesn't play on goes to "All matches"
  const onDayPage = (p: Page) => onPage(dayChangePage(page, p, model));
  const spots = page.view === 'spots';
  const dayPicker = dayView || spots ? <DateBlock page={page} today={today} onPage={onDayPage} stepTo={stepTo} /> : undefined;
  const notesBar = { store: notes, onShow: setShowNotes, lead: dayPicker, under: !page.scomp && !mine && <SpotsLine model={model} day={page.day} focus={page.focus} onSpot={(f) => onPage(spotsPage(page, page.day, f))} /> };
  if (spots) view = <Suspense fallback={<div className="fk-muted" style={{ padding: 14 }}>Loading…</div>}><SpotsPage day={page.day} spot={page.spot} onSpot={(spot) => onPage({ ...page, spot }, true)} onDay={(day) => onDayPage({ ...page, day })} onMatch={openMatchDay} /></Suspense>;
  if (page.view === 'slate') view = <Slate key={mine ? '*mine' : page.scomp ?? ''} day={page.day} comp={page.scomp} mine={mine} notes={notes} showNotes={showNotes} lookSwitch onDay={(d) => onDayPage({ ...page, day: d })} notesBar={notesBar} dayNote={showNotes && <DayNote store={notes} day={page.day} />} cards={SLATE_PAGE_CARDS} />;
  // FK-75: Today's and Clubs' controls sit in the header's tabs row; the other places keep their rows under the header
  const inHeader = controlsInHeader(page, width);
  const viewButton = behindView(width);
  const rows = (
    <PageRows page={page} today={today} onPage={onDayPage} stepTo={stepTo} inHeader={inHeader && !viewButton} rules={pageRules && { on: rulesOn === 'page', toggle: () => setRulesOn(rulesOn === 'page' ? undefined : 'page') }} extra={<>
      {page.view === 'list' && page.team && (
        <label className="fk-check" title="A quiet row for each day without a match between the club's first and last match (until a reload)"><input type="checkbox" checked={showRest} onChange={(e) => setShowRest(e.target.checked)} data-testid="show-rest" aria-label="Rest days" /> Rest days</label>
      )}
    </>} />
  );
  return (
    <Ctx.Provider value={ctx}>
      <div ref={rootRef} className="fk-root" style={{ width }} data-testid="footy" onMouseOver={(e) => { streak.onOver(e); around.handlers.onMouseOver(e); injuries.handlers.onMouseOver(e); }} onFocus={(e) => { streak.onOver(e); around.handlers.onFocus(e); injuries.handlers.onFocus(e); }} onMouseLeave={() => { streak.onLeave(); around.handlers.onMouseLeave(); injuries.handlers.onMouseLeave(); }} onContextMenu={rightClick.onContextMenu}>
        <Header page={page} today={today} history={history} onPage={onPage} controls={inHeader && !viewButton ? rows : undefined} view={viewButton ? rows : undefined}
          end={<>
            <ShareMenu pictures={page.view !== 'notes'} target={captureTarget} name={pagePart(page, model)} extras={copyDay ? { [GAUNTLET_DAY_TYPE]: gauntletDayText(copyDay.day, copyDay.what) } : undefined} />
            <button type="button" className="fk-icon-btn" title="Quick standings" aria-label="Quick standings" onClick={() => setStandings(standings ? null : { team: page.team })} data-testid="standings-button">
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M2 2.5h12v2H2zM2 6.5h12v1.6H2zM2 10h12v1.6H2zM2 13.4h12V15H2z" /><path fill="currentColor" d="M5.2 6.5h1.2V15H5.2z" opacity=".55" /></svg>
            </button>
            <HeadPop word="Options" title="Options: the tags beside the teams, and your notes as a file" testId="options-button" icon={<path d="M1.5 4.5h7M12.5 4.5h2M1.5 11.5h2M7.5 11.5h7M10.5 2.5v4M5.5 9.5v4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}>
              <span className="fk-pop-head">Tags beside each team</span>
              <TagVariantPicker value={tags} onChange={(v) => { setTags(v); saveTagVariant(v); }} />
              {tags !== 'off' && <><span className="fk-pop-head">Which tags show</span><TagMenu hidden={hiddenTags} onChange={(s) => { setHiddenTags(s); saveHiddenTags(s); }} /></>}
              <NotesBackup store={notes} />
            </HeadPop>
            <KeyButton page={page} />
          </>} />
        {!inHeader && !viewButton && rows}
        {/* the strip counts every followed club's matches: not shown on one competition's Slate (FK-95) */}
        {page.view === 'day' || spots ? (
          <div className="fk-day-row">
            <span className="fk-day-picker" data-testid="day-picker" data-capture-exclude="true">{dayPicker}</span>
            <DayStrip day={page.day} today={today} onDay={(d) => onDayPage({ ...page, day: d })} />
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
        {around.node}
        {injuries.node}
        <NotePopHost page={viewKey} onAll={() => onPage(notesPage(page))} />
        {rulesTarget && <Suspense fallback={null}><RulesBox target={rulesTarget} onClose={closeRules} /></Suspense>}
        {standings && <StandingsPopup team={standings.team} onClose={() => setStandings(null)} />}
      </div>
    </Ctx.Provider>
  );
}
