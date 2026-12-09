# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-108 — Slate kit: hover windows a host can close at once, one at a time, on top
**In short:** Nothing changes on screen in footykit: the football cards on the gauntlet whiteboard get calm hover windows (closed at once on a pan or zoom, never two open, never hidden under another item).

From gauntlet GT-30 (owner, 2026-12-09: "Yes, footykit first"). Measured there (gauntlet e2e/footyglitch.e2e.ts): after
a pan or zoom the windows stay ~300 ms (the kit only closes them on its own 100 ms timers); a fast sweep over the
chips has 2 to 5 windows open together (each card closes its own); the season-series window is drawn inside the card,
so an item over the Slate covers it. calendarkit's kit already gives a host all three (claimPopup / releasePopup, its
popup layer).
- A "close now" call in the Slate kit: every open hover window (streak, season series, competition) closes at once.
- One window at a time across every card of the page: a new one closes the one open, at once.
- A host can give the layer the windows are drawn in (the season series too, not inside the card). None given: as today.
- Only names added to the kit: SLATEKIT_API stays 1. footykit's own pages behave as today.
- Tests: the kit's close call closes an open window on the next frame; hovering a second card's chip leaves one window
  open; with a host layer, the season-series window is in it.
