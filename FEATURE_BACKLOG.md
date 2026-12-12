# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-119 — Slate notes: the style bar stays next to the words while the selection grows
**In short:** On the whiteboard, the small style bar stays right above the selected words when you select more of them (today it jumps to the Slate's corner after the first change).
From the owner, 2026-12-12 (for gauntlet GT-41: "kits first", the same answer as FK-118).
- FK-118 places the bar from its own box on screen (`el.getBoundingClientRect()` in RichField.tsx's StyleBar), taken to be its box's 0,0 unscaled. That is only true the first time: on every later selection change the bar still sits where the last change put it, with its scale on, so the result is the new place minus the old one. Measured in gauntlet (e2e/slatemarks.e2e.ts): one letter selected, the bar is right; two letters, it gets `left: -7.6px; top: 0px` and sits at the Slate's corner, about 43 px from the words.
- Measure the way CalendarKit's CK-68 does (its bar is right at every step): put the bar back at 0,0 with no scale first, then measure and place it. Check the FootyKit site too: the same reading likely puts the bar off there after a second change.
**Tests:** e2e: in a scaled host and on the Slate page, select one letter, then grow the selection letter by letter (waiting for each change) → after every step the bar sits just above the selection (within a few px) and inside the window.
