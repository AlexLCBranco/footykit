// The date picker strip above the day list: two weeks of days around the one shown, each with its match count, plus a
// native date input for a jump. Every day is clickable, the ones without matches too.

import { addDays, mondayOf, shortDay, weekdayShort } from '../data/model';
import { fifaWindowOn } from '../data/windows';
import { BigDayLabel } from './BigDay';
import { useFooty } from './ctx';
import { inFocus, moreText } from '../data/focus';

export function DayStrip({ day, today, onDay }: { day: string; today: string; onDay: (d: string) => void }) {
  const { model, focus } = useFooty();
  const start = addDays(mondayOf(day), -7);
  const days = Array.from({ length: 21 }, (_, i) => addDays(start, i));
  return (
    <nav className="fk-strip" data-testid="day-strip" aria-label="Pick a day" data-capture-exclude="true">
      {days.map((d) => {
        const every = model.byDay.get(d) ?? [];
        // FK-146: the count is the focus's; the hover says how many more the other side has
        const n = focus ? every.filter((m) => inFocus(m.c, focus)).length : every.length;
        const more = focus && every.length > n ? ` (${moreText(every.length - n, focus)})` : '';
        const fifa = fifaWindowOn(d);
        return (
          <button key={d} type="button" className={`fk-strip-day${d === day ? ' fk-on' : ''}${d === today ? ' fk-today' : ''}${n ? '' : ' fk-strip-none'}${fifa ? ' fk-strip-fifa' : ''}`} onClick={() => onDay(d)} title={`${shortDay(d)}: ${n || 'no'} match${n === 1 ? '' : 'es'}${more}${fifa ? ` · ${fifa.label}` : ''}`}>
            <span className="fk-strip-wd">{weekdayShort(d)}</span>
            <span className="fk-strip-d">{Number(d.slice(8, 10))}</span>
            <span className="fk-strip-n">{n || '–'}</span>
            <BigDayLabel day={d} className="fk-bigday-strip" inButton />
          </button>
        );
      })}
    </nav>
  );
}
