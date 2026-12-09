// FK-103: the home / away marker in a game square's top-left corner, and the switch between its two looks. The mark
// is drawn by CSS (::before), so a square's text stays its score or date; the square's hover says "at home" / "away"
// in words. The Slate kit draws the same mark (the look saved in this browser, the letter when none was picked).

import { HA_LOOKS, setHaLook, useHaLook } from '../data/homeAway';

export function HaMark({ home }: { home: boolean }) {
  const look = useHaLook();
  return <span className="fk-ha" data-testid="ha-mark" data-ha={home ? 'home' : 'away'} data-look={look} aria-hidden="true" />;
}

/** The switch on the Slate's top line (never in a copy). */
export function HaSwitch() {
  const look = useHaLook();
  return (
    <span className="fk-look-switch" role="group" aria-label="How a game square shows home or away" data-capture-exclude="true" data-testid="ha-look">
      <span className="fk-look-label" title="The small squares on each card are the team's games. The mark in the corner says if the team played at home or away. Pick how it looks.">Home/away:</span>
      {HA_LOOKS.map(([k, word, tip]) => (
        <button key={k} type="button" className={`fk-look-btn${k === look ? ' fk-look-on' : ''}`} aria-pressed={k === look} title={tip} data-testid={`ha-look-${k}`} onClick={() => setHaLook(k)}>{word}</button>
      ))}
    </span>
  );
}
