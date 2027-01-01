// FK-106: the pinned header, two rows, the same 92 px on every page (FK-65's height; it never hides on scroll). Top row:
// back / forward and the app's name, the four main sections (always all on screen, the open one lit), "Go anywhere"
// (Ctrl+K) and the icon buttons. Second row: the open section's parts (the open one lit; the ones that don't fit go in
// "More", the lit one always stays out) and, at the right, the page's own controls (`controls`, FK-75) where they fit.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { WcIndexEntry } from '../data/worldcup';
import { TeamLogo } from './Bits';
import { useFooty } from './ctx';
import { useDismiss } from './dismiss';
import { fitParts, searchEntries, searchFind, SECTIONS, sectionOf, sectionTarget, subHidden, subItems, type Section, type SubItem, type WcTeamEdition } from './nav';
import { defaultPage, type Page } from './page';
import { FocusMore, FocusSwitch } from './FocusSwitch';
import { moreText } from '../data/focus';
import { HeadPop } from './HeadPop';
import './nav.css';

export interface History { back?: string; forward?: string; onBack: () => void; onForward: () => void }

const ICONS: Record<Section, ReactNode> = {
  matches: <><rect x="2" y="3.5" width="12" height="10.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M2 6.5h12M5 2v3M11 2v3" stroke="currentColor" strokeWidth="1.5" /><rect x="5" y="8.5" width="3" height="3" fill="currentColor" /></>,
  // four cards, the Slate with every match
  slate: <><rect x="2" y="2.5" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" /><rect x="9" y="2.5" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" /><rect x="2" y="9" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" /><rect x="9" y="9" width="5" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" /></>,
  // a page with its rounds ticked off
  leagues: <><rect x="2.5" y="2" width="11" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M7.5 5.5h4M7.5 8h4M7.5 10.5h4" stroke="currentColor" strokeWidth="1.3" /><path d="M4.6 5.5h1.2M4.6 8h1.2M4.6 10.5h1.2" stroke="currentColor" strokeWidth="1.6" /></>,
  tables: <><path d="M2 3h12M2 6.3h12M2 9.6h12M2 12.9h12" stroke="currentColor" strokeWidth="1.4" /><path d="M5 2v12" stroke="currentColor" strokeWidth="1.4" opacity=".6" /></>,
  tools: <><path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2z" fill="currentColor" /><path d="M10.8 9h1.4v2.3h2.3v1.4h-2.3V15h-1.4v-2.3H8.5v-1.4h2.3z" fill="currentColor" /></>,
};

/** The widths the parts row needs: each part's, the "More" button's and (FK-146) the "+ 4 in South America" after them.
 * Measured off screen, once per set of parts. */
function useFit(items: SubItem[], tail: string) {
  const row = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(Infinity);
  const [widths, setWidths] = useState<number[]>([]);
  const key = items.map((i) => `${i.value}|${i.label}`).join('/') + tail;
  useLayoutEffect(() => {
    const kids = [...(ruler.current?.children ?? [])] as HTMLElement[];
    setWidths(kids.map((k) => k.getBoundingClientRect().width));
  }, [key]);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth || Infinity);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { row, ruler, shown: fitParts(widths.slice(0, items.length), widths[items.length] ?? 0, room - (widths[items.length + 1] ?? 0), items.findIndex((i) => i.on)) };
}

function PartButton({ it, onPage }: { it: SubItem; onPage: (p: Page) => void }) {
  if (it.club) return (
    <span className={`fk-sub fk-sub-on fk-sub-club`} aria-current="page" data-testid="sub-item" data-value={it.value} data-rc-team={it.club} title={it.tip}>
      <TeamLogo id={it.club} size={16} />
      <span>{it.label}</span>
      <button type="button" className="fk-sub-x" aria-label={`Leave ${it.label}`} title={`Leave ${it.label}: back to every club`} onClick={() => it.close && onPage(it.close)} data-testid="sub-close">×</button>
    </span>
  );
  return (
    <button type="button" className={`fk-sub${it.on ? ' fk-sub-on' : ''}`} aria-current={it.on ? 'page' : undefined} title={it.tip} data-value={it.value} data-rc-comp={it.value} data-text={it.label}
      onClick={() => !it.on && onPage(it.page)} data-testid="sub-item">{it.label}</button>
  );
}

/** The open section's parts: the lit one is where you are; the ones that don't fit are in "More". */
function Parts({ items, hidden, onPage }: { items: SubItem[]; /** FK-146: how many the focus leaves out */ hidden: number; onPage: (p: Page) => void }) {
  const { focus } = useFooty();
  const tail = focus && hidden ? moreText(hidden, focus) : '';
  const { row, ruler, shown } = useFit(items, tail);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useDismiss(open, box, () => setOpen(false));
  const rest = items.filter((_, i) => !shown.includes(i));
  return (
    <div className="fk-subs" ref={row}>
      <nav className="fk-subs-line" aria-label="Parts of this section" data-testid="sub-nav">
        {shown.map((i) => <PartButton key={items[i]!.value} it={items[i]!} onPage={onPage} />)}
        {rest.length > 0 && (
          <span className="fk-more" ref={box}>
            <button type="button" className="fk-sub fk-more-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="sub-more" title="The other parts of this section">More ▾</button>
            {open && (
              <span className="fk-crumb-menu" role="menu" data-testid="sub-more-menu">
                {rest.map((it) => (
                  <button key={it.value} type="button" role="menuitem" className="fk-crumb-item" data-value={it.value} data-rc-comp={it.value} data-testid="sub-item"
                    onClick={() => { setOpen(false); onPage(it.page); }}>{it.label}</button>
                ))}
              </span>
            )}
          </span>
        )}
        <FocusMore n={hidden} noun="competition" />
      </nav>
      <div className="fk-subs-ruler" ref={ruler} aria-hidden="true">
        {items.map((it) => <span key={it.value} data-text={it.club ? undefined : it.label} className={`fk-sub${it.on ? ' fk-sub-on' : ''}${it.club ? ' fk-sub-club' : ''}`}>{it.club && <span style={{ width: 16 }} />}{it.label}{it.club && <span className="fk-sub-x">×</span>}</span>)}
        <span className="fk-sub fk-more-btn">More ▾</span>
        {tail && <span className="fk-focus-more">{tail}</span>}
      </div>
    </div>
  );
}

/** "Go anywhere": Ctrl+K (⌘K) or the button; type and Enter (or click) to jump. */
function GoAnywhere({ page, today, onPage }: { page: Page; today: string; onPage: (p: Page) => void }) {
  const { model } = useFooty();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [wc, setWc] = useState<WcTeamEdition[]>();
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  // the World Cup's teams per edition come with its index, fetched the first time the search opens
  useEffect(() => {
    if (!open || wc) return;
    let live = true;
    import('../data/worldcup').then((m) => m.loadIndex()).then((idx: WcIndexEntry[]) => {
      if (live) setWc(idx.flatMap((e) => Object.entries(e.reached).map(([code, [name, reached]]) => ({ code, name, year: e.year, reached }))));
    }, () => undefined);
    return () => { live = false; };
  }, [open, wc]);
  const entries = useMemo(() => (open ? searchEntries(page, model, today, wc) : []), [open, page, model, today, wc]);
  const found = useMemo(() => searchFind(entries, q, page.focus), [entries, q, page.focus]);
  const close = () => { setOpen(false); setQ(''); setActive(0); };
  const go = (i: number) => { const e = found[i]; if (!e) return; close(); onPage(e.page); };
  return (
    <>
      <button type="button" className="fk-go-btn" onClick={() => setOpen(true)} aria-label="Go anywhere (Ctrl+K)" title="Go anywhere: a club, a competition, a World Cup (Ctrl+K)" data-testid="go-anywhere">
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10.3 10.3l3.9 3.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        <span className="fk-go-text">Go anywhere</span>
        <kbd className="fk-go-kbd">Ctrl K</kbd>
      </button>
      {open && (
        <div className="fk-go-shade" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }} data-capture-exclude="true">
          <div className="fk-go" role="dialog" aria-label="Go anywhere" data-testid="go-dialog">
            <input autoFocus className="fk-go-input" placeholder='Type a club, a competition, "brazil 2002"…' value={q} spellCheck={false} autoComplete="off"
              role="combobox" aria-expanded="true" aria-controls="fk-go-list" aria-label="Where to go" data-testid="go-input"
              onChange={(e) => { setQ(e.target.value); setActive(0); }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, found.length - 1)); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                else if (e.key === 'Enter') { e.preventDefault(); go(active); }
                else if (e.key === 'Escape') { e.preventDefault(); close(); }
              }} />
            <div className="fk-go-list" id="fk-go-list" role="listbox" data-testid="go-list">
              {found.map((e, i) => (
                <div key={`${e.kind}|${e.label}`} role="option" aria-selected={i === active} className={`fk-go-item${i === active ? ' fk-go-on' : ''}`}
                  onMouseEnter={() => setActive(i)} onClick={() => go(i)} data-testid="go-item">
                  <span>{e.label}</span><span className="fk-muted">{e.kind}</span>
                </div>
              ))}
              {!found.length && <div className="fk-go-none fk-muted">Nothing matches "{q}"</div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function Header({ page, today, history, onPage, end, controls, view }: { page: Page; today: string; history: History; onPage: (p: Page) => void; end: ReactNode; /** the page's controls, at the right of the second row (FK-75) */ controls?: ReactNode; /** FK-164: a narrow window: the Focus and these controls are behind "View" */ view?: ReactNode }) {
  const { model } = useFooty();
  const section = sectionOf(page);
  const items = useMemo(() => subItems(page, model, today), [page, model, today]);
  const hidden = useMemo(() => subHidden(page, model, today), [page, model, today]);
  const focus = <FocusSwitch value={page.focus} onChange={(f) => onPage({ ...page, focus: f })} />;
  return (
    <header className="fk-header" data-testid="top-bar" data-capture-exclude="true">
      <div className="fk-head-row">
        <span className="fk-hist" role="group" aria-label="Page history" data-testid="page-history">
          <button type="button" className="fk-hist-btn" disabled={!history.back} title={history.back ? `Back to ${history.back}` : 'Nothing to go back to'} aria-label="Back" onClick={history.onBack}>←</button>
          <button type="button" className="fk-hist-btn" disabled={!history.forward} title={history.forward ? `Forward to ${history.forward}` : 'Nothing to go forward to'} aria-label="Forward" onClick={history.onForward}>→</button>
        </span>
        {/* FK-131 (calendarkit CK-71): the name opens the start page (what a fresh visit shows: today's matches) as a new page,
            so ← comes back; a ctrl / middle click is the browser's own (a new tab) */}
        <a className="fk-app-name" data-testid="app-name" href={window.location.pathname} title="Start page: today's matches"
          onClick={(e) => {
            if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onPage({ ...defaultPage(today), focus: page.focus });
          }}>FootyKit</a>
        <nav className="fk-sections" aria-label="Main sections" data-testid="sections">
          {SECTIONS.map(([s, label, tip]) => (
            <button key={s} type="button" className={`fk-section${s === section ? ' fk-section-on' : ''}`} aria-current={s === section ? 'page' : undefined} title={tip}
              onClick={() => onPage(sectionTarget(page, s, today))} data-testid={`section-${s}`} data-text={label}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">{ICONS[s]}</svg>
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <span className="fk-head-end">
          {!view && focus}
          <GoAnywhere page={page} today={today} onPage={onPage} />
          {end}
        </span>
      </div>
      <div className="fk-where-row">
        <Parts items={items} hidden={hidden} onPage={onPage} />
        {controls}
        {view && (
          <HeadPop word="View" wide title="Change what this page shows" testId="view-button" icon={<path d="M2 4h12M4.5 8h7M7 12h2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}>
            {view}
            <div className="fk-prow"><span className="fk-prow-label">Show</span>{focus}</div>
          </HeadPop>
        )}
      </div>
    </header>
  );
}
