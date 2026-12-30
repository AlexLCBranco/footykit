// The page on screen (view, day, team, span) and its pure helpers: the address it writes, the tab title, the page a
// team link opens. The widget raises page changes; only App.tsx touches the URL and history.

import type { LeagueSlug } from '../../config/season';
import { DEFAULT_TRAILING, TRAILING_COMPS } from '../data/trailing';
import type { LvMark } from '../data/compContext';
import type { RankBy } from '../data/leagueSplits';
import type { Focus } from '../data/focus';
import { isSpotFlag, type SpotFlag } from '../data/spots';
import { addDays, addMonths, monthLabel, monthOf, mondayOf, shortDay, type Model } from '../data/model';
import type { Match } from '../data/snapshot';
import { compMatchDays, stepDay } from '../data/slateDays';
import { ALL_MATCHES, MY_SLATE } from '../slate/names';
import { addDaysToSpan, parseZoom, zoomParam, zoomRange, type ZoomSpan } from '../data/zoom';

/** day = the day's matches (list), slate = the day as cards, cal = Team Calendar, list = Team List, ucl = the Champions
 * League page, whatif = a what-if simulator (the UCL's, or with `league` a league's), table = a league table, cups = the
 * cups pages, trailing = goals while trailing per competition, league = one competition's games, teams and standings
 * (FK-45), wc = the World Cup's editions (FK-59), relegation = a league's relegation race (FK-72, its league is `league`),
 * player = find a player and see who he is (FK-138, the player is `pid`), rounds = a league's schedule one round at a time
 * (FK-144, its league is `league`, its round `round`), grid = a league's clubs by days (FK-145, two weeks from `day`), notes =
 * every match with a note (FK-155), spots = how rested the day's clubs are (FK-161) */
export type View = 'day' | 'slate' | 'clubs' | 'cal' | 'list' | 'ucl' | 'whatif' | 'table' | 'cups' | 'trailing' | 'league' | 'wc' | 'history' | 'relegation' | 'player' | 'rounds' | 'grid' | 'notes' | 'spots';
/** FK-65: the World Cup page's How (the simulator is `wcSim`); unset = Bracket, or Groups for an edition with no bracket */
export type WcHow = 'groups' | 'bracket';
/** FK-65: the one World Cup with no knockout bracket (a final group decided the title); tests/nav.test.ts checks the data */
export const WC_NO_BRACKET = [1950];
/** FK-45: the League view's modes, calendarkit's List (one day) and Calendar (a week of days) */
export type LeagueMode = 'list' | 'cal';
/** FK-145: how many days a league's Grid shows. */
export const GRID_DAYS = 14;
export type Span = 1 | 2 | 'month';

export interface Page {
  view: View;
  /** the day shown by day / slate, and the day the team views start from */
  day: string;
  /** team views */
  team?: string;
  /** the league table shown (view `table`) and the league simulated (view `whatif`, unless `uclSim`) */
  league?: LeagueSlug;
  /** view `whatif` shows the UCL's simulator. Its own flag, so opening it keeps `league` for the Tables page; a page
   * with no `league` is the UCL's too (an address without one, or history from before the flag). */
  uclSim?: boolean;
  /** FK-144: the round shown (view `rounds`); unset = the one being played, or the next one */
  round?: number;
  /** the cup shown (view `cups`); FK-65: also the last cup picked anywhere (the Cups tab goes back to it) */
  cup?: string;
  /** FK-65: a cup page (view `cups`) shows its simulator */
  cupSim?: boolean;
  /** FK-65: the World Cup page's Groups or Bracket */
  wcHow?: WcHow;
  /** the competition shown (view `trailing`) */
  comp?: string;
  /** FK-45: the competition the League view shows, and its mode (List when unset); its day is `day` */
  lcomp?: string;
  lmode?: LeagueMode;
  /** FK-95: the competition whose Slate is shown (view `slate`); unset = "All matches", every followed club's match of the day */
  scomp?: string;
  /** FK-97: view `slate` shows "My Slate": only the matches the person picked (never together with `scomp`) */
  smine?: boolean;
  /** FK-161: the one spot the Spots page is narrowed to (view `spots`), in the address as `spot=cup`; another day shows all */
  spot?: SpotFlag;
  /** FK-82: the rows or tie the League view outlines (a competition icon's click), for that competition only; FK-123: in the
   * address (`team=`) when it is one team's row (a place chip's click) */
  lmark?: { comp: string; mark: LvMark };
  /** a window picked on a Slate strip: its first day, highlighted on that club's Team Calendar (not in the address) */
  hl?: { team: string; start: string };
  /** FK-59: the World Cup edition shown (view `wc`; the latest when unset) and the team whose World Cup history is open */
  wcYear?: number;
  wcTeam?: string;
  /** FK-60: the World Cup simulator is open on the edition */
  wcSim?: boolean;
  /** FK-71: the point of the group stage shown (after matchday 1 or 2); unset = the final results */
  wcAt?: number;
  /** FK-64: the competition whose history is shown (view `history`) and the season (the latest when unset) */
  hcomp?: string;
  hseason?: number;
  /** FK-78: the knockout tie outlined on the history page (the two team ids, sorted, joined by "-") */
  htie?: string;
  /** FK-147: the teams whose rows are lit in league `league`'s table (views `table`, `relegation` and that league's
   * `league`), in the address as `team=359-360`; a place chip's click (FK-85, FK-123) arrives as one lit row */
  lit?: { league: LeagueSlug; teams: string[] };
  /** FK-150: the record league `league`'s table is ranked by (views `table` and that league's `league`; unset = the real
   * order), in the address as `by=away` */
  rank?: { league: LeagueSlug; by: RankBy };
  /** the Champions League page's tab (view `ucl`); the table when unset */
  uclTab?: 'table' | 'pots';
  span: Span;
  /** Team Calendar: first Monday shown (1 / 2 weeks) */
  week: string;
  /** Team Calendar month; Team List's last month */
  month: string;
  /** Team List's first month ("load earlier" moves it back) */
  listFrom: string;
  /** FK-129: the club's Calendar or List shows only this stretch of days, as big cells (cut with the selection box) */
  zoom?: ZoomSpan;
  /** FK-130: the club's Calendar or List shows a second club beside it (its id), a month at a time */
  vs?: string;
  /** FK-130: the match the two clubs' side-by-side view was opened from (lit on both sides) */
  vsMatch?: string;
  /** FK-146: the side the whole site is narrowed to (unset = both). In the page, so a change is a step of ← →; not in the
   * address: a link shows its page and leaves the reader's own choice (kept in the browser, src/data/focus.ts) alone. */
  focus?: Focus;
  /** FK-138: the player the Player page shows (his ESPN id); unset = the search alone */
  pid?: string;
}

/** FK-138: the Player page, on player `id` (none: the search alone). */
export const playerPage = (p: Page, id?: string): Page => ({ ...p, view: 'player', team: undefined, pid: id });
// FK-138: players' names, once the Player page's list has arrived, for the tab title (the list is not in the main chunk)
const playerNames = new Map<string, string>();
export const rememberPlayerName = (id: string, name: string) => { playerNames.set(id, name); };

export const SITE_NAME = 'FootyKit';
export { ALL_MATCHES, MY_SLATE };
/** FK-95: the Slate with every followed club's match of `day`. */
export const allMatchesPage = (p: Page, day: string): Page => ({ ...p, view: 'slate', scomp: undefined, smine: undefined, team: undefined, day, hl: undefined });
/** FK-97: the Slate with only the picked matches. */
export const mySlatePage = (p: Page, day: string): Page => ({ ...allMatchesPage(p, day), smine: true });
/** FK-155: every match with a note. */
export const notesPage = (p: Page): Page => ({ ...p, view: 'notes', scomp: undefined, smine: undefined, team: undefined, hl: undefined });
/** FK-161: how rested the clubs of `day` are, or only the ones with `spot`. */
export const spotsPage = (p: Page, day: string, spot?: SpotFlag): Page => ({ ...allMatchesPage(p, day), view: 'spots', spot });
/** FK-95: one competition's Slate on `day`. */
export const compSlatePage = (p: Page, comp: string, day: string): Page => ({ ...p, view: 'slate', scomp: comp, smine: undefined, team: undefined, day, hl: undefined });

// the tables' order; a plain list so the main chunk doesn't carry the league rules (config/leagues.ts, lazy page)
export const LEAGUE_SLUGS: LeagueSlug[] = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];
export const DEFAULT_LEAGUE: LeagueSlug = LEAGUE_SLUGS[0]!;
// the cups page's competitions (config/conmebol.ts and config/domesticCups.ts hold their rules; a plain list keeps them out of the main chunk)
export const CUP_SLUGS = ['conmebol.libertadores', 'conmebol.sudamericana', 'bra.copa_do_brazil', 'eng.fa', 'eng.league_cup', 'esp.copa_del_rey', 'ita.coppa_italia', 'ger.dfb_pokal', 'fra.coupe_de_france'];
export const DEFAULT_CUP = CUP_SLUGS[0]!;
/** FK-29: the Champions League is listed with the cups; picking it opens its own page (view `ucl`). */
export const UCL_SLUG = 'uefa.champions';
/** FK-136 / FK-137: the Europa League and the Conference League have the Champions League's page (view `ucl`, its
 * competition in `cup`), from the same code. */
export const UEL_SLUG = 'uefa.europa';
export const UECL_SLUG = 'uefa.europa.conf';
/** The competitions with a 36-team league phase, in the menus' order. */
export const LP_SLUGS = [UCL_SLUG, UEL_SLUG, UECL_SLUG];
export const isLpComp = (c: string | null | undefined): c is string => !!c && LP_SLUGS.includes(c);
/** The league-phase competition a `ucl` page (or a league-phase simulator) shows: the Champions League unless `cup` names another. */
export const lpOf = (p: Pick<Page, 'cup'>): string => (isLpComp(p.cup) ? p.cup : UCL_SLUG);
/** FK-45: the League view's picker: the six leagues, the Champions League, then the cups (the Cups tab's order). */
/** FK-59: the World Cup, last in the Cups picker; its page is view `wc`. */
export const WC_SLUG = 'fifa.world';
export const WC_YEARS = [1930, 1934, 1938, 1950, 1954, 1958, 1962, 1966, 1970, 1974, 1978, 1982, 1986, 1990, 1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022, 2026];
export const WC_LATEST = WC_YEARS[WC_YEARS.length - 1]!;
export const LEAGUE_VIEW_COMPS = [...LEAGUE_SLUGS, ...LP_SLUGS, ...CUP_SLUGS];
export const isLeagueViewComp = (c: string | null | undefined): c is string => !!c && LEAGUE_VIEW_COMPS.includes(c);
/** FK-45 / FK-46: the League view of competition `comp` on `day` (List mode unless the page was already in Calendar). */
export const leagueViewPage = (p: Page, comp: string, day: string): Page => ({ ...p, view: 'league', team: undefined, lcomp: comp, ...(isLeague(comp) ? { league: comp } : {}), day, lmode: p.view === 'league' ? p.lmode : undefined, lmark: undefined });
export const isLeague = (x: unknown): x is LeagueSlug => LEAGUE_SLUGS.includes(x as LeagueSlug);

/** The league a `whatif` page simulates, or undefined for the UCL's simulator. */
export const simLeague = (p: Page): LeagueSlug | undefined => (p.uclSim ? undefined : p.league);
export const uclWhatIfPage = (p: Page): Page => ({ ...p, view: 'whatif', uclSim: true });
export const leagueWhatIfPage = (p: Page): Page => ({ ...p, view: 'whatif', uclSim: false, league: p.league ?? DEFAULT_LEAGUE });

export function defaultPage(today: string): Page {
  return { view: 'day', day: today, span: 2, week: mondayOf(today), month: monthOf(today), listFrom: monthOf(today) };
}

/** A team view of `team` around `day` (team names and logos open the Team Calendar, keeping the span shown). */
export function teamPage(p: Page, team: string, day: string, view: View = 'cal'): Page {
  return { ...p, view, team, day, week: mondayOf(day), month: monthOf(day), listFrom: monthOf(day), zoom: undefined, vs: undefined, vsMatch: undefined };
}

/** What a click on a team name opens, anywhere: its Team Calendar in month span on the current month (Alex). The 1 /
 * 2-week spans stay on the bar; one picked there is kept by the page until the next team-name click. */
export function teamClickPage(p: Page, team: string, day: string, today: string): Page {
  return { ...teamPage(p, team, day, 'cal'), span: 'month', month: monthOf(today), hl: undefined };
}

/** A window clicked on a Slate strip: the club's Team Calendar in month span on the window's month, the window's days
 * highlighted (in their own colour, not today's). */
export function windowClickPage(p: Page, team: string, start: string): Page {
  return { ...teamPage(p, team, start, 'cal'), span: 'month', month: monthOf(start), hl: { team, start } };
}

/** FK-147: the rows page `p` lights: only the ones picked in the league it shows. */
export function litOf(p: Page): string[] {
  const league = p.view === 'league' ? p.lcomp ?? DEFAULT_LEAGUE : p.view === 'table' || p.view === 'relegation' ? p.league ?? DEFAULT_LEAGUE : undefined;
  return league && p.lit?.league === league ? p.lit.teams : [];
}
/** `teams` lit in league `league`'s table (none: no row). */
export const litIn = (league: LeagueSlug, teams: string[]): Page['lit'] => (teams.length ? { league, teams } : undefined);

// a plain list: src/data/leagueSplits.ts brings the league rules, which stay out of the main chunk
const RANK_BYS: RankBy[] = ['home', 'away', 'top', 'bottom'];
/** FK-150: the record page `p`'s league table is ranked by: only the one picked in the league it shows. */
export function rankOf(p: Page): RankBy | undefined {
  const league = p.view === 'league' ? p.lcomp ?? DEFAULT_LEAGUE : p.view === 'table' ? p.league ?? DEFAULT_LEAGUE : undefined;
  return league && p.rank?.league === league ? p.rank.by : undefined;
}
export const rankIn = (league: LeagueSlug, by: string | null | undefined): Page['rank'] => (RANK_BYS.includes(by as RankBy) ? { league, by: by as RankBy } : undefined);

/** FK-123: the one team a cup's League view outlines (a place chip's click), the part of its mark the address keeps. */
const markedTeam = (p: Page) => (p.lmark && p.lmark.comp === p.lcomp && p.lmark.mark.kind === 'rows' && p.lmark.mark.teams[0] === p.lmark.mark.teams[1] ? p.lmark.mark.teams[0] : undefined);

/** The address of a page. Its `date=` only says what is on screen: a fresh visit never reads it back (FK-148), or a bookmark
 * would open on the day it was saved. A link that means a day says `day=` (`pageFromSearch`), which is never written here. */
export function pageSearch(p: Page): string {
  const q = new URLSearchParams();
  if (p.view !== 'day') q.set('view', p.view);
  if (p.team && (p.view === 'cal' || p.view === 'list')) q.set('team', p.team);
  if (p.view === 'cal') q.set('span', String(p.span));
  if (zoomOf(p)) { q.set('zoom', zoomParam(p.zoom!)); return `?${q}`; }
  if (vsOf(p)) { q.set('vs', p.vs!); if (p.vsMatch) q.set('match', p.vsMatch); }
  if (p.view === 'whatif' && simLeague(p)) { q.set('league', simLeague(p)!); return `?${q}`; }
  if (p.view === 'ucl' && p.uclTab === 'pots' && lpOf(p) === UCL_SLUG) q.set('tab', 'pots');
  // FK-136: the Champions League's addresses stay as they were; the other league-phase competitions name themselves
  if ((p.view === 'ucl' || p.view === 'whatif') && lpOf(p) !== UCL_SLUG) q.set('cup', lpOf(p));
  if (p.view === 'ucl' || p.view === 'whatif') return `?${q}`;
  if (p.view === 'table' || p.view === 'relegation') { q.set('league', p.league ?? DEFAULT_LEAGUE); if (litOf(p).length) q.set('team', litOf(p).join('-')); if (rankOf(p)) q.set('by', rankOf(p)!); return `?${q}`; }
  if (p.view === 'rounds') { q.set('league', p.league ?? DEFAULT_LEAGUE); if (p.round) q.set('round', String(p.round)); return `?${q}`; }
  if (p.view === 'clubs' || p.view === 'notes') return `?${q}`;
  if (p.view === 'cups') { q.set('cup', p.cup ?? DEFAULT_CUP); if (p.cupSim) q.set('sim', '1'); return `?${q}`; }
  if (p.view === 'trailing') { q.set('comp', p.comp ?? DEFAULT_TRAILING); return `?${q}`; }
  if (p.view === 'player') { if (p.pid) q.set('id', p.pid); return `?${q}`; }
  if (p.view === 'wc') { q.set('year', String(p.wcYear ?? WC_LATEST)); if (p.wcTeam) q.set('team', p.wcTeam); if (p.wcSim) q.set('sim', '1'); else if (p.wcHow) q.set('how', p.wcHow); if (p.wcAt) q.set('at', String(p.wcAt)); return `?${q}`; }
  if (p.view === 'history') { q.set('comp', p.hcomp ?? DEFAULT_LEAGUE); if (p.hseason) q.set('season', String(p.hseason)); if (p.htie) q.set('tie', p.htie); return `?${q}`; }
  if (p.view === 'grid') q.set('league', p.league ?? DEFAULT_LEAGUE);
  if (p.view === 'league') { q.set('comp', p.lcomp ?? DEFAULT_LEAGUE); if (p.lmode === 'cal') q.set('mode', 'cal'); const t = litOf(p).join('-') || markedTeam(p); if (t) q.set('team', t); if (rankOf(p)) q.set('by', rankOf(p)!); }
  if (p.view === 'slate' && p.scomp) q.set('comp', p.scomp);
  else if (p.view === 'slate' && p.smine) q.set('mine', '1');
  if (p.view === 'spots' && p.spot) q.set('spot', p.spot);
  q.set('date', p.view === 'cal' ? (p.span === 'month' ? p.month : p.week) : p.view === 'list' ? p.month : p.day);
  return `?${q}`;
}

/** FK-152: at most this many outlined matches in a link. */
export const SHARE_GAMES_MAX = 40;
/** FK-152: the address of page `p` as a link to share: the day (month, week) on screen as `day=`, which a fresh visit does
 * read, instead of `date=`; `games` = the matches it outlines. Nothing personal: no notes, picks or focus. */
export function shareSearch(p: Page, games: readonly string[] = []): string {
  const q = new URLSearchParams(pageSearch(p));
  const zoomed = q.has('zoom');
  if (p.view === 'day' || (q.has('date') && !zoomed)) q.set('day', p.view === 'cal' ? (p.span === 'month' || vsOf(p) ? `${p.month}-01` : p.week) : p.view === 'list' ? `${p.month}-01` : p.day);
  q.delete('date');
  if (p.view === 'list' && !zoomed && !vsOf(p) && p.listFrom < p.month) q.set('from', p.listFrom);
  if (games.length) q.set('games', games.slice(0, SHARE_GAMES_MAX).join(','));
  return `?${q}`;
}
/** The Slate of a match's own day: "All matches" when it is there, else its competition's. */
export function matchDayPage(p: Page, m: Match, model: Model): Page {
  const day = model.dayOf(m);
  const all = (model.byDay.get(day) ?? []).some((x) => x.id === m.id) || !isLeagueViewComp(m.c);
  return all ? allMatchesPage(p, day) : compSlatePage(p, m.c, day);
}
/** FK-152: a link to it, the match outlined. */
export const matchDaySearch = (p: Page, m: Match, model: Model): string => shareSearch(matchDayPage(p, m, model), [m.id]);
/** FK-152: the matches a link outlines (`games=`), the ones the data has. */
export function gamesFromSearch(search: string, model: Model): string[] {
  const ids = new Set((new URLSearchParams(search).get('games') ?? '').split(',').filter((id) => /^\d{5,12}$/.test(id)).slice(0, SHARE_GAMES_MAX));
  return ids.size ? model.snap.matches.filter((m) => ids.has(m.id)).map((m) => m.id) : [];
}

/** FK-130: the second club a club page shows beside its own, if any. */
export const vsOf = (p: Page): string | undefined => ((p.view === 'cal' || p.view === 'list') && p.team && p.vs && p.vs !== p.team ? p.vs : undefined);

/** FK-130: clubs `a` (left) and `b` (right) side by side on `day`'s month (from a match: that match lit). A List stays a
 * List; anything else opens the two Calendars. */
export function comparePage(p: Page, a: string, b: string, day: string, match?: string): Page {
  return { ...teamPage(p, a, day, p.view === 'list' ? 'list' : 'cal'), span: 'month', vs: b, vsMatch: match };
}

/** FK-129: the stretch a club page shows zoomed, if any (only the club's Calendar and List have one). */
export const zoomOf = (p: Page): ZoomSpan | undefined => ((p.view === 'cal' || p.view === 'list') && p.team && !vsOf(p) ? p.zoom : undefined);

/** FK-142: a real day, "YYYY-MM-DD" (Date rolls Feb 31 over to March, so the day must come back unchanged). */
const isDay = (x: string | null): x is string => !!x && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T12:00:00Z`)) && addDays(x, 0) === x;

/** The page a fresh visit opens: the address's view, team and span, on today. FK-148: `day=` and no view (bettracker's
 * "Football" link) opens the day view on that day; `date=`, which the app writes itself, is never read. FK-152: every page
 * that shows a day, week or month opens on `day=` (a shared link). */
export function pageFromSearch(search: string, today: string, model: Model): Page {
  const q = new URLSearchParams(search);
  const p = defaultPage(today);
  const view = q.get('view');
  const day = q.get('day');
  if (!view && isDay(day)) return defaultPage(day);
  const from = q.get('from');
  const team = q.get('team') ?? undefined;
  const litTeams = team && /^\d+(-\d+)*$/.test(team) ? [...new Set(team.split('-'))] : [];
  const span = q.get('span');
  if (span === '1' || span === '2') p.span = Number(span) as 1 | 2;
  else if (span === 'month') p.span = 'month';
  if ((view === 'cal' || view === 'list') && team && model.followed.has(team)) {
    // a team link from another page (the Slate part's teamCalendarUrl) names the day to open around: `day=`
    // (`on=` in links made before FK-148).
    // FK-129: a zoomed stretch is read back (a reload or a shared link shows the same days)
    const zoom = parseZoom(q.get('zoom'));
    if (zoom) return { ...teamPage(p, team, zoom.from, view), zoom };
    // FK-130: two clubs side by side: the match's month when the address names one, else this month
    const vs = q.get('vs');
    if (vs && vs !== team && model.followed.has(vs)) {
      const m = q.get('match') ? model.snap.matches.find((x) => x.id === q.get('match')) : undefined;
      return comparePage({ ...p, view }, team, vs, isDay(day) ? day : m ? model.dayOf(m) : today, m?.id);
    }
    const on = day ?? q.get('on');
    if (isDay(on)) {
      const at = view === 'cal' && !span ? teamClickPage(p, team, on, today) : teamPage(p, team, on, view);
      return view === 'list' && from && isDay(`${from}-01`) && from < at.month ? { ...at, listFrom: from } : at;
    }
    return { ...p, view, team };
  }
  if (isDay(day) && (view === 'slate' || view === 'league' || view === 'grid' || view === 'spots')) p.day = day;
  if (view === 'whatif') { const l = q.get('league'); const c = q.get('cup'); return isLeague(l) ? { ...p, view, league: l } : isLpComp(c) ? { ...p, view, uclSim: true, cup: c } : { ...p, view }; }
  if (view === 'ucl') { const c = q.get('cup'); const cup = isLpComp(c) ? c : UCL_SLUG; return q.get('tab') === 'pots' && cup === UCL_SLUG ? { ...p, view, cup, uclTab: 'pots' } : { ...p, view, cup }; }
  if (view === 'slate') { const c = q.get('comp'); return isLeagueViewComp(c) ? { ...p, view, scomp: c } : q.get('mine') === '1' ? { ...p, view, smine: true } : { ...p, view }; }
  if (view === 'clubs' || view === 'notes') return { ...p, view };
  if (view === 'spots') { const s = q.get('spot'); return spotsPage(p, p.day, isSpotFlag(s) ? s : undefined); }
  if (view === 'wc' || (view === 'cups' && q.get('cup') === WC_SLUG)) {
    const y = Number(q.get('year')); const t = q.get('team');
    return { ...p, view: 'wc', cup: WC_SLUG, wcYear: WC_YEARS.includes(y) ? y : WC_LATEST, ...(t && /^[A-Z]{3}$/.test(t) ? { wcTeam: t } : {}), ...(q.get('sim') === '1' ? { wcSim: true } : {}), ...(q.get('how') === 'groups' || q.get('how') === 'bracket' ? { wcHow: q.get('how') as WcHow } : {}), ...(q.get('at') === '1' || q.get('at') === '2' ? { wcAt: Number(q.get('at')) } : {}) };
  }
  if (view === 'history') { const c = q.get('comp'); const y = Number(q.get('season')); return { ...p, view, hcomp: c && /^[a-z]+(\.[a-z0-9_]+)+$/.test(c) ? c : DEFAULT_LEAGUE, ...(y > 1900 ? { hseason: y } : {}), ...(/^\d+-\d+$/.test(q.get('tie') ?? '') ? { htie: q.get('tie')! } : {}) }; }
  if (view === 'cups') { const c = q.get('cup'); if (isLpComp(c)) return { ...p, view: 'ucl', cup: c }; return { ...p, view, cup: c && CUP_SLUGS.includes(c) ? c : DEFAULT_CUP, ...(q.get('sim') === '1' ? { cupSim: true } : {}) }; }
  if (view === 'player') { const id = q.get('id'); return { ...p, view, ...(id && /^\d+$/.test(id) ? { pid: id } : {}) }; }
  if (view === 'trailing') { const c = q.get('comp'); return { ...p, view, comp: c && TRAILING_COMPS.includes(c) ? c : DEFAULT_TRAILING }; }
  if (view === 'league') {
    const lcomp = isLeagueViewComp(q.get('comp')) ? q.get('comp')! : DEFAULT_LEAGUE;
    return { ...p, view, lcomp, ...(isLeague(lcomp) ? { league: lcomp, lit: litIn(lcomp, litTeams), rank: rankIn(lcomp, q.get('by')) } : {}), lmode: q.get('mode') === 'cal' ? 'cal' : undefined, ...(!isLeague(lcomp) && team && /^\d+$/.test(team) ? { lmark: { comp: lcomp, mark: { kind: 'rows' as const, teams: [team, team] as [string, string] } } } : {}) };
  }
  if (view === 'rounds') { const l = q.get('league'); const n = Number(q.get('round')); return { ...p, view, league: isLeague(l) ? l : DEFAULT_LEAGUE, ...(Number.isInteger(n) && n > 0 ? { round: n } : {}) }; }
  if (view === 'grid') { const l = q.get('league'); return { ...p, view, league: isLeague(l) ? l : DEFAULT_LEAGUE }; }
  if (view === 'table' || view === 'relegation') { const l = q.get('league'); const league = isLeague(l) ? l : DEFAULT_LEAGUE; return { ...p, view, league, lit: litIn(league, litTeams), ...(view === 'table' ? { rank: rankIn(league, q.get('by')) } : {}) }; }
  return p;
}

export function isPage(x: unknown): x is Page {
  const p = x as Page;
  return !!p && typeof p === 'object' && ['day', 'slate', 'clubs', 'cal', 'list', 'ucl', 'whatif', 'table', 'cups', 'trailing', 'league', 'wc', 'history', 'relegation', 'player', 'rounds', 'grid', 'notes', 'spots'].includes(p.view) && typeof p.day === 'string' && typeof p.week === 'string' && typeof p.month === 'string' && typeof p.listFrom === 'string';
}

/** "Nov 8 – 14", "Nov 29 – Dec 5" (calendarkit's pageTitle.ts) */
const dayRange = (from: string, to: string) => (from.slice(0, 7) === to.slice(0, 7) ? `${shortDay(from)} – ${Number(to.slice(8, 10))}` : `${shortDay(from)} – ${shortDay(to)}`);
/** "Nov 2026", "Oct – Nov 2026", "Dec 2026 – Jan 2027" */
const monthRange = (from: string, to: string) =>
  from === to ? monthLabel(from, false) : from.slice(0, 4) === to.slice(0, 4) ? `${monthLabel(from, false).slice(0, 3)} – ${monthLabel(to, false)}` : `${monthLabel(from, false)} – ${monthLabel(to, false)}`;

/** The tab title's page part, most specific first, worded like calendarkit's ("ARS schedule · Nov 2026", "ARS list ·
 * Oct – Nov 2026", "Day · Nov 21", "Slate · Nov 21"). */
export function pagePart(p: Page, model: Model): string {
  const abbr = p.team ? model.team(p.team).abbr : '';
  if (zoomOf(p)) return `${abbr} · ${zoomRange(p.zoom!)}`;
  if (vsOf(p)) return `${abbr} and ${model.team(p.vs!).abbr} · ${monthLabel(p.month, false)}`;
  if (p.view === 'cal') return `${abbr} schedule · ${p.span === 'month' ? monthLabel(p.month, false) : dayRange(p.week, addDays(p.week, 7 * p.span - 1))}`;
  if (p.view === 'list') return `${abbr} list · ${monthRange(p.listFrom, p.month)}`;
  if (p.view === 'slate') return `${p.scomp ? `${model.comp(p.scomp).name} Slate` : p.smine ? MY_SLATE : ALL_MATCHES} · ${shortDay(p.day)}`;
  if (p.view === 'clubs') return 'Clubs';
  if (p.view === 'notes') return 'My notes';
  if (p.view === 'spots') return `Spots · ${shortDay(p.day)}`;
  if (p.view === 'ucl') return lpOf(p) !== UCL_SLUG ? model.comp(lpOf(p)).name : p.uclTab === 'pots' ? 'Champions League pots' : 'Champions League';
  if (p.view === 'whatif') { const l = simLeague(p); return `${l ? model.comp(l).name : lpOf(p) === UCL_SLUG ? 'UCL' : model.comp(lpOf(p)).name} simulator`; }
  if (p.view === 'table') return `${model.comp(p.league ?? DEFAULT_LEAGUE).name} table`;
  if (p.view === 'rounds') return `${model.comp(p.league ?? DEFAULT_LEAGUE).name} ${p.round ? `round ${p.round}` : 'schedule'}`;
  if (p.view === 'grid') return `${model.comp(p.league ?? DEFAULT_LEAGUE).name} grid · ${dayRange(p.day, addDays(p.day, GRID_DAYS - 1))}`;
  if (p.view === 'relegation') return `${model.comp(p.league ?? DEFAULT_LEAGUE).name} relegation race`;
  if (p.view === 'cups') return `${model.comp(p.cup ?? DEFAULT_CUP).name}${p.cupSim ? ' simulator' : ''}`;
  if (p.view === 'trailing') return `${model.comp(p.comp ?? DEFAULT_TRAILING).name} goals while trailing`;
  if (p.view === 'player') { const n = p.pid && playerNames.get(p.pid); return n ? `Player · ${n}` : 'Player'; }
  if (p.view === 'history') return `${model.comp(p.hcomp ?? DEFAULT_LEAGUE).name} history${p.hseason ? ` · ${p.hseason}` : ''}`;
  if (p.view === 'wc') return `World Cup ${p.wcYear ?? WC_LATEST}${p.wcSim ? ' simulator' : p.wcHow ? ` ${p.wcHow}` : ''}${p.wcAt ? ` after matchday ${p.wcAt}` : ''}`;
  if (p.view === 'league') { const w = mondayOf(p.day); return `${model.comp(p.lcomp ?? DEFAULT_LEAGUE).name} · ${p.lmode === 'cal' ? dayRange(w, addDays(w, 6)) : shortDay(p.day)}`; }
  return `Day · ${shortDay(p.day)}`;
}

export const pageTitle = (p: Page, model: Model) => `${pagePart(p, model)} — ${SITE_NAME}`;

/** One step of the bar's ‹ › in the current view. */
export function stepPage(p: Page, dir: 1 | -1, model: Model): Page {
  if (p.view === 'clubs' || p.view === 'notes' || p.view === 'ucl' || p.view === 'whatif' || p.view === 'table' || p.view === 'relegation' || p.view === 'cups' || p.view === 'trailing' || p.view === 'wc' || p.view === 'history' || p.view === 'player' || p.view === 'rounds') return p;
  // FK-129: a zoomed stretch moves a day (calendarkit's ← / →)
  if (zoomOf(p)) return { ...p, zoom: addDaysToSpan(p.zoom!, dir) };
  if (p.view === 'cal') return p.span === 'month' ? { ...p, month: addMonths(p.month, dir) } : { ...p, week: addDays(p.week, 7 * dir * p.span) };
  if (p.view === 'list') return { ...p, month: addMonths(p.month, dir), listFrom: addMonths(p.month, dir) };
  // FK-45: the League view steps a day (List) or a week (Calendar), "no games" days included; no season bounds (a cup's
  // season isn't the followed clubs')
  if (p.view === 'league') return { ...p, day: addDays(p.day, p.lmode === 'cal' ? 7 * dir : dir) };
  // FK-145: two weeks on screen, a week at a time
  if (p.view === 'grid') return { ...p, day: addDays(p.day, 7 * dir) };
  // FK-95: a competition's Slate jumps to the nearest day that competition has matches, never to an empty day
  if (p.view === 'slate' && p.scomp) { const d = stepDay(compMatchDays(model, p.scomp), p.day, dir); return d ? { ...p, day: d } : p; }
  // FK-97: "My Slate" jumps between the days with a picked match; the widget does that step (it holds the picks)
  if (p.view === 'slate' && p.smine) return p;
  // day, "All matches" and Spots: every day, "no matches" days included (never skipped), within the season
  const day = addDays(p.day, dir);
  // (only away from it: an address can open a day outside, which steps back towards the season)
  if (dir < 0 ? day < addDays(model.firstDay, -7) : day > addDays(model.lastDay, 7)) return p;
  return { ...p, day };
}

/** `day` moved by `n` calendar months, the day of the month kept (the 31st → the month's last day). */
export function shiftMonthDay(day: string, n: number): string {
  const m = addMonths(monthOf(day), n);
  const last = Number(addDays(`${addMonths(m, 1)}-01`, -1).slice(8, 10));
  return `${m}-${String(Math.min(Number(day.slice(8, 10)), last)).padStart(2, '0')}`;
}

/** The month a calendar view shows (a week view: its Monday's month). */
const shownMonth = (p: Page) => (p.view === 'cal' ? (p.span === 'month' ? p.month : monthOf(p.week)) : monthOf(p.day));

/**
 * FK-49: the side arrows beside a calendar (calendarkit's SideArrows): a month back or forward in every calendar view —
 * the Team Calendar (a month: the bar's ‹ › step; a week view: the same weekday a month away) and the League view's
 * Calendar. Undefined (the arrow disabled) once the shown month is the snapshot's first / last month.
 */
export function monthStep(p: Page, dir: 1 | -1, model: Model): Page | undefined {
  const m = shownMonth(p);
  if (dir < 0 ? m <= monthOf(model.firstDay) : m >= monthOf(model.lastDay)) return undefined;
  if (p.view === 'cal') {
    if (p.span === 'month') return { ...p, month: addMonths(p.month, dir) };
    const week = mondayOf(shiftMonthDay(p.week, dir));
    return { ...p, week, month: monthOf(week) };
  }
  if (p.view === 'league') return { ...p, day: shiftMonthDay(p.day, dir) };
  return undefined;
}

/** FK-64: a competition's history page, and the way back to its live page. */
export const historyPage = (p: Page, comp: string, season?: number, tie?: string): Page => ({ ...p, view: 'history', hcomp: comp, hseason: season, htie: tie });
export function liveCompPage(p: Page, comp: string): Page {
  if ((LEAGUE_SLUGS as string[]).includes(comp)) return { ...p, view: 'table', league: comp as LeagueSlug };
  return cupPage(p, comp);
}
/** A cup picked (the bar's picker, a cup page's title): the Champions League's page or the cup's. */
export const cupPage = (p: Page, cup: string): Page => (isLpComp(cup) ? { ...p, view: 'ucl', cup, ...(cup !== UCL_SLUG ? { uclTab: undefined } : {}) } : cup === WC_SLUG ? { ...p, view: 'wc', wcTeam: undefined, cup } : { ...p, view: 'cups', cup });
