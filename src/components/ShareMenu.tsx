// FK-152 (calendarkit CK-103): one "Share" button in the header, a small menu of lines. A click on a line does it and the
// line says so ("Copied ✓") for two seconds: nothing to dismiss. It closes on Escape, Tab, a press outside or the button.
// Keyboard: the button opens it on the first line, ↑ ↓ Home End move, Enter runs a line.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Match } from '../data/snapshot';
import { pictureOf } from './Copy';
import { useFooty } from './ctx';
import { useDismiss } from './dismiss';
import { canShareFiles, copyPicture, copyText, download, pictureName, setShareStrip, sharePicture, shareStrip, useShareStrip } from './share';
import { canvasToBlob, type ClipboardExtras } from './copyAsImage';
import './share.css';

export const FEEDBACK_MS = 2000;

/** A menu line that does something and says how it went. */
export function ActionLine({ text, done = 'Copied ✓', busy = 'Copying…', run, testId, title, role = 'menuitem', after }: { text: string; done?: string; busy?: string; run: () => Promise<unknown>; testId: string; title?: string; role?: string; /** once done: called a second later (a menu closes) */ after?: () => void }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'fail'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button type="button" role={role} className="fk-menu-line" data-testid={testId} data-state={state} title={title}
      onClick={async (e) => {
        e.stopPropagation();
        if (state === 'busy') return;
        clearTimeout(timer.current);
        setState('busy');
        let ok = true;
        try { await run(); setState('done'); } catch (error) { ok = false; console.warn(`${text} failed`, error); setState('fail'); }
        timer.current = setTimeout(ok && after ? after : () => setState('idle'), ok && after ? FEEDBACK_MS / 2 : FEEDBACK_MS);
      }}>
      {state === 'busy' ? busy : state === 'done' ? done : state === 'fail' ? 'That did not work. Try again' : text}
    </button>
  );
}

/** ↑ ↓ Home End between a menu's lines. */
export function menuKeys(e: KeyboardEvent<HTMLElement>) {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
  const i = items.indexOf(document.activeElement as HTMLElement);
  const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? -1 : i - 1, Home: 0, End: -1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  e.stopPropagation();
  items.at(to % items.length)?.focus();
}

const noNode = () => new Error('nothing to picture on this page');

/** `target`: what a picture shows (the page without its menus); `extras`: what goes with a copied one (FK-131). */
export function ShareMenu({ target, name, extras, pictures = true }: { /** FK-155: off on the Notes page: your own words stay out of pictures */ pictures?: boolean; target: () => HTMLElement | null; /** the page in words, for the file's name */ name: string; extras?: ClipboardExtras }) {
  const { share } = useFooty();
  const strip = useShareStrip();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [close] = useState(() => () => setOpen(false));
  useDismiss(open, box, close);
  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus(); }, [open]);
  const picture = async () => { const n = target(); if (!n) throw noNode(); return pictureOf(n, undefined, shareStrip()); };
  return (
    <span className="fk-pop-wrap" ref={box}>
      <button ref={button} type="button" className="fk-btn fk-head-word" aria-haspopup="menu" aria-expanded={open} data-testid="share-button"
        title={open ? undefined : 'Share this page: a link to it, or a picture of it'} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 10V2M4.8 4.8 8 1.8l3.2 3M3 8v5.5h10V8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span className="fk-head-text">Share</span>
      </button>
      {open && (
        <div className="fk-pop fk-menu fk-share-menu" role="menu" aria-label="Share this page" data-testid="share-menu"
          onKeyDown={(e) => { if (e.key === 'Escape') button.current?.focus(); else if (e.key === 'Tab') close(); menuKeys(e); }}>
          {share && <ActionLine text="Copy link" testId="share-link" title="A link that opens this same page for anyone" run={() => copyText(share.page())} />}
          {pictures && <ActionLine text="Copy picture" testId="copy-view" title="A picture of this page, without the menus" run={async () => copyPicture(await picture(), extras)} />}
          {pictures && <ActionLine text="Save picture" done="Saved ✓" busy="Saving…" testId="save-view" title="The same picture, as a file" run={async () => download(await canvasToBlob(await picture(), 'image/png'), pictureName(name))} />}
          {pictures && share && canShareFiles() && <ActionLine text="Share…" done="Shared ✓" busy="Opening…" testId="share-system" run={async () => sharePicture(await picture(), pictureName(name), share.page())} />}
          {pictures && <label className="fk-check fk-menu-foot" title="A thin line under the picture with the site's name and address">
            <input type="checkbox" role="menuitemcheckbox" aria-checked={strip} checked={strip} onChange={(e) => setShareStrip(e.target.checked)} data-testid="share-strip" /> Site name on pictures
          </label>}
        </div>
      )}
    </span>
  );
}

/** One match's two lines, at the end of its Slate card's "⋯" pop-up. */
export function MatchShareLines({ m }: { m: Match }) {
  const { share } = useFooty();
  if (!share) return null;
  return (
    <div className="fk-menu-lines" data-testid="match-share-lines">
      <ActionLine role="button" text="Copy link to this match’s day" testId="share-match-link" title="It opens that day's Slate with this match outlined" run={() => copyText(share.match(m))} />
      <ActionLine role="button" text="Copy picture of this match" testId="share-match-picture" run={async () => {
        const card = document.querySelector<HTMLElement>(`.fk-capture .fk-card[data-game-id="${CSS.escape(m.id)}"]`);
        if (!card) throw noNode();
        await copyPicture(await pictureOf(card, undefined, shareStrip()));
      }} />
    </div>
  );
}
