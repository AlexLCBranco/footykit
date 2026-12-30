// A page's own controls (FK-65, NAV_PATTERN.md §2): the club or competition box where one is picked here, How as a small
// switch, then the dates, span and checkboxes. FK-106: the competition itself is picked on the header's second row (its
// parts), so the leagues and cups have no box here. FK-75: where they fit (`controlsInHeader`) they are drawn at the right
// of that row, on one line and without labels; on a narrower window they are rows under the header.

import type { ReactNode } from 'react';
import { addDays, dayLabel, mondayOf, monthLabel, shortDay } from '../data/model';
import { DEFAULT_TRAILING } from '../data/trailing';
import { ClubPicker } from './ClubPicker';
import { CompPicker } from './CompPicker';
import { EditionPicker } from './EditionPicker';
import { useFooty } from './ctx';
import {
  CLUB_HOWS, SCHEDULE_HOWS, scheduleHowOf, schedulePage, cupHowOf, cupHowPage, cupHows, cupOf, LEAGUE_HOWS, leagueHowOf, leagueOf, leaguePage, sectionOf, toolCompOptions,
  wcEditionPage, wcYearOf, whereOf,
} from './nav';
import { GRID_DAYS, isLeague, vsOf, WC_SLUG, WC_YEARS, zoomOf, type LeagueMode, type Page, type Span } from './page';
import { zoomRange } from '../data/zoom';
import { approxRounds, leagueDays } from '../data/compLabel';
import { openRound, shownRound } from '../data/schedule';

/** A segmented switch (How, and the smaller switches beside it). */
export function Switch<T extends string | number>({ value, options, onChange, label, testId }: { value: T; options: [T, string, string?][]; onChange: (v: T) => void; label: string; testId?: string }) {
  return (
    <div className="fk-tabs" role="tablist" aria-label={label} data-testid={testId}>
      {options.map(([v, text, tip]) => (
        <button key={String(v)} type="button" role="tab" aria-selected={value === v} className={`fk-tab${value === v ? ' fk-tab-on' : ''}`} data-text={text} title={tip} data-value={v} onClick={() => value !== v && onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="fk-prow"><span className="fk-prow-label">{label}</span>{children}</div>
);

/** `stepTo`: the page one step back / forward; the same page = nowhere to go, and that arrow is off. */
/** The Grid's two weeks (FK-160): "Nov 21 – Dec 4"; the year only when they go into another one: "Dec 28 – Jan 10, 2027". */
export function gridRange(from: string): string {
  const to = addDays(from, GRID_DAYS - 1);
  return `${shortDay(from)} – ${shortDay(to)}${from.slice(0, 4) === to.slice(0, 4) ? '' : `, ${to.slice(0, 4)}`}`;
}

/** ‹ date › · date box · Today. FK-111: on a page with a day (a Slate, Today) it is not in the menu: Footy puts it at the
 * left of the row under the menu, where the eye is when the day changes. */
export function DateBlock({ page, today, onPage, stepTo }: { page: Page; today: string; onPage: (p: Page) => void; stepTo: (dir: 1 | -1) => Page }) {
  const prev = stepTo(-1), next = stepTo(1);
  // FK-95: a Slate that shows only some matches (one competition's) steps to the nearest day that has one
  const jumps = page.view === 'slate' && (!!page.scomp || !!page.smine);
  const what = page.view === 'slate' && !page.scomp && page.smine ? 'a picked match' : 'matches';
  const leagueWeek = page.view === 'league' && page.lmode === 'cal' ? mondayOf(page.day) : undefined;
  const zoom = zoomOf(page);
  const dateText = zoom ? zoomRange(zoom) : page.view === 'grid' ? gridRange(page.day) : leagueWeek ? `${shortDay(leagueWeek)} – ${shortDay(addDays(leagueWeek, 6))}` : page.view === 'cal'
    ? page.span === 'month' ? monthLabel(page.month) : `${shortDay(page.week)} – ${shortDay(addDays(page.week, 7 * page.span - 1))}`
    : page.view === 'list' ? monthLabel(page.month) : dayLabel(page.day);
  const isToday = zoom ? today >= zoom.from && today <= zoom.to : leagueWeek ? today >= leagueWeek && today <= addDays(leagueWeek, 6) : page.view === 'cal' ? (page.span === 'month' ? page.month === today.slice(0, 7) : today >= page.week && today <= addDays(page.week, 7 * page.span - 1)) : page.view === 'list' ? page.month === today.slice(0, 7) : page.day === today;
  const goToday = () => onPage({ ...page, day: today, week: mondayOf(today), month: today.slice(0, 7), listFrom: today.slice(0, 7), zoom: undefined });
  return (
    <span className="fk-date-block">
      <button type="button" className="fk-step" aria-label="Previous" disabled={prev === page} title={prev === page ? (jumps ? `No earlier day with ${what}` : 'Nothing earlier') : jumps ? `The day before with ${what}: ${dayLabel(prev.day)}` : 'Previous'} onClick={() => onPage(prev)}>‹</button>
      <span className={`fk-date-text${page.view === 'grid' ? ' fk-date-grid' : ''}`} data-testid="date-text">{dateText}</span>
      <button type="button" className="fk-step" aria-label="Next" disabled={next === page} title={next === page ? (jumps ? `No later day with ${what}` : 'Nothing later') : jumps ? `The next day with ${what}: ${dayLabel(next.day)}` : 'Next'} onClick={() => onPage(next)}>›</button>
      {/* calendarkit's date block order: ‹ date › · date picker · Today (PeriodNav.tsx) */}
      {(page.view === 'day' || page.view === 'slate' || page.view === 'spots' || page.view === 'league' || page.view === 'grid') && (
        <input type="date" className="fk-date-input" value={page.day} aria-label="Pick a date" title="Pick a date" onChange={(e) => e.target.value && onPage({ ...page, day: e.target.value })} />
      )}
      <button type="button" className="fk-btn fk-today" disabled={isToday} onClick={goToday} data-testid="today" title={isToday ? 'Showing today' : 'Back to today'}>Today</button>
    </span>
  );
}

/** FK-144: the round of a league's List: ◀ Round 17 ▶ (a click on it lists every round) and "Now". */
function RoundBlock({ page, today, onPage }: { page: Page; today: string; onPage: (p: Page) => void }) {
  const { model } = useFooty();
  const l = leagueOf(page);
  const total = leagueDays(model.snap, l).rounds.length;
  if (!total) return null;
  const n = shownRound(model, l, page.round, today), open = openRound(model, l, today);
  const about = approxRounds(model.snap, l) ? '~' : '';
  return (
    <>
      <EditionPicker noun="round" testId="what-round" inOrder value={n} editions={Array.from({ length: total }, (_, i) => ({ value: i + 1, label: `${about}Round ${i + 1}` }))} onChange={(r) => onPage({ ...page, round: r })} />
      <button type="button" className="fk-btn fk-today" disabled={n === open} onClick={() => onPage({ ...page, round: undefined })} data-testid="round-now" title={n === open ? 'Showing the round being played, or the next one' : 'Back to the round being played, or the next one'}>Now</button>
    </>
  );
}

export function PageRows({ page, today, onPage, stepTo, extra, rules, inHeader = false }: { page: Page; /** FK-128: the Rules button (a page about one competition) */ rules?: { on: boolean; toggle: () => void }; today: string; onPage: (p: Page) => void; /** the page one step back / forward (the same page when there is none) */ stepTo: (dir: 1 | -1) => Page; /** the page's own checkboxes */ extra?: ReactNode; /** drawn inside the header's tabs row (FK-75) */ inHeader?: boolean }) {
  const { model } = useFooty();
  const where = whereOf(page), section = sectionOf(page);
  let what: ReactNode = null, what2: ReactNode = null, how: ReactNode = null, more: ReactNode = null;

  if (section === 'slate') {
    // FK-106: a league's or a cup's Slate keeps its other ways of looking one click away (its table, history…)
    const c = page.scomp;
    if (c && isLeague(c)) how = <Switch label="How" testId="how" value={'slate' as const} options={LEAGUE_HOWS} onChange={(x) => onPage(leaguePage(page, c, x, today))} />;
    else if (c) how = <Switch label="How" testId="how" value={'slate' as const} options={cupHows(c)} onChange={(x) => onPage(cupHowPage(page, c, x, today))} />;
  } else if (section === 'leagues') {
    const l = leagueOf(page);
    how = <Switch label="How" testId="how" value={scheduleHowOf(page)} options={SCHEDULE_HOWS} onChange={(x) => onPage(schedulePage(page, l, x, today))} />;
    if (page.view === 'rounds') more = <RoundBlock page={page} today={today} onPage={onPage} />;
    if (page.view === 'grid') more = <DateBlock page={page} today={today} onPage={onPage} stepTo={stepTo} />;
  } else if (where === 'today') {
    // FK-111: Today's day picker is at the left of the day strip (Footy), nothing else here
  } else if (where === 'clubs') {
    // the club box picks a club; the open one is lit on the parts row, its × goes back to every club (FK-106)
    const team = page.view === 'cal' || page.view === 'list' ? page.team : undefined;
    what = <ClubPicker team={team} onPick={(id) => onPage(id ? { ...page, view: page.view === 'list' ? 'list' : 'cal', team: id, zoom: undefined, vs: undefined, vsMatch: undefined } : { ...page, view: 'clubs', team: undefined })} />;
    if (team) {
      how = <Switch label="How" testId="team-views" value={page.view as 'cal' | 'list'} options={CLUB_HOWS} onChange={(v) => onPage({ ...page, view: v, zoom: undefined })} />;
      more = (
        <>
          {page.view === 'cal' && !vsOf(page) && <Switch<Span> label="Span" testId="span" value={page.span} options={[[1, '1 week'], [2, '2 weeks'], ['month', 'Month']]} onChange={(s) => onPage({ ...page, zoom: undefined, span: s, week: page.span === 'month' && s !== 'month' ? mondayOf(today.slice(0, 7) === page.month ? today : `${page.month}-01`) : page.week, month: s === 'month' && page.span !== 'month' ? addDays(page.week, 3).slice(0, 7) : page.month })} />}
          <DateBlock page={page} today={today} onPage={onPage} stepTo={stepTo} />
        </>
      );
    }
  } else if (where === 'leagues') {
    const l = leagueOf(page), h = leagueHowOf(page);
    how = <Switch label="How" testId="how" value={h} options={LEAGUE_HOWS} onChange={(x) => onPage(leaguePage(page, l, x, today))} />;
  } else if (where === 'cups') {
    const c = cupOf(page), h = cupHowOf(page);
    if (c === WC_SLUG) what2 = <EditionPicker noun="World Cup" testId="what-edition" value={wcYearOf(page)} editions={WC_EDITIONS} onChange={(y) => onPage(wcEditionPage(page, y))} />; // FK-74: a dropdown, not a strip of 23 chips
    how = <Switch label="How" testId="how" value={h} options={cupHows(c)} onChange={(x) => onPage(cupHowPage(page, c, x, today))} />;
  } else if (page.view === 'trailing') {
    // the tool itself is the lit part on the parts row; its competition box here
    what = <CompPicker noun="competition" testId="what-comp" value={page.comp ?? DEFAULT_TRAILING} options={toolCompOptions(model)} onPick={(x) => onPage({ ...page, comp: x })} />;
  }
  if (page.view === 'league') {
    more = (
      <>
        <Switch<LeagueMode> label="League mode" testId="league-modes" value={page.lmode ?? 'list'} options={[['list', 'Day', 'One day'], ['cal', 'Week', 'A week of days']]} onChange={(m) => onPage({ ...page, lmode: m === 'list' ? undefined : m })} />
        <DateBlock page={page} today={today} onPage={onPage} stepTo={stepTo} />
      </>
    );
  }
  // FK-128: the Rules button, last in the row: the box opens at the window's right, the page doesn't move
  const rulesBtn = rules && (
    <button type="button" className={`fk-btn fk-rules-btn${rules.on ? ' fk-btn-on' : ''}`} aria-pressed={rules.on} onClick={rules.toggle} data-testid="rules-btn"
      title={rules.on ? 'Hide the rules' : 'How this competition works: the rules, in short sentences'}>Rules</button>
  );
  // the World Cup's year box sits between the competition box and the views
  if (inHeader) return <div className="fk-head-controls" data-testid="page-rows">{what}{what2}{how}{more}{extra}{rulesBtn}</div>;
  // a window too narrow for the tabs row: the same controls in rows under the header
  return (
    <div className="fk-prows" data-testid="page-rows" data-capture-exclude="true">
      <div className="fk-prows-line">
        {what && <Row label="What">{what}</Row>}
        {what2 && <Row label="Edition">{what2}</Row>}
        {how && <Row label="How">{how}</Row>}
        {more}
        {extra}
        {rulesBtn}
      </div>
    </div>
  );
}

const WC_EDITIONS = WC_YEARS.map((y) => ({ value: y, label: String(y) }));
