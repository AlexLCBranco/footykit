// FK-84 (calendarkit's bigDay.tsx): a big day's small label (src/data/bigDays.ts) in the club Calendar and List, the
// League view and the day strip. Hover: every reason, one plain sentence each. Click: that day's Slate (`onBigDay`,
// pushed to history so back returns); with no handler (a host) it is plain text. Never in a copied image: the label is
// a way to another page, and a cell's image shouldn't change shape for it (`data-capture-exclude`).

import type { MouseEvent } from 'react';
import { bigDayOf } from '../data/bigDays';
import { teamEvents } from '../data/eventFor';
import { useFooty } from './ctx';

export const BIG_DAY_LINK_TIP = 'Click to open this day’s Slate (every game of the day as cards).';

/** `inButton`: the label sits inside a <button> (a day-strip day), where another button isn't allowed: a span link.
 * `team`: on a team's own Calendar or List, only the events about a competition it plays in (FK-126).
 * `comp`: on a competition's own page, its events show whatever the focus (FK-146); a team's page ignores the focus. */
export function BigDayLabel({ day, className = '', inButton = false, team, comp }: { day: string; className?: string; inButton?: boolean; team?: string; comp?: string }) {
  const { model, onBigDay, focus } = useFooty();
  const d = bigDayOf(model, day, team ? teamEvents(model, team) : undefined, focus, comp);
  if (!d) return null;
  const tip = onBigDay ? `${d.tip}\n${BIG_DAY_LINK_TIP}` : d.tip;
  const shared = { className: `fk-bigday${onBigDay ? ' fk-bigday-link' : ''}${className ? ` ${className}` : ''}`, title: tip, 'aria-label': tip.replace(/\n/g, ' '), 'data-testid': 'big-day', 'data-day': day, 'data-kind': d.days[0]!.kind, 'data-capture-exclude': 'true' };
  if (!onBigDay) return <span {...shared}>{d.label}</span>;
  const open = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); onBigDay(day); };
  return inButton
    ? <span {...shared} role="link" onClick={open}>{d.label}</span>
    : <button type="button" {...shared} onClick={open}>{d.label}</button>;
}
