// FK-146: the Focus switch (All · Europe · South America) of the top bar, and the small grey "+ 6 in South America" at
// the end of every list the focus made shorter (a click on it shows both sides again).

import { FOCUS_NAME, moreText, type Focus } from '../data/focus';
import { useFooty } from './ctx';

const OPTIONS: [Focus | undefined, string, string][] = [
  [undefined, 'All', 'Show Europe and South America'],
  ['europe', FOCUS_NAME.europe, 'Show only the leagues, cups and clubs of Europe'],
  ['south-america', FOCUS_NAME['south-america'], 'Show only the leagues, cups and clubs of South America'],
];

export function FocusSwitch({ value, onChange }: { value?: Focus; onChange: (f: Focus | undefined) => void }) {
  return (
    <span className="fk-tabs fk-focus" role="group" aria-label="Which side of the world to show" data-testid="focus">
      {OPTIONS.map(([f, name, tip]) => (
        <button key={name} type="button" className={`fk-tab${f === value ? ' fk-tab-on' : ''}`} aria-pressed={f === value} data-text={name} data-value={f ?? 'all'} title={tip}
          onClick={() => f !== value && onChange(f)}>{name}</button>
      ))}
    </span>
  );
}

const PLURAL = { match: 'matches', club: 'clubs', competition: 'leagues and cups' };
const ONE = { match: 'match', club: 'club', competition: 'league or cup' };

/** Nothing without a focus, or when it hid nothing. Never in a copy. */
export function FocusMore({ n, noun }: { n: number; noun: keyof typeof PLURAL }) {
  const { focus, onFocusOff } = useFooty();
  if (!focus || n <= 0) return null;
  return (
    <button type="button" className="fk-focus-more" data-testid="focus-more" data-capture-exclude="true"
      title={`${n} more ${n === 1 ? ONE[noun] : PLURAL[noun]} not shown. Click to show Europe and South America.`}
      onMouseDown={(e) => e.preventDefault()} onClick={onFocusOff}>{moreText(n, focus)}</button>
  );
}
