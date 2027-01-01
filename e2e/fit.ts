// What does not fit in a page at the window's size (FK-164, docs/NARROW.md), read from the boxes on screen: a page wider
// than the window, text cut without "…" or pushed out of its box, text over other text, a box or a control past the
// window's side, a header taller than its two lines or with two of its controls on each other. Each problem is one line.
import type { Page } from '@playwright/test';

export const misfits = (page: Page) =>
  page.evaluate(() => {
    const out = new Set<string>();
    const W = document.documentElement.clientWidth;
    const SLACK = 2;
    const NAMES = '.fk-team-name, .fk-wc-name, .fk-grid-opp, .fk-lv-game, .fk-team-header-name';
    const name = (el: Element) => `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.')} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
    const wide = document.scrollingElement!.scrollWidth - W;
    if (wide > 1) out.add(`the page scrolls sideways by ${wide}px`);

    // .fk-card-tags: a Slate card's tags have room for one by design, the hover lists them all (src/slate/layout.ts)
    const hidden = (el: Element) => !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !!el.closest('.fk-sr, svg, .app-footer, [hidden], option, style, .fk-subs-ruler, .fk-card-tags');
    // the part of an element its scrolling and clipping parents let through
    const clip = (el: Element) => {
      const c = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
      for (let p: Element | null = el; p && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        const r = p.getBoundingClientRect();
        if (s.overflowX !== 'visible') Object.assign(c, { l: Math.max(c.l, r.left), r: Math.min(c.r, r.right) });
        if (s.overflowY !== 'visible') Object.assign(c, { t: Math.max(c.t, r.top), b: Math.min(c.b, r.bottom) });
        if (s.position === 'fixed') break;
      }
      return c;
    };
    const texts: { el: Element; l: number; t: number; r: number; b: number; head: boolean }[] = [];
    const walk = document.createTreeWalker(document.querySelector('.app')!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || hidden(el)) continue;
      const c = clip(el);
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        const box = { el, l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b), head: !!el.closest('.fk-header') };
        if (box.r - box.l < 1 || box.b - box.t < 1) {
          if (r.right > c.r && r.top < c.b && r.bottom > c.t) out.add(`pushed out of sight: ${name(el)}`);
          continue;
        }
        if ((r.right > c.r + SLACK || r.left < c.l - SLACK) && getComputedStyle(el).textOverflow !== 'ellipsis') out.add(`cut: ${name(el)}`);
        if (el.scrollWidth > el.clientWidth + 1 && el.matches(NAMES) && getComputedStyle(el).textOverflow === 'ellipsis') out.add(`a team's name with "…": ${name(el)}`);
        if (box.r > W + 1) out.add(`past the window's side: ${name(el)}`);
        // the letters are lower than their line
        const lead = (box.b - box.t) * 0.2;
        texts.push({ ...box, t: box.t + lead, b: box.b - lead });
      }
    }
    texts.sort((a, b) => a.t - b.t);
    texts.forEach((a, i) => {
      for (let j = i + 1; j < texts.length && texts[j]!.t < a.b; j++) {
        const b = texts[j]!;
        // the pinned header lies over the page by design
        if (a.head !== b.head || a.el === b.el) continue;
        if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > SLACK && Math.min(a.b, b.b) - Math.max(a.t, b.t) > SLACK) out.add(`text over text: ${name(a.el)} and ${name(b.el)}`);
      }
    });
    for (const el of document.querySelectorAll('.app *')) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + SLACK && /auto|scroll/.test(getComputedStyle(el).overflowX) && !hidden(el)) out.add(`scrolls sideways: ${name(el)}`);
    }
    for (const el of document.querySelectorAll('.app :is(button, a, input, select)')) {
      const r = el.getBoundingClientRect();
      if (!r.width || hidden(el)) continue;
      if (r.right > W + 1 || r.left < -1) out.add(`control out of reach: ${name(el)}`);
      const head = !!el.closest('.fk-header');
      const c = clip(el);
      // a link may go on in a second line: each line on its own. A mark in a box's corner (▶, a note's N) lies there by design.
      for (const r of el.getClientRects()) for (const t of texts) {
        if (t.head !== head || el.contains(t.el) || t.el.contains(el) || t.el.closest('.fk-wc-play-sq, .fk-note-mark')) continue;
        if (Math.min(r.right, c.r, t.r) - Math.max(r.left, c.l, t.l) > SLACK && Math.min(r.bottom, c.b, t.b) - Math.max(r.top, c.t, t.t) > SLACK) out.add(`a control over text: ${name(el)} and ${name(t.el)}`);
      }
    }
    const header = document.querySelector('.fk-header')!;
    const height = header.getBoundingClientRect().height;
    if (height > 93) out.add(`the header is ${height}px high, more than two lines`);
    const controls = [...header.querySelectorAll('button, a')].filter((e) => !hidden(e) && !e.closest('.fk-pop, .fk-head-pop, .fk-crumb-menu')).map((e) => ({ e, r: e.getBoundingClientRect() }));
    controls.forEach((a, i) => {
      for (const b of controls.slice(i + 1)) {
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.add(`header controls on each other: ${name(a.e)} and ${name(b.e)}`);
      }
    });
    return [...out];
  });
