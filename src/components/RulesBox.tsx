// FK-128: the "Rules" box: how one competition's edition works, the same questions in the same order for every
// competition (src/data/rules.ts). It sits at the right of the window under the header, over the empty space beside a
// table or bracket, so opening it never moves the page; × or Escape closes it. Never in a copied image.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { compRules, RULE_HEADINGS, RULE_QUESTIONS } from '../data/rules';

export interface RulesTarget { comp: string; edition: string; name: string }

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function RulesBox({ target, onClose }: { target: RulesTarget; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const r = compRules(target.comp, target.edition);
  // a box taller than the room under the header is laid out in two columns instead (measured before it is painted), so
  // it never needs a scroll bar
  const ref = useRef<HTMLElement>(null);
  const [wide, setWide] = useState(false);
  const key = `${target.comp}@${target.edition}`;
  useLayoutEffect(() => setWide(false), [key]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !wide && el.getBoundingClientRect().bottom > window.innerHeight - 8) setWide(true);
  }, [wide, key]);
  return (
    <aside ref={ref} className={`fk-rules${wide ? ' fk-rules-wide' : ''}`} role="dialog" aria-label={`Rules: ${target.name} ${target.edition}`} data-testid="rules-box" data-comp={target.comp} data-edition={target.edition} data-capture-exclude="true" data-no-marquee="true">
      <div className="fk-rules-head">
        <h3 className="fk-rules-title">Rules: {target.name} {target.edition}</h3>
        <button type="button" className="fk-icon-btn" aria-label="Close the rules" title="Close (Esc)" onClick={onClose} data-testid="rules-close">×</button>
      </div>
      {!r ? (
        <p className="fk-rules-none" data-testid="rules-none">The rules of this {target.comp === 'fifa.world' ? 'World Cup' : 'season'} are not written here yet. footykit only writes rules it has checked.</p>
      ) : (
        <>
          <div className="fk-rules-body">
          {RULE_QUESTIONS.map((q) => {
            const lines = r.lines[q];
            if (!lines?.length) return null;
            return (
              <section key={q} className="fk-rules-q" data-q={q} data-testid="rules-q">
                <h4>{RULE_HEADINGS[q]}</h4>
                <ul>
                  {lines.map((l, i) => (
                    <li key={i} className={l.unsure ? 'fk-rules-unsure' : undefined} data-testid={l.unsure ? 'rules-unsure' : undefined}>
                      {l.text}{l.unsure && <span className="fk-rules-flag"> (not confirmed)</span>}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          </div>
          <p className="fk-rules-src" data-testid="rules-source">
            Source: {r.sources.map((s, i) => <span key={s}>{i > 0 && ', '}<a href={s} target="_blank" rel="noopener noreferrer">{host(s)}</a></span>)}. Checked on {longDay(r.checked)}.
          </p>
        </>
      )}
    </aside>
  );
}
