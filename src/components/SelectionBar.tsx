// The marquee selection's visible parts: the selected matches' highlight (one generated rule per selection, so a
// change re-renders nothing else), and the floating bar ("3 matches selected · Copy · Zoom on these days · ×"). The copy
// shows only the selected matches, without the gaps of the ones left out (isolate()).

import { CopyButton } from './Copy';
import { useFooty } from './ctx';
import { ActionLine } from './ShareMenu';
import { copyText } from './share';
import { useSelection, useSelectionDays, type SelectionStore } from './selection';
import { spanLength, spanOf, ZOOM_MAX_DAYS, type ZoomSpan } from '../data/zoom';

const cssId = (id: string) => id.replace(/[^\w-]/g, '');

export function SelectionStyle({ store }: { store: SelectionStore }) {
  const ids = useSelection(store);
  if (!ids.size) return null;
  const sel = [...ids].map((id) => `.fk-capture [data-game-id="${cssId(id)}"]`).join(',');
  return <style>{`${sel}{outline:2px solid var(--fk-link);outline-offset:-1px;background-color:rgb(124 184 255 / 0.1)}`}</style>;
}

/**
 * `zoom` (FK-129, a club's Calendar or List): "Zoom on these days" once the box touched two or more days (day cells,
 * rest rows, or the days of the selected matches): the stretch from the first to the last, rest days included; greyed
 * past ZOOM_MAX_DAYS. `dayOf`: a selected match's day.
 */
export function SelectionBar({ store, target, zoom, dayOf }: { store: SelectionStore; target: () => HTMLElement | null; zoom?: (span: ZoomSpan) => void; dayOf?: (id: string) => string | undefined }) {
  const ids = useSelection(store);
  const touched = useSelectionDays(store);
  const { share } = useFooty();
  const span = zoom ? spanOf([...touched, ...[...ids].flatMap((id) => dayOf?.(id) ?? [])]) : undefined;
  const n = ids.size;
  if (!n && !span) return null;
  const len = span ? spanLength(span) : 0;
  const tooLong = len > ZOOM_MAX_DAYS;
  return (
    <div className="fk-selbar" role="toolbar" aria-label="Selected matches" data-testid="selection-bar" data-capture-exclude="true" data-no-marquee="true">
      <span className="fk-selbar-count" data-testid="selection-count">{n ? `${n} match${n === 1 ? '' : 'es'} selected` : `${len} days`}</span>
      {n > 0 && <CopyButton target={target} only={ids} label={`Copy the ${n} selected match${n === 1 ? '' : 'es'} as an image`} />}
      {n > 0 && share && <span className="fk-selbar-link"><ActionLine role="button" text="Copy link" testId="selection-link" title="A link that opens this page with these matches outlined" run={() => copyText(share.page([...ids]))} /></span>}
      {span && zoom && (
        <button type="button" className="fk-btn fk-selbar-zoom" data-testid="zoom-days" data-days={len} disabled={tooLong}
          title={tooLong ? `You can zoom on ${ZOOM_MAX_DAYS} days at most. These are ${len} days, from the first to the last one you touched.` : `Show these ${len} days as big boxes, one box per day`}
          onClick={() => { store.clear(); zoom(span); }}>
          {tooLong ? `${ZOOM_MAX_DAYS} days at most` : 'Zoom on these days'}
        </button>
      )}
      <button type="button" className="fk-icon-btn" aria-label="Clear the selection" title="Clear the selection (or click anywhere, or press Esc)" onClick={() => store.clear()}>×</button>
    </div>
  );
}
