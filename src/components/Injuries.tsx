// FK-162: who is injured: a small "3 out" chip per club on a Slate card with the list in its hover window, and the list on a
// club's Calendar and List. The time the news was checked is always beside it, so neither is ever in a picture (a
// picture's "3 hours ago" would stay for good). The app hands the chips to the card (ctx.injuryChips), so the Slate kit
// carries none of this.

import { useEffect, useState } from 'react';
import { nowMs } from '../clock';
import { agoText, chipText, clubInjuries, newsCounts, nextAgo, OLD_NEWS_MS, reasonText, returnText, type ClubInjuries, type InjuredPlayer } from '../data/injuries';
import { dateFormat, dayKey } from '../data/model';
import type { Match } from '../data/snapshot';
import { useFooty, type FootyCtx } from './ctx';
import { useHoverPopup } from './hoverPopup';
import './injuries.css';

/** Both clubs' chips on the card of `m`; none for a match too far away, started or played. */
export function InjuryChips({ m }: { m: Match }) {
  const { model, now } = useFooty();
  if (!newsCounts(m, now)) return null;
  const day = model.dayOf(m);
  return (
    <span className="fk-inj-chips" data-capture-exclude="true">
      {[m.h, m.a].map((id) => {
        const x = clubInjuries(model, id, day);
        const text = x && chipText(x);
        return text && (
          <span key={id} className={`fk-inj-chip${x.out.length ? '' : ' fk-inj-maybe'}`} data-injuries={`${id}|${m.id}`} data-team={id} data-testid="injury-chip" tabIndex={0}
            aria-label={`${model.team(id).name}: ${x.out.length} injured and out, ${x.maybe.length} may play`}>{model.team(id).abbr} {text}</span>
        );
      })}
    </span>
  );
}

/** "Checked 3 hours ago", kept true while the page stays open: one timer, for the hour the words change. */
function Checked({ x, timeZone }: { x: ClubInjuries; timeZone?: string }) {
  const [now, setNow] = useState(nowMs);
  useEffect(() => {
    const id = setTimeout(() => setNow(nowMs()), nextAgo(x.at, now) + 1000);
    return () => clearTimeout(id);
  }, [x.at, now]);
  const old = now - Date.parse(x.at) > OLD_NEWS_MS;
  return (
    <span className="fk-inj-checked" data-testid="injuries-checked">
      <span className={old ? 'fk-inj-old' : undefined} title={`Checked ${dateFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(Date.parse(x.at))}`}>Checked {agoText(x.at, now)}{old && ': this news is old'}.</span>
      {' '}From <a href={x.source.url} target="_blank" rel="noopener noreferrer">{x.source.name}</a>. Players who are banned are not in this list.
    </span>
  );
}

function Player({ p, today }: { p: InjuredPlayer; today: string }) {
  return <li data-testid="injured-player"><b>{p.n}</b>: {reasonText(p)}, {returnText(p, today)}</li>;
}

function Lists({ x, timeZone }: { x: ClubInjuries; timeZone?: string }) {
  const today = dayKey(nowMs(), timeZone);
  return (
    <>
      {([['Injured, can’t play', x.out, 'out'], ['Maybe', x.maybe, 'maybe']] as const).map(([head, list, id]) => list.length > 0 && (
        <div key={id} className="fk-inj-group" data-testid={`injuries-${id}`}>
          <span className={`fk-inj-head fk-inj-head-${id}`}>{head} ({list.length})</span>
          <ul>{list.map((p) => <Player key={p.n} p={p} today={today} />)}</ul>
        </div>
      ))}
      {!x.out.length && !x.maybe.length && <span>No injured players.</span>}
      <Checked x={x} timeZone={timeZone} />
    </>
  );
}

/** The list on a club's own page; nothing for a club no source covers. */
export function ClubInjuryList({ team }: { team: string }) {
  const { model, timeZone } = useFooty();
  const x = clubInjuries(model, team);
  return x ? <section className="fk-inj-club" aria-label="Injured players" data-testid="club-injuries" data-capture-exclude="true"><Lists x={x} timeZone={timeZone} /></section> : null;
}

/** The page's one window of a chip: spread `handlers` on the wrapper, render `node` inside it. */
export function useInjuryPopup({ model, timeZone }: Pick<FootyCtx, 'model' | 'timeZone'>) {
  return useHoverPopup('data-injuries', (value) => {
    const [team, id] = value.split('|') as [string, string];
    const m = model.snap.matches.find((g) => g.id === id);
    const x = m && clubInjuries(model, team, model.dayOf(m));
    return x ? <><strong>{model.team(team).name}</strong><Lists x={x} timeZone={timeZone} /></> : null;
  }, { className: 'fk-inj-pop', label: 'Injured players', testId: 'injuries-popup', delay: 80 });
}
