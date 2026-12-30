// The thin line at the bottom of every page (FK-154, calendarkit CK-132): the time zone of every time shown and when the data
// was updated at its left (orange once the data is old), the site's version at its right. Part of the app shell, so it is in
// no picture. It sits in the page's own bottom padding.

import { SiteVersion } from './SiteVersion';
import { BUILD_INFO } from './build-info';
import { dateFormat } from './data/model';

/** The data is read again every 3 hours; older than this, a run was missed (scripts/check-live.ts uses the same limit). */
export const OLD_DATA_MS = 7 * 3_600_000;

export function SiteFooter({ generatedAt, now, timeZone }: { generatedAt?: string; now?: number; timeZone?: string }) {
  const zone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const t = generatedAt ? Date.parse(generatedAt) : NaN;
  const old = now !== undefined && now - t > OLD_DATA_MS;
  return (
    <footer className="app-footer" data-testid="site-footer" data-capture-exclude="true">
      {!Number.isNaN(t) && (
        <span className="app-facts">
          <span data-testid="tz-note">Times in your time zone ({zone})</span>
          {' · '}
          <span className={old ? 'app-old' : undefined} data-testid="data-updated" title={old ? 'This is old. New scores may be missing.' : 'While a match is being played, the scores of the day on screen are read again every minute.'}>
            Data updated {dateFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(t)}
          </span>
        </span>
      )}
      <SiteVersion {...BUILD_INFO} />
    </footer>
  );
}
