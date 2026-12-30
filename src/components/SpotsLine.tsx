// FK-161 (calendarkit CK-140): the day's spots as one line over the Slate's cards: how many clubs are on their 2nd match
// of the week, rested, with a cup match next, on a long trip. A click opens the Spots page on those clubs. A count of 0
// is left out; a day with none has no line.

import { useMemo } from 'react';
import type { Focus } from '../data/focus';
import type { Model } from '../data/model';
import { SPOT_FLAGS, SPOT_LABEL, SPOT_RULE, spotCounts, spotMatches, spotRows, type SpotFlag } from '../data/spots';
import './spots.css';

export function SpotsLine({ model, day, focus, onSpot }: { model: Model; day: string; focus?: Focus; onSpot: (f: SpotFlag) => void }) {
  const counts = useMemo(() => spotCounts(spotRows(model, spotMatches(model, day, focus))), [model, day, focus]);
  const some = SPOT_FLAGS.filter((f) => counts[f] > 0);
  if (!some.length) return null;
  return (
    <div className="fk-spots-line" role="group" aria-label="Spots: who is rested and who plays twice this week" data-testid="spots-line" data-capture-exclude="true">
      <span className="fk-slate-tools-label" title="How rested the clubs of this day are">Spots</span>
      {some.map((f) => (
        <button key={f} type="button" className={`fk-spot-go fk-spot-${f}`} data-testid={`spots-line-${f}`} data-count={counts[f]} title={`${SPOT_RULE[f].join('\n')}\nClick to see which clubs.`} onClick={() => onSpot(f)}>
          <b>{counts[f]}</b> {SPOT_LABEL[f]}
        </button>
      ))}
    </div>
  );
}
