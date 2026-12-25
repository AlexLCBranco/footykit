// FK-144: Leagues › a league › List: one round of the league, its games under their days, each on the Day List's own row
// (so everything that goes with a game there is here too), plus where it is when that is not the usual stadium. A game
// moved to another day stays in its round, under its real day, and says so. The round is picked in the header.

import { useMemo, useRef } from 'react';
import { approxRounds } from '../data/compLabel';
import { withLive } from '../data/live';
import { dayLabel, shortDay } from '../data/model';
import { roundDays, roundMatches, roundSpan, shownRound } from '../data/schedule';
import type { Match } from '../data/snapshot';
import { BigDayLabel } from './BigDay';
import { useFooty } from './ctx';
import { LIST_W, MatchRow } from './DayList';
import { useRoundColumn } from './roundColumn';

const span = (from: string, to: string) => (from === to ? shortDay(from) : `${shortDay(from)} – ${shortDay(to)}`);

function MovedNote({ m, own }: { m: Match; own: string }) {
  if (m.st === 'ppd') return <span className="fk-row-ground" data-testid="moved-game"><span className="fk-ground-chip fk-ground-moved">Postponed</span><span className="fk-muted">It was not played on this day. The new day is not known yet.</span></span>;
  return <span className="fk-row-ground" data-testid="moved-game"><span className="fk-ground-chip fk-ground-moved">Moved to another day</span><span className="fk-muted">The other games of this round: {own}</span></span>;
}

export default function LeagueRounds({ league, round, today }: { league: string; round?: number; today: string }) {
  const { model, live } = useFooty();
  const n = shownRound(model, league, round, today);
  const games = useMemo(() => roundMatches(model, league, n), [model, league, n]);
  const own = useMemo(() => roundSpan(games, model.dayOf), [games, model]);
  const days = useMemo(() => roundDays(games, model.dayOf), [games, model]);
  const ref = useRef<HTMLElement>(null);
  const col = useRoundColumn(ref, LIST_W, 0, games.map((m) => m.id).join());
  const name = model.comp(league).name;
  const about = approxRounds(model.snap, league);
  return (
    <section ref={ref} className="fk-daylist" style={col.style} {...col.attrs} data-testid="league-rounds" data-league={league} data-round={n} aria-label={`${name}, round ${n}`}>
      <header className="fk-day-head">
        <h2>{name} · {about && '~'}Round {n}</h2>
        {own && <span className="fk-muted" data-testid="round-span">{span(own.from, own.to)}</span>}
        <span className="fk-muted">{games.length} game{games.length === 1 ? '' : 's'}</span>
      </header>
      {about && <p className="fk-round-about fk-muted" data-testid="round-about">“~” means “about”. Nobody gives us the round numbers, so we work them out from the dates. A game that was moved can sit in the wrong round.</p>}
      {!games.length && <p className="fk-empty">No games yet.</p>}
      {days.map((d) => (
        <div key={d.day} className="fk-round-day" data-testid="round-day" data-day={d.day}>
          <h3 className="fk-round-dayhead">{dayLabel(d.day)}{d.day === today && <span className="fk-round-today"> · Today</span>}<BigDayLabel day={d.day} comp={league} className="fk-bigday-head" /></h3>
          <div className="fk-rows">
            {withLive(d.list, live).map((m) => <MatchRow key={m.id} m={m} day={d.day} ground flagFifa note={own && (own.moved.has(m.id) || m.st === 'ppd') ? <MovedNote m={m} own={span(own.from, own.to)} /> : undefined} />)}
          </div>
        </div>
      ))}
    </section>
  );
}
