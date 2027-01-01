// FK-154 (calendarkit CK-132): a header button that says its name in a word and opens a box under it; Escape or a press
// outside closes it. Its content is drawn only while it is open.

import { useRef, useState, type ReactNode } from 'react';
import { useDismiss } from './dismiss';
import './share.css';

export function HeadPop({ word, title, testId, icon, wide, children }: { word: string; /** FK-164: a box with the page's switches: wider, and its lists may hang out of it */ wide?: boolean; title: string; testId: string; icon: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [close] = useState(() => () => setOpen(false));
  const box = useRef<HTMLSpanElement>(null);
  useDismiss(open, box, close);
  return (
    <span className="fk-pop-wrap" ref={box}>
      <button type="button" className={`fk-btn fk-head-word${wide ? ' fk-view-btn' : ''}`} aria-haspopup="dialog" aria-expanded={open} aria-label={word} title={open ? undefined : title} data-testid={testId} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">{icon}</svg>
        <span className="fk-head-text">{word}</span>
      </button>
      {open && <div className={`fk-pop fk-head-pop${wide ? ' fk-view-pop' : ''}`} role="dialog" aria-label={word} data-testid={`${testId}-pop`}>{children}</div>}
    </span>
  );
}
