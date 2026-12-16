# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-132 — The selection box can start outside the list
**In short:** Dragging a box to select matches works when the drag starts in the empty space around the list, as asked for CalendarKit.
**Batch:** K
Same as calendarkit CK-82 (owner, 2026-12-15: "the marquee feature has to work outside of the list here cause the marquee usually starts away from the list"); footykit's `selection.ts` is a port of the same code and has the same limit.
- A drag may start anywhere in the page below the header (margins, gaps, under the last row); never from a button, link, field, note or scroll bar; a plain click on empty space clears the selection. Every view that has the selection.
**Tests:** e2e: start a drag left of a club list and end inside: the matches touched are selected; start on a button: no box.
