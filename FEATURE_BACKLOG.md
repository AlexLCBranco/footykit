# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-117 — Slate marks menu works on the whiteboard
**In short:** Nothing changes on the FootyKit site: on the whiteboard, a football card's marks menu opens next to its eyes and at the Slate's size.
From the owner, 2026-12-12, for gauntlet GT-41 (same answer as calendarkit CK-67): the whiteboard draws football
cards with the kit's own note box, so the eyes are there, but the menu is `position: fixed` and placed by window
coordinates. The whiteboard draws the Slate scaled (`transform: scale()` on the widget and on its canvas), which makes
`position: fixed` relative to that box, so the menu would open in the wrong place and at the wrong size.
- The marks menu opens next to its eyes, inside the window, drawn at `--slate-pop-scale` (FK-116; none = 1), also when
  the card is inside a scaled box.
- Escape, a click outside and a scroll still close it. On the FootyKit site nothing changes. The kit's API version
  stays the same.
**Tests:** e2e on the kit: inside a box with `transform: scale(0.5)` and `--slate-pop-scale: 0.5` the menu is half
size, next to the eyes and fully inside the window; without them it is unchanged.
