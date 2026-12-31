// FK-113: a match's marks on its Slate card (marks.ts; calendarkit CK-55's design): one small spot beside the note's ⇄,
// in room the card already has (absolutely placed: the card never grows). Football's card keeps PRE ⇄ just above the
// note box, so the free room is the empty corner above it (right of the team rows): the spot sits there, right above ⇄.
// Unset: one pair of cartoon eyes, very faint until the card is hovered (FK-131). Set: the marks' icons, bright, at most MARKS_SHOWN. A click opens a small menu
// floating over the card (fixed, so it takes no room and isn't cut by a scroller) where marks are set and cleared;
// Escape, a click outside or a scroll closes it. "Copy as image" leaves the unset spot out (data-capture-exclude) and
// draws the set marks. The icons' colours are the SVG's own attributes, not CSS: the image copier draws an SVG's
// shapes without their stylesheet rules.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { popScale, slatePopupLayer } from '../components/popupGate';
import { MARKS, markIcons, markWords, partAllowed, shownIcons, toggleMark, WHOLE_MATCH, wholeMatch, type MarkDef, type MarkIcon } from './marks';
import type { GameNote, SlateNotes } from './notes';

const INK = '#e6e8ec'; // --fk-text
const DARK = '#0f1115'; // --fk-bg
const RED = '#ff5a5a';
const GREEN = '#3ecf8e';
const GOLD = '#f4b740';

/** The cartoon eyes, one look per watch state (FK-131, calendarkit CK-80), each told apart at a glance at the card's
    size: the colour says how (white = live, red = recorded, with a red-ringed REC dot), the shape says when (open
    outlines = planned, filled with a green tick = watched); the part's letters ("2H") under them. Unset (`faint`): the
    planned-live look, drawn very faint (CSS). Our own drawing (no emoji: the same everywhere, in images too). */
export type EyesState = 'none' | 'will-live' | 'will-rec' | 'watched-live' | 'watched-rec';
export const eyesState = (watched: boolean, recorded: boolean, faint = false): EyesState => (faint ? 'none' : `${watched ? 'watched' : 'will'}-${recorded ? 'rec' : 'live'}`);
export function Eyes({ watched = false, recorded = false, letters, faint = false, big = false }: { watched?: boolean; recorded?: boolean; letters?: string; faint?: boolean; /** FK-127 (calendarkit CK-72): the card's spot draws them 24 px tall (40 × 24) instead of 18; the menu keeps 18. FK-163: 'edge' = 34 × 20, the width of the prices' column */ big?: boolean | 'edge' }) {
  const c = recorded ? RED : INK;
  return (
    <svg className={`fk-mark-eyes${faint ? ' fk-mark-faint' : ''}`} viewBox="0 0 30 18" width={big === 'edge' ? 34 : big ? 40 : 30} height={big === 'edge' ? 20 : big ? 24 : 18} aria-hidden="true" data-mark="eyes" data-state={eyesState(watched, recorded, faint)} data-watched={watched || undefined} data-recorded={recorded || undefined} data-letters={letters}>
      {/* two tall eyes leaning together: planned = open outlines, the pupils glancing up and to the side; watched = filled, the pupils dark */}
      <ellipse cx="8.5" cy="8" rx="5.2" ry="6.6" fill={watched ? c : 'none'} stroke={c} strokeWidth={watched ? 1.4 : 1.7} />
      <ellipse cx="19.5" cy="8" rx="5.2" ry="6.6" fill={watched ? c : 'none'} stroke={c} strokeWidth={watched ? 1.4 : 1.7} />
      <circle cx={watched ? 9 : 10.2} cy={watched ? 8.6 : 6.4} r="2.3" fill={watched ? DARK : c} />
      <circle cx={watched ? 20 : 21.2} cy={watched ? 8.6 : 6.4} r="2.3" fill={watched ? DARK : c} />
      {!watched && <circle cx="10.9" cy="5.6" r="0.7" fill={DARK} />}
      {!watched && <circle cx="21.9" cy="5.6" r="0.7" fill={DARK} />}
      {watched && <path d="M22.3 13.4 l2.8 2.8 l4.6 -5.8" fill="none" stroke={DARK} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />}
      {watched && <path d="M22.3 13.4 l2.8 2.8 l4.6 -5.8" fill="none" stroke={GREEN} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
      {recorded && <circle cx="2.4" cy="14.6" r="2.6" fill={RED} stroke={INK} strokeWidth="1.1" />}
      {letters && (
        <text x="14" y="17.4" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#ffd34d" stroke={DARK} strokeWidth="2.2" paintOrder="stroke">
          {letters}
        </text>
      )}
    </svg>
  );
}

/** Stay away: a crossed circle, red. */
export const AwayIcon = ({ size = 18 }: { size?: number }) => (
  <svg className="fk-mark-away" viewBox="0 0 18 18" width={size} height={size} aria-hidden="true" data-mark="away">
    <circle cx="9" cy="9" r="6.6" fill="none" stroke={RED} strokeWidth="2" />
    <path d="M4.4 13.6 L13.6 4.4" fill="none" stroke={RED} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** The one bet: a target. */
export const BetIcon = ({ size = 18 }: { size?: number }) => (
  <svg className="fk-mark-bet" viewBox="0 0 18 18" width={size} height={size} aria-hidden="true" data-mark="bet">
    <circle cx="9" cy="9" r="7" fill="none" stroke={GOLD} strokeWidth="1.6" />
    <circle cx="9" cy="9" r="4" fill="none" stroke={GOLD} strokeWidth="1.6" />
    <circle cx="9" cy="9" r="1.4" fill={GOLD} />
  </svg>
);

function Icon({ i }: { i: MarkIcon }) {
  if (i.kind === 'eyes') return <Eyes watched={i.watched} recorded={i.recorded} letters={i.letters} big />;
  if (i.kind === 'away') return <AwayIcon />;
  if (i.kind === 'bet') return <BetIcon />;
  return (
    <span className="fk-mark-more" data-mark="more">
      +{i.n}
    </span>
  );
}

/** The set marks' icons (nothing for none). */
export function MarkIcons({ marks }: { marks?: readonly string[] }) {
  return (
    <>
      {shownIcons(markIcons(marks)).map((i, k) => (
        <Icon key={k} i={i} />
      ))}
    </>
  );
}

/** FK-163: the set marks that are not the eyes (stay away, the one bet), small, for the card's bottom line; none: nothing. */
export function SideMarks({ marks }: { marks?: readonly string[] }) {
  const icons = markIcons(marks).filter((i) => i.kind !== 'eyes');
  if (!icons.length) return null;
  return <span className="fk-side-marks" data-testid="side-marks" title={markWords(marks)}>{icons.map((i, k) => (i.kind === 'away' ? <AwayIcon key={k} size={14} /> : <BetIcon key={k} size={14} />))}</span>;
}

/** A mark's icon in the menu. */
function MenuIcon({ m }: { m: MarkDef }) {
  if (m.group === 'watch') return <Eyes watched={m.watched} recorded={m.recorded} />;
  if (m.group === 'away') return <AwayIcon />;
  if (m.group === 'bet') return <BetIcon />;
  return null;
}

const MENU_W = 236;

/** The card's spot and its menu. */
export function MarksSpot({ store, gameId, note, label, eyesOnly = false }: { store: SlateNotes; gameId: string; note: GameNote; label: string; /** FK-163: the card's right edge has room for the eyes alone (the other marks: SideMarks) */ eyesOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<CSSProperties>();
  const spot = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const marks = note.marks ?? [];
  const words = markWords(marks);
  const eyes = eyesOnly ? markIcons(marks).find((i) => i.kind === 'eyes') : undefined;
  const set = (next: string[]) => store.set(gameId, { marks: next.length ? next : undefined }, true);
  // under the spot, its right edge on the spot's, kept inside the window (above the spot when there's no room below).
  // FK-117 (gauntlet GT-41, calendarkit CK-67): drawn at --slate-pop-scale (FK-116; none = 1). A host's whiteboard
  // draws the Slate inside a scaled box (transform: scale()), and there position: fixed is measured in that box and
  // scaled with it: the menu first sits at its box's 0,0 unscaled (hidden), which gives the box's corner on screen and
  // its scale; the menu is then placed and scaled to land where it would on a plain page. Plain page: corner 0,0,
  // scale 1, so nothing changes on the FootyKit site.
  useLayoutEffect(() => {
    if (!open) {
      setPos(undefined); // the next open measures from 0,0 again
      return;
    }
    const el = menu.current;
    if (!spot.current || !el) return;
    const r = spot.current.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const k = el.offsetWidth > 0 && box.width > 0 ? box.width / el.offsetWidth : 1; // the box's own scale
    const s = popScale(spot.current);
    const w = el.offsetWidth * s; // its border and padding too
    const h = el.offsetHeight * s;
    const left = Math.max(4, Math.min(r.right - w, window.innerWidth - w - 4));
    const below = r.bottom + 4;
    const top = h && below + h > window.innerHeight - 4 ? Math.max(4, r.top - 4 - h) : below;
    const t = s / k;
    setPos({ left: (left - box.left) / k, top: (top - box.top) / k, width: MENU_W, ...(Math.abs(t - 1) > 1e-6 ? { transform: `scale(${t})`, transformOrigin: '0 0' } : {}) });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !spot.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      spot.current?.focus();
    };
    const scroll = (e: Event) => !menu.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', scroll, true);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', scroll, true);
    };
  }, [open]);
  const group = (g: MarkDef['group']) => MARKS.filter((m) => m.group === g);
  const canPart = partAllowed(marks);
  const btn = (m: MarkDef) => (
    <button key={m.id} type="button" className="fk-mark-opt" data-testid={`mark-${m.id}`} aria-pressed={marks.includes(m.id)} onClick={() => set(toggleMark(marks, m.id))}>
      <MenuIcon m={m} />
      <span>{m.label}</span>
    </button>
  );
  return (
    <>
      <button
        ref={spot}
        type="button"
        className="fk-marks"
        data-testid="marks-spot"
        data-capture-exclude={(eyesOnly ? eyes : marks.length) ? undefined : 'true'}
        data-marks={marks.join(' ') || undefined}
        data-away={marks.includes('stay-away') || undefined}
        title={words || 'Mark this match: watch it, stay away, the one bet'}
        aria-label={`Marks for ${label}: ${words || 'none'}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {eyesOnly ? <Eyes {...(eyes?.kind === 'eyes' ? { watched: eyes.watched, recorded: eyes.recorded, letters: eyes.letters } : { faint: true })} big="edge" /> : marks.length ? <MarkIcons marks={marks} /> : <Eyes faint big />}
      </button>
      {open && inLayer(
        <div ref={menu} className="fk-marks-menu" role="dialog" aria-label={`Marks for ${label}`} data-testid="marks-menu" data-capture-exclude="true" style={pos ?? { visibility: 'hidden', left: 0, top: 0, width: MENU_W }}>
          <div className="fk-marks-sec">Watch</div>
          <div className="fk-marks-watch">{group('watch').map(btn)}</div>
          <div className="fk-marks-part" role="group" aria-label="Which part" data-disabled={!canPart || undefined} title={canPart ? undefined : 'Pick "Will watch live" or "Will watch recorded" first'}>
            <button type="button" className="fk-mark-part" data-testid="mark-whole" disabled={!canPart} aria-pressed={canPart && !marks.some((id) => id.startsWith('part-'))} onClick={() => set(wholeMatch(marks))}>
              {WHOLE_MATCH}
            </button>
            {group('part').map((m) => (
              <button key={m.id} type="button" className="fk-mark-part" data-testid={`mark-${m.id}`} disabled={!canPart} aria-pressed={marks.includes(m.id)} onClick={() => set(toggleMark(marks, m.id))}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="fk-marks-more">
            {group('away').map(btn)}
            {group('bet').map(btn)}
          </div>
        </div>,
      )}
    </>
  );
}

/** FK-117: in the host's layer when it gave one (setSlatePopupLayer: over everything, never cut by a widget's edge),
 *  else where it always was. Nothing on the FootyKit site gives a layer. */
const inLayer = (node: ReactElement) => {
  const layer = slatePopupLayer();
  return layer ? createPortal(node, layer) : node;
};
