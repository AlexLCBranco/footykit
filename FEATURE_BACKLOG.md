# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-118 — Slate notes: the style bar opens next to the selected words on the whiteboard
**In short:** Nothing changes on the FootyKit site; on the whiteboard, selecting words in a football card's note opens the small style bar right above them, at the Slate's size, inside the window.
From the owner, 2026-12-12 (for gauntlet GT-41: "kits first").
- Today the bar (`style-bar`, RichField.tsx) is placed by window coordinates (`position: fixed`). Inside the whiteboard's scaled widget, fixed is relative to the scaled box, so the bar lands about 630 px away from the words, partly off the screen.
- Place it the way FK-117 placed the marks menu: window coordinates converted to a scaled host's box, drawn at the Slate's size, kept inside the window. On the site (no scaled host) nothing changes.
**Tests:** e2e: in a scaled host (as FK-116 / FK-117 test it), select a word in a note → the bar sits just above the selection (within a few px) and fully inside the window; on the Slate page the bar is where it is today.
