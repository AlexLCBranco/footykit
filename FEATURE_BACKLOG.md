# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-123 — Clicking a team's place opens the table with that team marked
**In short:** Clicking a team's place (like "3rd") opens that league's table with the team highlighted.
**Batch:** H
From the owner, 2026-12-13 (picture: "Liverpool 3rd 2 × 1 18th Sunderland"): "if i click the placement of the team in the standings i shoudl get directed to that leagues standings page with that team selected/highlighted".
- Every place chip in the app is a link: it opens the table of the competition that place is from, scrolled so the team's row is visible and highlighted. The address carries the team, so ← / → and reload keep it.
**Tests:** e2e: click "18th" on a list row → the league table opens with that row highlighted; reload keeps it.

### FK-125 — Champions League table: team abbreviations back in the game boxes
**In short:** The game boxes in the Champions League table show the teams' short names again, not their logos.
**Batch:** H
From the owner, 2026-12-13 (picture: the grid of result boxes with logos): "go back to team abbreviations here in the champions league". Undoes FK-96.
- Abbreviations as before FK-96; everything added since (colours, H/A mark, click, hover) stays.
**Tests:** e2e: a box shows the abbreviation text and no logo image.

### FK-126 — A special-event tag shows only where it matters to that team
**In short:** A team's calendar shows a special-event tag only when the event is about a competition that team plays in.
**Batch:** H
From the owner, 2026-12-13 (picture: Liverpool 2 × 1 Sunderland, Dec 2, with a "Brasileirão last ro…" tag): "if the special event isnt remotely close doesnt matter to the claendar team then dont show it"; and: "if im seeing liverpools calendar then the palmeiras game isnt an interesting event so it shouldnt appear there in that way".
- In a team's calendar and list: an event tag is shown only if the team plays in that event's competition (FIFA dates: only if the team's leagues stop for them or it is a national team). Liverpool never gets a Brasileirão tag.
- League-wide pages and the Slate keep every event of the competitions they show. A tag's text is never cut with "…": if it does not fit, it goes on its own line.
**Tests:** unit: the event filter for an English club, a Brazilian club and a national team; e2e: Liverpool's December has no Brasileirão tag.
