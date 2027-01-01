// The navigation, as pure functions over the page: the four main sections and their parts (FK-106's two-row menu), each
// competition's How (the way it's looked at), and the "Go anywhere" search entries. The header and the page's controls
// only draw what these return. The Where places (FK-65) are kept as the finer split the controls use (a league or a cup).

import type { LeagueSlug } from '../../config/season';
import type { Model } from '../data/model';
import { DEFAULT_TRAILING, TRAILING_COMPS } from '../data/trailing';
import { fold } from '../data/fold';
import { inFocus, type Focus } from '../data/focus';
import { compDayIndex } from '../data/slateDays';
import { currentEdition, currentYear, editionLabel, liveEditionOn } from '../data/edition';
import type { Snapshot } from '../data/snapshot';
import {
  CUP_SLUGS, DEFAULT_CUP, DEFAULT_LEAGUE, LEAGUE_SLUGS, LP_SLUGS, UCL_SLUG, isLpComp, lpOf, WC_LATEST, WC_NO_BRACKET, WC_SLUG, WC_YEARS, cupPage, historyPage, isLeague,
  ALL_MATCHES, allMatchesPage, compSlatePage, notesPage, spotsPage, MY_SLATE, mySlatePage, playerPage, simLeague, teamClickPage, type Page,
} from './page';

export type Where = 'today' | 'all' | 'clubs' | 'leagues' | 'cups' | 'tools';
export const WHERE: [Where, string, string][] = [
  ['today', 'Today', "The day's matches of every followed club, as a list"],
  // FK-95: the Slate with every competition, one click away from any page
  ['all', ALL_MATCHES, 'Every match of the day as cards, with your notes and the odds'],
  ['clubs', 'Clubs', "One club's calendar and list"],
  ['leagues', 'Leagues', 'League tables, calendars, simulators and history'],
  ['cups', 'Cups', 'Champions League, Libertadores, the World Cup and the other cups'],
  ['tools', 'Tools', 'Smaller tools (goals while trailing, find a player)'],
];

/** The competitions on the Cups place's What row, in order. */
export const CUP_WHAT = [...LP_SLUGS, ...CUP_SLUGS, WC_SLUG];

export const compName = (model: Model, slug: string) => (slug === WC_SLUG ? 'World Cup' : model.comp(slug).name);

/** The place a page belongs to. */
export function whereOf(p: Page): Where {
  switch (p.view) {
    case 'day': return 'today';
    // FK-95: a competition's Slate belongs to that competition's place
    case 'slate': return !p.scomp ? 'all' : isLeague(p.scomp) ? 'leagues' : 'cups';
    case 'notes': case 'spots': return 'all';
    case 'clubs': case 'cal': case 'list': return 'clubs';
    case 'table': case 'relegation': case 'rounds': case 'grid': return 'leagues';
    case 'whatif': return simLeague(p) ? 'leagues' : 'cups';
    case 'history': return isLeague(p.hcomp ?? DEFAULT_LEAGUE) ? 'leagues' : 'cups';
    case 'league': return isLeague(p.lcomp ?? DEFAULT_LEAGUE) ? 'leagues' : 'cups';
    case 'trailing': case 'player': return 'tools';
    default: return 'cups';
  }
}

/**
 * FK-75 / FK-106: the page's controls sit at the right of the header's second row, the section's parts at its left
 * taking what is left (the ones that don't fit go in "More"). This is the narrowest widget that holds the section's
 * widest set of controls beside the open part and "More" (e2e/fk106.spec.ts measures it). Narrower than that, the
 * controls go back under the header rather than being cut off. One number per section, so they never jump between pages.
 */
export const HEADER_CONTROLS_MIN: Record<Section, number> = { slate: 1200, matches: 1320, leagues: 1300, tables: 1300, tools: 700 };
export const controlsInHeader = (p: Page, width: number): boolean => width >= HEADER_CONTROLS_MIN[sectionOf(p)];
/** FK-164: in half a small screen the page's switches and the Focus are behind one "View" button (a phone keeps its rows). */
export const VIEW_BUTTON = { from: 580, under: 760 };
export const behindView = (width: number): boolean => width >= VIEW_BUTTON.from && width < VIEW_BUTTON.under;

/** FK-75: what the league / competition boxes list, in the order the buttons they replaced had. */
export const leagueOptions = (model: Model) => LEAGUE_SLUGS.map((x) => ({ value: x as string, name: model.comp(x).name }));
export const cupOptions = (model: Model) => CUP_WHAT.map((x) => ({ value: x, name: compName(model, x) }));
export const toolCompOptions = (model: Model) => trailingComps(model).map((x) => ({ value: x as string, name: model.comp(x).name }));

// ---------- Leagues ----------
export type LeagueHow = 'table' | 'race' | 'slate' | 'sim' | 'history';
export const LEAGUE_HOWS: [LeagueHow, string, string][] = [
  ['table', 'Table', 'The table now, and round by round'],
  ['race', 'Relegation', 'Who is in the drop zone, who is close, and the games left'],
  ['slate', 'Slate', "The league's matches of one day as cards, with your notes and the odds"],
  ['sim', 'Simulator', 'Pick the results left to play and see the table change'],
  ['history', 'History', 'Past seasons: final tables and champions'],
];

/** The league a page shows (or the last one shown, away from Leagues). */
export function leagueOf(p: Page): LeagueSlug {
  const c = p.view === 'history' ? p.hcomp : p.view === 'league' ? p.lcomp : p.view === 'slate' && p.scomp ? p.scomp : p.view === 'whatif' ? simLeague(p) : p.league;
  return isLeague(c) ? c : p.league ?? DEFAULT_LEAGUE;
}
export function leagueHowOf(p: Page): LeagueHow {
  return p.view === 'slate' ? 'slate' : p.view === 'whatif' ? 'sim' : p.view === 'history' ? 'history' : p.view === 'relegation' ? 'race' : 'table';
}
/** The day a day-by-day view opens on: the day already on screen in one (list, Slate, a competition's calendar), else today. */
export const shownDay = (p: Page, today: string) => (p.view === 'day' || p.view === 'slate' || p.view === 'league' || p.view === 'grid' || p.view === 'spots' ? p.day : today);
/** League `l` looked at `how` (the Slate opens on today unless the page already shows a day). */
export function leaguePage(p: Page, l: LeagueSlug, how: LeagueHow, today: string): Page {
  const base: Page = { ...p, league: l, team: undefined };
  if (how === 'slate') return compSlatePage(base, l, shownDay(p, today));
  if (how === 'sim') return { ...base, view: 'whatif', uclSim: false };
  if (how === 'history') return historyPage(base, l, p.view === 'history' && p.hcomp === l ? p.hseason : undefined);
  return { ...base, view: how === 'race' ? 'relegation' : 'table' };
}

// ---------- FK-144: the Leagues section, each league's own schedule ----------
export type ScheduleHow = 'list' | 'cal' | 'grid';
export const SCHEDULE_HOWS: [ScheduleHow, string, string][] = [
  ['list', 'List', "The league's games, one round at a time"],
  ['cal', 'Calendar', 'Every game of the league, a day or a week at a time'],
  ['grid', 'Grid', 'Every club of the league and all its games, two weeks at a time'],
];
export const scheduleHowOf = (p: Page): ScheduleHow => (p.view === 'league' ? 'cal' : p.view === 'grid' ? 'grid' : 'list');
/** League `l`'s schedule looked at `how`: the List on the round open for that league (else the one being played), the
 * Calendar and the Grid on the day on screen (else today). */
export function schedulePage(p: Page, l: LeagueSlug, how: ScheduleHow, today: string): Page {
  const base: Page = { ...p, league: l, team: undefined };
  if (how === 'cal') return { ...base, view: 'league', lcomp: l, day: shownDay(p, today), lmode: p.view === 'league' ? p.lmode : undefined, lmark: undefined };
  if (how === 'grid') return { ...base, view: 'grid', day: shownDay(p, today) };
  return { ...base, view: 'rounds', round: p.view === 'rounds' && p.league === l ? p.round : undefined };
}

// ---------- Cups ----------
export type CupHow = 'main' | 'pots' | 'cal' | 'slate' | 'sim' | 'history' | 'groups' | 'bracket';
export function cupHows(cup: string): [CupHow, string, string][] {
  if (cup === WC_SLUG) return [
    ['groups', 'Groups', "Every group's final table"],
    ['bracket', 'Bracket', 'The knockout rounds'],
    ['sim', 'Simulator', 'Change results and see the tables and bracket update'],
  ];
  const sim: [CupHow, string, string] = ['sim', 'Simulator', isLpComp(cup) ? 'Pick the results left to play and see the table and the knockout places change' : 'Pick the winner of each tie still to play'];
  const rest: [CupHow, string, string][] = [['cal', 'Calendar', 'Every game of the cup, a day or a week at a time'], ['slate', 'Slate', "The cup's matches of one day as cards, with your notes and the odds"], sim, ['history', 'History', 'Past seasons: brackets and champions']];
  if (cup === UCL_SLUG) return [['main', 'League phase', 'The league-phase table and the knockouts'], ['pots', 'Pots', 'The four pots of the draw'], ...rest];
  // FK-136 / FK-137: no Pots (footykit's data source has none for them) and no History (no free past data, pastSeries.ts)
  if (isLpComp(cup)) return [['main', 'League phase', 'The league-phase table and the knockouts'], ...rest.filter(([h]) => h !== 'history')];
  return [['main', 'Bracket', 'The bracket, groups and rules'], ...rest];
}

/** The cup a page shows (or the last one picked, away from Cups). */
export function cupOf(p: Page): string {
  if (p.view === 'ucl' || (p.view === 'whatif' && !simLeague(p))) return lpOf(p);
  if (p.view === 'wc') return WC_SLUG;
  if (p.view === 'cups') return p.cup ?? DEFAULT_CUP;
  if (p.view === 'history' && p.hcomp && !isLeague(p.hcomp)) return p.hcomp;
  if (p.view === 'league' && p.lcomp && !isLeague(p.lcomp)) return p.lcomp;
  if (p.view === 'slate' && p.scomp && !isLeague(p.scomp)) return p.scomp;
  return p.cup && CUP_WHAT.includes(p.cup) ? p.cup : UCL_SLUG;
}
export const wcYearOf = (p: Page) => p.wcYear ?? WC_LATEST;
/** The World Cup's How when none is picked: the bracket, or the groups for an edition without one. */
export const wcDefaultHow = (year: number): CupHow => (WC_NO_BRACKET.includes(year) ? 'groups' : 'bracket');
export function cupHowOf(p: Page): CupHow {
  switch (p.view) {
    case 'ucl': return p.uclTab === 'pots' ? 'pots' : 'main';
    case 'whatif': return 'sim';
    case 'cups': return p.cupSim ? 'sim' : 'main';
    case 'wc': return p.wcSim ? 'sim' : p.wcHow ?? wcDefaultHow(wcYearOf(p));
    case 'history': return 'history';
    case 'league': return 'cal';
    case 'slate': return 'slate';
    default: return 'main';
  }
}
/** Cup `cup` looked at `how`; a How the cup doesn't have falls back to its first. */
export function cupHowPage(p: Page, cup: string, how: CupHow, today: string): Page {
  const has = cupHows(cup).some(([h]) => h === how);
  const h: CupHow = has ? how : cup === WC_SLUG ? wcDefaultHow(wcYearOf(p)) : 'main';
  const base: Page = { ...p, cup, team: undefined };
  if (h === 'cal') return { ...base, view: 'league', lcomp: cup, day: shownDay(p, today), lmode: p.view === 'league' ? p.lmode : undefined };
  if (h === 'slate') return compSlatePage(base, cup, shownDay(p, today));
  if (h === 'history') return historyPage(base, cup, p.view === 'history' && p.hcomp === cup ? p.hseason : undefined);
  if (cup === WC_SLUG) {
    const keep = p.view === 'wc' ? { wcTeam: p.wcTeam } : { wcTeam: undefined };
    // the edition's default How is left out of the address (an old `?view=wc&year=…` link and a click land on the same page)
    return h === 'sim' ? { ...base, ...keep, view: 'wc', wcSim: true } : { ...base, ...keep, view: 'wc', wcSim: undefined, wcHow: (h === 'groups' || h === 'bracket') && h !== wcDefaultHow(wcYearOf(p)) ? h : undefined };
  }
  if (isLpComp(cup)) return h === 'sim' ? { ...base, view: 'whatif', uclSim: true } : { ...base, view: 'ucl', uclTab: h === 'pots' ? 'pots' : undefined };
  return { ...cupPage(base, cup), cupSim: h === 'sim' || undefined };
}
/** Another World Cup edition, the How kept. */
export const wcEditionPage = (p: Page, year: number): Page => ({ ...p, view: 'wc', cup: WC_SLUG, wcYear: year, wcAt: undefined });

// ---------- Today, All matches, Clubs, Tools ----------
/** FK-97: the two Slates of the "All matches" place: every match of the day, or only the picked ones. */
export type AllHow = 'all' | 'mine';
export const ALL_HOWS: [AllHow, string, string][] = [['all', ALL_MATCHES, 'Every match of the day as cards'], ['mine', MY_SLATE, 'Only the matches you picked: click the star on a card to pick it']];
export const allHowOf = (p: Page): AllHow => (p.view === 'slate' && p.smine ? 'mine' : 'all');
export const allHowPage = (p: Page, how: AllHow, today: string): Page => (how === 'mine' ? mySlatePage(p, shownDay(p, today)) : allMatchesPage(p, shownDay(p, today)));
export const CLUB_HOWS: ['cal' | 'list', string, string][] = [['cal', 'Calendar', "The club's matches on a calendar"], ['list', 'List', "The club's matches as a list"]];
export const TOOLS: ['trailing' | 'player', string, string][] = [['trailing', 'Trailing', 'Goals scored while trailing, per competition'], ['player', 'Player', 'Find any player and see who he is']];
export const trailingComps = (model: Model) => TRAILING_COMPS.filter((c) => model.snap.comps[c]);

/** FK-146: the league a section opens on: the last one, unless the focus hides it and the page isn't showing it (then
 * the first league of the focus). */
function focusLeague(p: Page): LeagueSlug {
  const l = leagueOf(p);
  return inFocus(l, p.focus) || whereOf(p) === 'leagues' ? l : LEAGUE_SLUGS.find((x) => inFocus(x, p.focus)) ?? l;
}

/** What a Where tab opens: the place as last seen where the page remembers it. */
export function whereTarget(p: Page, w: Where, today: string): Page {
  const base: Page = { ...p, team: undefined };
  if (w === 'today') return { ...base, view: 'day', day: today };
  // FK-95: from a day's list or a competition's Slate, the same day's full Slate; from anywhere else, today's
  if (w === 'all') return allMatchesPage(p, shownDay(p, today));
  if (w === 'clubs') return p.team && (p.view === 'cal' || p.view === 'list') ? p : { ...base, view: 'clubs' };
  if (w === 'leagues') return leaguePage(p, focusLeague(p), 'table', today);
  if (w === 'cups') { const c = cupOf(p); return cupHowPage(p, c, c === WC_SLUG ? wcDefaultHow(wcYearOf(p)) : 'main', today); }
  return { ...base, view: 'trailing', comp: p.comp ?? DEFAULT_TRAILING };
}

// ---------- FK-106: the two-row menu ----------
// The top row holds the main sections, always all on screen; the second row the open section's parts (the open one
// lit) and, at its right, the page's own controls. The lit section and the lit part say where you are (no trail).
export type Section = 'slate' | 'matches' | 'leagues' | 'tables' | 'tools';
export const SECTIONS: [Section, string, string][] = [
  ['slate', 'Slate', 'Every match of a day as cards, with your notes and the odds'],
  ['matches', 'Matches', "The day's matches as a list, and each club's calendar"],
  ['leagues', 'Leagues', "Each league's whole schedule, round by round or on a calendar"],
  ['tables', 'Tables', 'League tables, cups, the Champions League and the World Cup'],
  ['tools', 'Tools', 'Smaller tools (goals while trailing, find a player)'],
];

export function sectionOf(p: Page): Section {
  switch (p.view) {
    case 'slate': case 'notes': case 'spots': return 'slate';
    case 'day': case 'clubs': case 'cal': case 'list': return 'matches';
    case 'trailing': case 'player': return 'tools';
    case 'rounds': case 'grid': return 'leagues';
    // a league's calendar is in Leagues, a cup's stays in Tables
    case 'league': return isLeague(p.lcomp ?? DEFAULT_LEAGUE) ? 'leagues' : 'tables';
    default: return 'tables';
  }
}

/** The competition a Tables page shows (a league or a cup). */
export const tablesCompOf = (p: Page): string => (whereOf(p) === 'leagues' ? leagueOf(p) : cupOf(p));

// a league's and a cup's ways of looking that mean the same thing (a cup's "Bracket" is its main page, like a league's table)
const toCupHow = (h: LeagueHow): CupHow => (h === 'table' || h === 'race' ? 'main' : h);
const toLeagueHow = (h: CupHow): LeagueHow => (h === 'main' || h === 'pots' || h === 'groups' || h === 'bracket' || h === 'cal' ? 'table' : h);
/** The How a Tables page is looked at, in the league's words when it is a league's. */
const howOf = (p: Page): LeagueHow | CupHow => (whereOf(p) === 'leagues' ? leagueHowOf(p) : cupHowOf(p));

/** Competition `comp` on the Tables row: the same way of looking when the competition has it, else its first page. */
export function tablesPage(p: Page, comp: string, today: string): Page {
  const how = sectionOf(p) === 'tables' ? howOf(p) : 'table';
  const asLeague = (LEAGUE_HOWS.some(([h]) => h === how) ? how : toLeagueHow(how as CupHow)) as LeagueHow;
  if (isLeague(comp)) return leaguePage(p, comp, asLeague === 'slate' ? 'table' : asLeague, today);
  const asCup = (cupHows(comp).some(([h]) => h === how) ? how : toCupHow(asLeague)) as CupHow;
  return cupHowPage(p, comp, asCup === 'slate' ? 'main' : asCup, today);
}

/** What a section opens: Slate = every match of the day on screen (today elsewhere); Matches = today's list; Leagues = the
 * last league's List (FK-144: Leagues and Tables remember one league together); Tables = the
 * competition open (on Tables, or a competition's Slate) on its first page, else the last league's table; Tools = the tool. */
export function sectionTarget(p: Page, s: Section, today: string): Page {
  if (s === 'slate') return allMatchesPage(p, shownDay(p, today));
  if (s === 'matches') return whereTarget(p, 'today', today);
  if (s === 'tools') return whereTarget(p, 'tools', today);
  if (s === 'leagues') return schedulePage(p, focusLeague(p), 'list', today);
  const comp = p.view === 'slate' && p.scomp ? p.scomp : sectionOf(p) === 'tables' ? tablesCompOf(p) : undefined;
  if (comp) return isLeague(comp) ? leaguePage(p, comp, 'table', today) : cupHowPage(p, comp, comp === WC_SLUG ? wcDefaultHow(wcYearOf(p)) : 'main', today);
  return whereTarget(p, 'leagues', today);
}

export interface SubItem {
  /** the item's key (a competition's slug, a club's id, or the part's name) */
  value: string;
  label: string;
  tip?: string;
  page: Page;
  on: boolean;
  /** a club open: its logo, and the page the × goes to */
  club?: string;
  close?: Page;
}

/** FK-120: whether competition `comp` has a match on `day` (every match of it, like its Slate). */
export const playsOn = (model: Model, comp: string, day: string) => !!compDayIndex(model, comp).get(day)?.length;

/** FK-120: a day change (`from` → `to`) on a competition's Slate that has no match on the new day goes to "All matches". */
export function dayChangePage(from: Page, to: Page, model: Model): Page {
  // FK-161: another day's Spots shows every club again
  if (to.view === 'spots' && to.spot && to.day !== from.day) return { ...to, spot: undefined };
  if (to.view !== 'slate' || !to.scomp || to.day === from.day || playsOn(model, to.scomp, to.day)) return to;
  return allMatchesPage(to, to.day);
}

/** The open section's parts, in order (the second row; the ones that don't fit go in "More"). FK-146: with a focus, only
 * that side's competitions; the open one always stays, so a link to the other side still shows where you are. */
export const subItems = (p: Page, model: Model, today: string): SubItem[] => everySubItem(p, model, today).filter((x) => x.on || inFocus(x.value, p.focus));
/** FK-146: how many parts the focus leaves out. */
export const subHidden = (p: Page, model: Model, today: string): number => (p.focus ? everySubItem(p, model, today).length - subItems(p, model, today).length : 0);

// (a part that is not a competition, "all" or a club's id, is on no side: it always shows)
function everySubItem(p: Page, model: Model, today: string): SubItem[] {
  const s = sectionOf(p);
  if (s === 'slate') {
    const day = shownDay(p, today);
    // FK-120: only the competitions with a match on the day shown (the lit one stays, so a link to an empty day still
    // shows where you are)
    const comps = ([...LEAGUE_SLUGS, ...LP_SLUGS, ...CUP_SLUGS] as string[]).filter((c) => p.scomp === c || playsOn(model, c, day));
    return [
      { value: 'all', label: ALL_MATCHES, tip: 'Every match of the day as cards', page: allMatchesPage(p, day), on: p.view === 'slate' && !p.scomp && !p.smine },
      { value: 'mine', label: `★ ${MY_SLATE}`, tip: 'Only the matches you picked: click the star on a card to pick it', page: mySlatePage(p, day), on: p.view === 'slate' && !p.scomp && !!p.smine },
      { value: 'notes', label: 'Notes', tip: 'Every match you wrote a note on, the newest first', page: notesPage(p), on: p.view === 'notes' },
      { value: 'spots', label: 'Spots', tip: 'Which clubs of the day are rested, and which play twice this week', page: spotsPage(p, day), on: p.view === 'spots' },
      ...comps.map((c) => ({ value: c, label: model.comp(c).name, tip: `The ${model.comp(c).name}'s matches of the day as cards`, page: compSlatePage(p, c, day), on: p.scomp === c })),
    ];
  }
  if (s === 'matches') {
    const team = p.view === 'cal' || p.view === 'list' ? p.team : undefined;
    const out: SubItem[] = [
      { value: 'today', label: 'Today', tip: "The day's matches of every followed club, as a list", page: whereTarget(p, 'today', today), on: p.view === 'day' },
      { value: 'clubs', label: 'Clubs', tip: 'Every club: pick one to see its calendar', page: { ...p, view: 'clubs', team: undefined }, on: p.view === 'clubs' },
    ];
    if (team) out.push({ value: team, label: model.team(team).name, tip: `${model.team(team).name}'s matches`, page: p, on: true, club: team, close: { ...p, view: 'clubs', team: undefined } });
    return out;
  }
  if (s === 'leagues') {
    const on = leagueOf(p);
    // the lit one is the page itself (a round or a day picked is kept)
    return LEAGUE_SLUGS.map((l) => ({ value: l, label: compName(model, l), tip: `The ${compName(model, l)}'s schedule`, page: l === on ? p : schedulePage(p, l, scheduleHowOf(p), today), on: l === on }));
  }
  if (s === 'tables') {
    const on = tablesCompOf(p);
    return [...LEAGUE_SLUGS, ...CUP_WHAT].map((c) => ({ value: c, label: compName(model, c), page: tablesPage(p, c, today), on: c === on }));
  }
  return TOOLS.map(([v, label, tip]) => ({ value: v, label, tip, page: v === 'player' ? playerPage(p, p.view === 'player' ? p.pid : undefined) : { ...p, view: v, team: undefined }, on: p.view === v }));
}

const GAP = 2; // the parts row's gap (nav.css .fk-subs-line)
/**
 * Which parts stay in the row, in order: all of them when they fit, else the first ones that fit beside "More", the lit
 * one always among them (it takes the last place kept). Pure, so it is tested without a browser (tests/nav.test.ts).
 */
export function fitParts(widths: number[], more: number, room: number, lit: number): number[] {
  const all = widths.map((_, i) => i);
  const sum = (ix: number[]) => ix.reduce((t, i) => t + widths[i]! + GAP, 0);
  if (!widths.length || sum(all) <= room) return all;
  const keep: number[] = [];
  for (const i of all) {
    if (sum([...keep, i]) + more > room) break;
    keep.push(i);
  }
  if (lit >= 0 && !keep.includes(lit)) {
    while (keep.length && sum([...keep, lit]) + more > room) keep.pop();
    keep.push(lit);
  }
  return keep;
}

// ---------- Go anywhere ----------
export interface WcTeamEdition { code: string; name: string; year: number; reached: string }
export interface SearchEntry { label: string; kind: string; keys: string; page: Page; rank: number; /** FK-146: the competition it is about (a club: its league), for the focus */ comp?: string }

const entry = (label: string, kind: string, extra: string, page: Page, rank: number, comp?: string): SearchEntry => ({ label, kind, keys: fold(`${label} ${extra}`), page, rank, comp });

/** Every place, competition (in each of its Hows), club and World Cup edition; with the World Cup index loaded, every
 * team at every edition ("brazil 2002" → Brazil's 2002 World Cup). */
export function searchEntries(p: Page, model: Model, today: string, wc: WcTeamEdition[] = []): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const [sec, label, tip] of SECTIONS) out.push(entry(label, 'Section', tip, sectionTarget(p, sec, today), 0));
  out.push(entry(ALL_MATCHES, 'Slate', 'every match of the day cards slate', allMatchesPage(p, today), 1));
  out.push(entry('Today', 'Matches', "the day's matches list", whereTarget(p, 'today', today), 1));
  out.push(entry('Clubs', 'Matches', 'every club calendar list', whereTarget(p, 'clubs', today), 1));
  out.push(entry(MY_SLATE, 'Slate', 'picked starred favourites favorites slate', mySlatePage(p, today), 1));
  out.push(entry('Notes', 'Slate', 'my notes every match i wrote on words', notesPage(p), 1));
  out.push(entry('Spots', 'Slate', 'rested tired rest second match this week cup next long trip travel', spotsPage(p, today), 1));
  out.push(entry('Trailing', 'Tools', 'goals while trailing', { ...p, view: 'trailing', team: undefined }, 1));
  out.push(entry('Player', 'Tools', 'find a player who is this guy footballer', playerPage(p), 1));
  for (const l of LEAGUE_SLUGS) {
    const c = model.comp(l);
    for (const [h, how] of LEAGUE_HOWS) out.push(entry(h === 'table' ? c.name : `${c.name} · ${how}`, 'League', `${c.code} ${how} league${h === 'race' ? ' drop zone going down z4' : ''}`, leaguePage(p, l, h, today), h === 'table' ? 1 : 2, l));
  }
  for (const l of LEAGUE_SLUGS) {
    const c = model.comp(l);
    for (const [h, how] of SCHEDULE_HOWS) out.push(entry(`${c.name} · ${how}`, 'Schedule', `${c.code} league schedule fixtures games ${h === 'list' ? 'rounds matchday' : h === 'grid' ? 'clubs teams by days two weeks' : ''}`, schedulePage(p, l, h, today), 2, l));
  }
  for (const cup of CUP_WHAT) {
    const name = compName(model, cup);
    const code = cup === WC_SLUG ? 'WC fifa' : model.comp(cup).code;
    for (const [h, how] of cupHows(cup)) out.push(entry(h === 'main' ? name : `${name} · ${how}`, 'Cup', `${code} ${how} cup`, cupHowPage(p, cup, h, today), h === 'main' ? 1 : 2, cup));
  }
  for (const c of model.clubs) {
    const t = model.team(c.id);
    out.push(entry(c.name, 'Club', `${t.short} ${t.abbr} ${model.comp(c.league).name}`, teamClickPage(p, c.id, today, today), 1, c.league));
  }
  for (const y of WC_YEARS) out.push(entry(`World Cup ${y}`, 'World Cup', `wc fifa ${y}`, wcEditionPage({ ...p, wcTeam: undefined }, y), 2));
  for (const t of wc) out.push(entry(`${t.name} at the ${t.year} World Cup`, 'World Cup', `${t.code} ${t.reached} wc fifa`, { ...wcEditionPage(p, t.year), wcTeam: t.code }, 3));
  return out;
}

/** The entries matching every word of `query` (any order, case and accents ignored), best first. FK-146: with a
 * focus, that side's come first and the other side's after them (one named exactly keeps its place): nothing is left out. */
export function searchFind(entries: SearchEntry[], query: string, focus?: Focus, limit = 12): SearchEntry[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return entries.filter((e) => e.rank === 0);
  const q = fold(query).trim();
  return entries
    .filter((e) => words.every((w) => e.keys.includes(w)))
    .map((e) => ({ e, s: (fold(e.label) === q ? 0 : fold(e.label).startsWith(q) ? 1 : words.every((w) => fold(e.label).includes(w)) ? 2 : 3) * 10 + e.rank }))
    .map((x) => ({ ...x, late: x.s >= 10 && !inFocus(x.e.comp ?? '', focus) }))
    .sort((a, b) => Number(a.late) - Number(b.late) || a.s - b.s || a.e.label.length - b.e.label.length)
    .slice(0, limit)
    .map((x) => x.e);
}

// ---------- FK-128: the Rules box ----------
/** The competition and edition a page is about (its "Rules" button), or undefined on a page about no one competition. */
export function rulesTargetOf(p: Page, snap: Pick<Snapshot, 'matches' | 'generatedAt'>): { comp: string; edition: string } | undefined {
  const now = (comp: string) => ({ comp, edition: currentEdition(comp, snap) });
  switch (p.view) {
    case 'table': case 'relegation': case 'rounds': case 'grid': return now(p.league ?? DEFAULT_LEAGUE);
    case 'whatif': return now(simLeague(p) ?? lpOf(p));
    case 'ucl': return now(lpOf(p));
    case 'cups': return now(p.cup ?? DEFAULT_CUP);
    case 'wc': return { comp: WC_SLUG, edition: String(wcYearOf(p)) };
    // History opens on its newest season, the one before the season being played
    case 'history': { const c = p.hcomp ?? DEFAULT_LEAGUE; return { comp: c, edition: editionLabel(c, p.hseason ?? currentYear(c, snap) - 1) }; }
    case 'league': { const c = p.lcomp ?? DEFAULT_LEAGUE; return { comp: c, edition: liveEditionOn(c, p.day, snap) }; }
    case 'slate': return p.scomp ? { comp: p.scomp, edition: liveEditionOn(p.scomp, p.day, snap) } : undefined;
    default: return undefined;
  }
}
