# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-120 — The line of leagues shows only leagues that play that day
**In short:** The line with the leagues lists only the leagues that have a game on the day you are looking at.
**Batch:** G
From the owner, 2026-12-13: "this line withh the leagues should only display the leagues that have a game that day". **Answered (2026-12-13):** which line is it? → the Slate's line of tabs: "All matches · ★ My Slate · Premier League · LaLiga · Serie A · Bundesliga · Ligue 1 · Brasileirão · Champions League · Libertadores · Sudamericana · Copa do Brasil · FA Cup · EFL Cup · Copa del Rey · Coppa Italia · DFB-Pokal · Coupe de France" (picture sent).
- A league or cup with no game on the shown day is left out of the line (not greyed); the rest keep their usual order. "All matches" and "★ My Slate" always stay. Change day → the line changes. If the open tab's league has no game on the new day, go to "All matches".
- Same line wherever the Slate shows it (the site and the gauntlet widget).
**Tests:** e2e: a day with games in 2 leagues shows exactly those 2; change day → the line changes.

### FK-122 — The "…" buttons of the NBA Slate on the football Slate
**In short:** The football Slate gets the same "…" button with extra actions that the NBA Slate has.
**Batch:** G
From the owner, 2026-12-13: "imma need that ... extra buttons that the calendarkit slate has for the football slate too".
- Read calendarkit's Slate "…" menu in its repo (GitHub main) and bring every entry that makes sense for football, in the same order, same look, same place. The report lists any entry left out and why.
- Works the same in the gauntlet widget.
**Tests:** e2e: the "…" opens; one test per entry brought over.

### FK-124 — The little squares of last and next games are clickable
**In short:** Clicking one of the small last-games / next-games squares opens that game, on the Slate and everywhere else in FootyKit.
**Batch:** G
From the owner, 2026-12-13 (picture: rows of squares with results 0-3, 1-2, 2-1 and empty next games): "these games supposed to be clickable in the slate and on footykit".
- Every square (played or still to play) is a link to that game, by the same rule as every other game click in the app (FK-91). Also in the Slate widget in gauntlet. The hover popup stays.
**Tests:** e2e: a played and a future square each have the game's link, on the Slate and on one other page that shows squares.

### FK-127 — Slate card: bigger eyes, starting a little above the note
**In short:** The eyes mark on a football Slate card is a little bigger and sits a little higher, like on the NBA Slate.
**Batch:** G
From the owner, 2026-12-13. Same change as calendarkit CK-72, in this repo's copy (`src/slate/MarksSpot.tsx`): about 24px, top edge a few pixels above the note box's top, card height unchanged.
**Tests:** e2e: as CK-72.

### FK-121 — Top scorers and assist leaders next to each league table
**In short:** Next to a league's table, in the empty space, you see who has the most goals and the most assists.
**Batch:** H
From the owner, 2026-12-13: "can we put goal leaders and assist leaders next to each team standing on that dead space in the standings tabs ... next to the actual standings table" (he wrote "calendarkits" and confirmed the same day that he meant footykit).
- First, check whether the source the app already uses (ESPN's free feed) gives goal and assist leaders for each league the app has. Never invent a number. If a league has goals but no assists, show goals only for it; if it has neither, show nothing there and say which leagues in the report.
- Right of the table, two short lists: "Goals" and "Assists", top 10 each: player, club logo, number. Clicking a club logo goes to the club. The table itself does not get narrower or move.
- Refreshed with the table's own refresh, no extra live requests (Vercel budget).
**Tests:** unit: parsing on a saved real answer; e2e: the two lists show for a league that has them and the table's width is unchanged.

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
