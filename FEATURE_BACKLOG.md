# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready


### FK-100 — Team logos without the light disc, and bigger
**In short:** Every team logo on the site sits straight on the dark background, with no white or grey disc behind it, and is drawn bigger in the room the disc took.
**Batch:** A

From the owner, 2026-12-09: "take away the fucking white background on team logos everywhere and use the space to make the actual logos bigger".
- Today `TeamLogo` (`Bits.tsx`) draws every logo on a light disc (`#f1f3f6` in `footy.css` and `ucl.css`). Remove the disc everywhere: Today list, every Slate and the Slate kit (so the whiteboard follows), form squares, calendars, league tables, the Champions League table and its match boxes, cups, brackets, History, pickers, pop-ups.
- The logo grows to fill the box the disc had (the box itself does not grow, so no row or card changes size).
- Dark crests must stay readable on the dark theme: do it the way calendarkit did (CK-41, a hairline light outline round the logo's own shape). If a crest is still unreadable, list those clubs in the report instead of bringing a disc back.
- A team with no logo file keeps a plain placeholder.
- Copied images: same as on screen (no disc).
- Tests: no logo anywhere has a light background; screenshots of the Today list, a Slate and the Champions League table.

### FK-101 — Matches read home team × away team
**In short:** Every football match on the site reads home team on the left, "×", away team on the right, instead of away @ home.
**Batch:** A

From the owner, 2026-12-09: "slates for soccer have to be on the home team x away team pattern". Today rows read `AWAY 2 @ 1 HOME` (`DayList.tsx`, the Slate cards, calendar cells).
- Everywhere a match is written as two teams: Today list, every Slate (all matches, a league's, a cup's, My Slate), the Slate kit, club List rows, calendar cells, pop-ups: home first, then "×", then away. Scores stay beside the "×" (`VIL 4 × 2 SAB`).
- A match on neutral ground keeps the order the competition gives and says "neutral" where the stadium is shown.
- Views built round one club (a club's calendar, form squares, the Champions League table boxes) keep saying home or away for that club; their marker is FK-103.
- The NBA cards on the whiteboard's NBA + Football Slate are not touched (NBA stays away @ home).
- Tests: on a day's list and Slate the home club is always on the left; a played match shows the home score on the left.

### FK-102 — Streak and last 5 for every team, so every row has the same shape
**In short:** Every team in every match row and Slate card shows its streak and its last 5 results, not only the clubs you follow, so the two sides of a match always look the same.
**Batch:** A

From the owner, 2026-12-09: "theres no excuse for the games being assymetrical" and "i need the winning streaks and past 5 game records for every team displayed on footykit that will fix the assymetry". Today only followed clubs get the streak (FK-50) and form, so a row like Sabah × Villarreal has them on one side only.
- Every team of every match shown gets the streak (W / D / L, same rule and pop-up as FK-50) and its last 5, in the same slots on both sides, mirrored round the "×" (FK-101).
- The slots have a fixed width on both sides whether or not there is data, so the "×" of every row sits in one straight column.
- Owner, 2026-12-09: "that means getting information from all involved teams NEVER MAKE SHIT UP". The results of every team shown are fetched from the data source, the clubs that are not followed and the ones outside the six leagues included (all competitions, like FK-50).
- Never invent, estimate or fill in a result. A team whose results the source really does not give shows five empty grey squares and no streak (the hover says "no results from the source"), never a collapsed side and never a guessed one; the report lists those clubs by name.
- No new request per page view: the extra clubs' results go into the built snapshot (Vercel budget).
- Tests: on a day with a followed club against a club that is not followed, both sides have the same width and both show five squares.

### FK-103 — Home and away marker on the game squares: a new look
**In short:** The small "vs" and "@" on the last / next games squares get a new design; two looks are on a switch so you can pick one by using them.
**Batch:** B
**Answered (2026-12-09):** Which look (mock-ups shown in chat, 2026-12-09)? A = a house or a plane in the square's corner. B = home squares are square, away squares are round. C = away squares sit lower, with a dashed edge. D = a small "H" or "A" in the corner. E = wider squares that read home × away ("PAL × COR"), so the order tells it. → "a or d im leaning d for now": build A and D on the switch, D first.

From the owner, 2026-12-09: "i think that the @ and the vs deserve a new design"; then "imma also need some design options very important feature". The two-look switch below is replaced by the look he picks. (the form squares: "vs COR 1-1", "@ GRE 2-1", "vs FIC").
- The words "vs" and "@" beside each square go away. A "Home/away:" switch on the Slate's top line picks between two looks to compare (like FK-93's switch):
  - "D · Letter" (the default): a small "H" (home) or "A" (away) in the square's top-left corner.
  - "A · Icon": a tiny house (home) or plane (away) in the same corner.
- Same marker on the Champions League table's match boxes (FK-96) and everywhere else these squares are drawn, the Slate kit included.
- The hover still says "home" or "away" in words.
- Once the owner picks, the other look and the switch are removed (a later item).
- Tests: a home and an away square differ in both looks; no "vs" / "@" text is left beside a square.

### FK-104 — Hovering a competition does not open its table
**In short:** Pointing at a match's competition icon or name no longer pops up the standings; it only says the competition and the round.
**Batch:** B

From the owner, 2026-12-09: "the hover over a legue in the gauntlet and on the regular websites shouldnt give me the standings". Today `CompPopup` (FK-82) shows the table the match counts in.
- The pop-up keeps its first line only (competition, round or stage, what a click does). No table.
- A knockout tie keeps its small tie box (both legs, who is through): it is not a table.
- The click is unchanged (it opens the competition's page).
- Same in the Slate kit, so the whiteboard's football Slates follow without a gauntlet change. (calendarkit's side is CK-51.)
- Tests: hovering a league match's competition icon shows no table rows.

### FK-105 — Stakes tags go away once the competition is over
**In short:** When a league or cup has finished, tags like "Top 4" no longer show beside its teams on cards and rows.
**Batch:** B

From the owner, 2026-12-09: "once a competition ends theres no point in showing this top 4 thing here" (Palmeiras, 2nd, "Top 4", after the Brasileirão ended).
- A competition is over when its last match of the edition is played. From then on none of its stakes tags (FK-79: Champions, Top 4, Safe, Relegated, No top 5 ...) is drawn on Slate cards, list rows or the kit.
- The final table and History keep showing who finished where.
- Tags of competitions still running are untouched.
- Tests: with a finished league in the test data, its teams carry no stakes tag on a Slate card; a running league's still do.

### FK-106 — The two-row menu: main sections on top, their parts under them, Slate always there
**In short:** The header becomes two tidy rows, the main sections (Slate, Matches, Tables, Tools) on top and the open section's parts under them, at the same height as today, so the Slate is one click away from every page.
**Batch:** C
**Answered (2026-12-09):** Which menu layout? → A two-row header shaped like Sofascore's (owner's screenshot: "i think this should be the baseline so no left side menus"), mocked in chat for footykit and calendarkit; "that looks better than the current design"; and, once told it is the same 92 px as today's header, "if its the same size then im cool with it".

From the owner, 2026-12-09: "the slate has to be like a main menu tab at all times on calendarkit and footykit"; "there should be a main section and sub sections on the main menu not every tab put side by side on a straight line". Today the header is 92 px: a row with back / forward, the trail and Go anywhere, and a row with Today / All matches / Clubs / Leagues / Cups / Tools plus the page's controls. calendarkit's side is CK-48: the two headers must look like one site's.
- Same height as today: the pinned header stays 92 px on a full-size window (top row 36 px, second row 38 px). Not one pixel taller, and nothing under it (FK-75 / CK-33 still hold). A test pins the height.
- Top row: back / forward arrows and the app's name at the left; the main sections in the middle (the open one lit); the search at the right.
- Second row: the open section's sub-sections at the left (the open one lit); that page's own controls at the right (dates, views, switches), as today.
- The "you are here" trail goes: the lit section and lit sub-section say where you are. Every jump the trail's menus gave must still be one click away in the two rows.
- No menu down the left side. No section hidden behind a hover: every main section is always on screen.
- Old addresses, back / forward, page titles and Go anywhere keep working.
- Main sections and their parts, as mocked (the grouping is Claude's proposal from the mock-up, the owner did not object; names are easy to change later):
  - Slate: All matches · ★ My Slate · each league · each cup (the ones that do not fit go in "More").
  - Matches: Today · Clubs (a picked club shows as the lit part, with its logo and an × to leave it).
  - Tables: each league · each cup (Champions League, Libertadores ... and the World Cup), "More" for the rest; the page's Table / Slate / History / Relegation buttons sit at the right of the row.
  - Tools: the tools there are today.
- The "All matches" menu entry (FK-95) and the "My Slate" button beside it become parts of Slate.
- Tests: the header is 92 px on every page; from a club page, a league table and Tools one click on "Slate" opens a Slate; every page reachable from the old header is reachable from the new one in at most two clicks.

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
