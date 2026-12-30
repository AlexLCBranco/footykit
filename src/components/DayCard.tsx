// FK-157 (calendarkit CK-184): the card in the free place of the Slate's last row: the day in a few plain lines (how many
// matches, the first and last kick-off, which leagues and cups, old rivals, clubs without a rest). It takes every free
// place of the row, never makes the row taller, and is never in a picture.

import { useMemo, type ReactNode } from 'react';
import { hasCompPage } from '../data/compPage';
import { dayFacts } from '../data/dayCard';
import { kickoffTime } from '../data/model';
import type { Match } from '../data/snapshot';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';

/** More clubs without a rest than this: the card says how many, and its hover names them (a midweek day can have thirty). */
const NAMED = 6;

const Line = ({ id, label, tip, children }: { id: string; label: string; tip?: string; children: ReactNode }) => (
  <div className="fk-day-card-line" data-testid={`day-card-${id}`}>
    <span className="fk-day-card-label" title={tip}>{label}</span>
    <span className="fk-day-card-items">{children}</span>
  </div>
);

export function DayCard({ list, day, span, comp }: { /** the matches on show, whatever mark filter is on */ list: readonly Match[]; day: string; /** the free places it fills */ span: number; /** one competition's Slate: its name says it already */ comp?: string }) {
  const { model, timeZone, onCompPage } = useFooty();
  const f = useMemo(() => dayFacts(model, list), [model, list]);
  return (
    <section className="fk-day-card" data-testid="day-card" aria-label="This day" data-capture-exclude="true" style={{ gridColumn: `span ${span}` }}>
      <div className="fk-day-card-rail">
        <b>This day</b>
        <span data-testid="day-card-matches">{f.matches} match{f.matches === 1 ? '' : 'es'}</span>
      </div>
      <div className="fk-day-card-lines">
        {f.first && <Line id="times" label="Kick-offs">{f.first === f.last ? <span>{kickoffTime(f.first, timeZone)}</span> : <><span>first {kickoffTime(f.first, timeZone)}</span><span>last {kickoffTime(f.last!, timeZone)}</span></>}</Line>}
        {!comp && (
          <Line id="comps" label="Leagues, cups">
            {f.comps.map((c) => {
              const text = <>{model.comp(c.comp).name} <b>{c.n}</b></>;
              return onCompPage && hasCompPage(c.comp)
                ? <button key={c.comp} type="button" className="fk-day-card-comp" data-rc-comp={c.comp} title={`Open the ${model.comp(c.comp).name} page`} onClick={() => onCompPage(c.comp)}>{text}</button>
                : <span key={c.comp}>{text}</span>;
            })}
          </Line>
        )}
        {f.derbies.length > 0 && <Line id="derbies" label="Old rivals">{f.derbies.map((m) => <span key={m.id}>{model.team(m.h).short} × {model.team(m.a).short}</span>)}</Line>}
        {f.busy.length > 0 && (
          <Line id="busy" label="No rest" tip="Clubs with a match every midweek and every weekend, 3 or more in a row. The number says how many.">
            {f.busy.length > NAMED ? (
              <span title={f.busy.map((t) => `${model.team(t.team).name}: ${t.n} in a row`).join('\n')}><b>{f.busy.length}</b> clubs (point here to see them)</span>
            ) : [...new Set(f.busy.map((t) => t.n))].map((n) => (
              <span key={n} className="fk-day-card-group" title={`A match in ${n} midweeks and weekends in a row`}>
                {n} in a row: {f.busy.filter((t) => t.n === n).map((t) => <TeamLink key={t.team} id={t.team} day={day} label="short" logo="none" />)}
              </span>
            ))}
          </Line>
        )}
      </div>
    </section>
  );
}
