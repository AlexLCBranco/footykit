# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-107 — Champions League page: a better right side
**In short:** The empty space right of the Champions League table is filled with things worth looking at, not only the small rail.
**Batch:** C
**Answered (2026-12-09):** Which of these go in (any mix)? 1 = a small drawn bracket of "if it ended now" in place of the text pairings. 2 = "Tonight": the matchday's matches with live scores, and the table moving as goals go in. 3 = the two cut lines (8th / 9th and 24th / 25th): the teams within 3 points of each line, the gap and the games they have left. 4 = click a team to pin its picture in the rail (today it leaves when the pointer leaves), and click a second one to compare. 5 = for each team, its points now and the most it can still reach, set against the points 8th and 24th ended on in past seasons. Or one of the three layouts mocked in chat (2026-12-09): L1 "Bracket first" = 1, then 3, then the past-seasons line. L2 "Matchday first" = 2, then what tonight can settle, then the pairings. L3 "Team first" = 4 and 5 for the pinned team with its games left, a compare box, and its path. → L3 "Team first" (owner: "im leaning 3", then "ok" to the mock-up beside the table), with the drawn bracket (1) as what the rail shows while no team is pinned.

From the owner, 2026-12-09: "i need better ideas on how to fill the right side of this page". Today the rail (FK-87, FK-88, FK-90) is one narrow box at the far right with a wide empty band between it and the table.
- Whatever is picked: the rail starts right after the table (no empty band), uses the full width left, and the page still needs no sideways scroll at the owner's full-size window.
- Resting state (no team pinned): a small drawn bracket of "if it ended now" (the play-off ties joined by lines to the top-8 teams that wait), then the past-seasons lines (FK-90).
- Click a team's row to pin it (hover still previews, FK-88): its place in plain words; a bar with its points now, the most it can still reach, and marks where 8th and 24th ended last season; its games left with each opponent's place; its path if it ended now. A pin stays until another row is clicked or it is unpinned.
- "Compare": with a team pinned, clicking a second team shows the two side by side (points bar, games left).
- Tests: clicking a row pins the rail and moving the pointer away keeps it; the bar's maximum is points now plus 3 per game left; with no pin the bracket shows every play-off tie.
- Owner, 2026-12-09, on the mock-ups: "imma need to see it next to the actual standings but having said that im leaning 3" (L3, "Team first").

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
