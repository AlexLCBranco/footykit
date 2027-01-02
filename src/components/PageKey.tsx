// FK-154 (calendarkit CK-132): the header's "Key": what the marks and chips of the page that is open mean, each drawn like the
// mark itself, one idea a line. A page with nothing to explain has no Key button.

import { type CSSProperties, type ReactNode } from 'react';
import { compColorKey } from '../data/compColors';
import { HaMark } from './HaMark';
import { HeadPop } from './HeadPop';
import type { Page } from './page';
import { Eyes } from '../slate/MarksSpot';

export type KeyPart = 'results' | 'cards' | 'rows' | 'cell' | 'star' | 'neutral' | 'series' | 'fifa' | 'odds' | 'injuries' | 'comps' | 'calendar' | 'bands' | 'squares' | 'moves' | 'grid' | 'legs' | 'sure' | 'settle' | 'tags' | 'eyes' | 'note';

const ROWS: KeyPart[] = ['results', 'rows', 'neutral', 'series', 'fifa', 'settle', 'tags', 'note'];
/** The parts of page `p`'s key, in order; none: no Key button. */
export function keyOf(p: Page): KeyPart[] {
  switch (p.view) {
    case 'slate': return ['cards', 'comps', 'star', 'neutral', 'series', 'odds', 'injuries', 'sure', 'settle', 'tags', 'eyes', 'note'];
    case 'spots': return ['neutral', 'series', 'fifa', 'note'];
    case 'day': case 'rounds': return ROWS;
    case 'league': return p.lmode === 'cal' ? ['rows', 'squares', 'sure', 'note'] : [...ROWS, 'squares', 'sure'];
    case 'cal': return ['cell', 'results', 'calendar', 'neutral', 'series', 'tags', 'note'];
    case 'list': return ['results', 'rows', 'bands', 'neutral', 'series', 'fifa', 'tags', 'note'];
    case 'grid': return ['grid', 'note'];
    case 'table': return ['squares', 'moves', 'sure', 'note'];
    case 'relegation': case 'ucl': return ['squares', 'note'];
    case 'cups': return p.cupSim ? [] : ['legs', 'note'];
    default: return [];
  }
}

const Sq = ({ r }: { r: 'W' | 'D' | 'L' }) => <span className={`fk-form-sq fk-form-${r}`} />;
const Ha = ({ home }: { home: boolean }) => <span className="fk-grid-game fk-grid-sample"><HaMark home={home} /></span>;
type Row = [mark: ReactNode, text: ReactNode];

const AROUND: Row = [<span className="fk-around-dots"><i /><i /><i /></span>, 'the three dots after a club’s name: point at them to see its matches before and after this one'];

const PARTS: Record<KeyPart, () => { head?: string; rows: Row[]; testId?: string }> = {
  results: () => ({ head: 'Results', rows: [[<><Sq r="W" /> <Sq r="D" /> <Sq r="L" /></>, 'won, drew, lost: the team’s last 5 matches, in every competition. The newest is at the right.']] }),
  cards: () => ({ head: 'Cards', rows: [['1st line', 'the team that plays at home'], ['2nd line', 'the team that plays away'], AROUND, [<><Ha home /> <Ha home={false} /></>, 'in a small square: that match was at home, or away'], ['No rest', 'on the “This day” card: clubs that play every midweek and every weekend, 3 or more in a row']] }),
  rows: () => ({ head: 'Matches', rows: [['A × B', 'A plays at home, B plays away'], AROUND] }),
  cell: () => ({ head: 'Matches', rows: [['vs', 'the club plays at home'], ['@', 'the club plays away'], AROUND] }),
  star: () => ({ rows: [['☆', 'click it to put the match on My Slate'], ['★', 'the match is on My Slate']] }),
  neutral: () => ({ rows: [[<span className="fk-neutral-tag">N</span>, 'the stadium is nobody’s home']] }),
  series: () => ({ rows: [[<span className="fk-chip">2/3</span>, 'these two teams play 3 times this season, and this is the 2nd. Point at it to see all 3.']] }),
  fifa: () => ({ rows: [[<span className="fk-chip fk-fifa-chip">FIFA</span>, 'days when players leave their clubs to play for their countries']] }),
  odds: () => ({ rows: [[<b>1.85</b>, 'the odds: if you bet 1 and this team wins, you get 1.85 back (from DraftKings)']] }),
  injuries: () => ({ rows: [[<span className="fk-inj-chip">ARS 3 out</span>, '3 of the club’s players are injured and can’t play. Point at it to see who. Only for matches in the next 7 days, and only for Premier League clubs: no free news was found for the others.'], [<span className="fk-inj-chip fk-inj-maybe">ARS 2 maybe</span>, 'nobody is out for sure, but 2 players may miss the match']] }),
  comps: () => ({ head: 'Small squares: last and next matches', testId: 'comp-colors-key', rows: [
    [<><Sq r="W" /> <Sq r="D" /> <Sq r="L" /></>, 'won, drew, lost'],
    ['Frame', <>the colour of a square’s frame is its competition: <span className="fk-key-comp"><span className="fk-key-sq fk-fg-league" /> any league</span>{compColorKey().map((c) => <span key={c.slug} className="fk-key-comp" data-comp={c.slug}><span className="fk-key-sq fk-fg-cup" style={{ '--fk-cup': c.color } as CSSProperties} /> {c.name}</span>)}</>],
  ] }),
  calendar: () => ({ head: 'Days', testId: 'calendar-key', rows: [
    [<span className="fk-key fk-key-free" />, 'free window: no match in that midweek (Tuesday to Thursday) or weekend (Friday to Monday)'],
    [<span className="fk-key fk-key-fifa">FIFA</span>, 'days when players leave their clubs to play for their countries'],
    [<span className="fk-run-label" data-run="road">Road trip · 2/4</span>, 'the 2nd of 4 away matches in a row'],
    [<span className="fk-run-label" data-run="home">Homestand · 1/3</span>, 'the 1st of 3 home matches in a row'],
  ] }),
  bands: () => ({ head: 'Days', rows: [
    [<span className="fk-key fk-key-band fk-band-mid" />, 'midweek: Tuesday to Thursday'],
    [<span className="fk-key fk-key-band fk-band-wkd" />, 'weekend: Friday to Monday'],
    [<span className="fk-key fk-key-free" />, 'free window: no match in that midweek or weekend'],
  ] }),
  squares: () => ({ head: 'Match squares', rows: [
    [<><Sq r="W" /> <Sq r="D" /> <Sq r="L" /></>, 'won, drew, lost'],
    ['Outline only', 'a match still to come, with its day'],
    [<><Ha home /> <Ha home={false} /></>, 'at home, away'],
  ] }),
  moves: () => ({ rows: [['▲ ▼', 'places the team went up or down since the round before'], ['BRE 7th', 'the other team, and its place in this table']] }),
  grid: () => ({ head: 'Grid', rows: [
    [<><Ha home /> <Ha home={false} /></>, 'at home, away'],
    [<><span className="fk-grid-game fk-grid-sample fk-grid-W">W</span> <span className="fk-grid-game fk-grid-sample fk-grid-D">D</span> <span className="fk-grid-game fk-grid-sample fk-grid-L">L</span></>, 'won, drew, lost: the goals of the club at the left come first'],
    ['Colour', 'a frame in colour is a cup match. The names are over the grid.'],
    [<><span className="fk-grid-swatch fk-grid-wkd" /> <span className="fk-grid-swatch fk-grid-mid" /></>, 'weekend (Friday to Monday), midweek (Tuesday to Thursday)'],
    ['Empty', 'no match that day'],
    ['Drag', 'pull the days to the left or right to see later or earlier ones'],
    ['Matches', 'click this word to put the clubs with the most matches first'],
  ] }),
  legs: () => ({ head: 'Cup matches', rows: [['agg 3-2', 'two matches added together: 3 goals to 2'], ['pens 4-3', 'nobody was ahead, so they took penalty kicks: 4 to 3']] }),
  sure: () => ({ head: 'Sure already', testId: 'stakes-key', rows: [
    [<><span className="fk-stake fk-stake-good">Champs</span> <span className="fk-stake fk-stake-good">Top 4</span> <span className="fk-stake fk-stake-good">Safe</span></>, 'good news that can’t change any more'],
    [<><span className="fk-stake fk-stake-bad">Down</span> <span className="fk-stake fk-stake-bad">No 4</span></>, 'the team goes down, or can’t reach the top 4 any more'],
  ] }),
  settle: () => ({ rows: [[<span className="fk-chip fk-settle">⚑ Title</span>, 'this match can decide something. Point at it to see what.']] }),
  eyes: () => ({ rows: [[<Eyes />, 'click the eyes on a card to mark the match: you will watch it, you watched it, stay away from it, or it is your one bet']] }),
  note: () => ({ rows: [[<span className="fk-note-mark fk-note-sample">N</span>, 'you wrote a note on this match. Point at it to read it, click it to change it.']] }),
  tags: () => ({ head: 'Tags beside a team (point at them for more)', rows: [
    [<span className="fk-tag fk-tag-cup">◂UCL</span>, 'what it played in the midweek or weekend before'],
    [<span className="fk-tag fk-tag-free">free▸</span>, 'no match in the midweek or weekend after'],
    [<span className="fk-tag fk-tag-streak">5th</span>, 'the 5th midweek or weekend in a row with a match'],
    [<span className="fk-tag fk-tag-rest">REST</span>, 'it rested the time before, and the other team played'],
    [<span className="fk-tag fk-tag-alive">3C</span>, 'it can still win 3 competitions'],
    [<span className="fk-tag fk-tag-z4">Z4R</span>, 'it is in danger of going down'],
    [<span className="fk-chip fk-derby">DERBY</span>, 'the two teams are old rivals'],
  ] }),
};

export function KeyButton({ page }: { page: Page }) {
  const parts = keyOf(page);
  // no key: its place in the header stays empty, so the sections never move sideways between pages
  if (!parts.length) return <span className="fk-btn fk-head-word fk-key-none" aria-hidden="true"><svg viewBox="0 0 16 16" width="15" height="15" /><span className="fk-head-text">Key</span></span>;
  return (
    <HeadPop word="Key" title="What the marks on this page mean" testId="key-button" icon={<path fill="currentColor" d="M1.5 2h3v3h-3zM1.5 6.5h3v3h-3zM1.5 11h3v3h-3zM6.5 2.8h8v1.4h-8zM6.5 7.3h8v1.4h-8zM6.5 11.8h8v1.4h-8z" />}>
      {parts.map((k) => {
        const { head, rows, testId } = PARTS[k]();
        return (
          <div key={k} className="fk-key-part" data-testid={testId} data-part={k}>
            {head && <span className="fk-pop-head">{head}</span>}
            <dl className="fk-key-rows">{rows.map(([mark, text], i) => <div key={i} className="fk-key-row"><dt>{mark}</dt><dd>{text}</dd></div>)}</dl>
          </div>
        );
      })}
    </HeadPop>
  );
}
