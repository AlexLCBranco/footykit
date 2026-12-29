# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

From the owner's batch of 2026-12-28 (Claude chat).

### FK-149 — Cup brackets handed to the gauntlet
**In short:** Nothing changes on screen here: footykit gives the gauntlet each cup's knockout bracket, so its Bracket widget can show it.
**Batch:** A
**Why (owner, 2026-12-28, on playable brackets in the gauntlet):** "soccer with the cups" (gauntlet GT-155 waits for this).
**What:** For every competition whose knockout rounds footykit already draws (the Champions League, the Libertadores, the domestic cups and the World Cup where it has them), one function, shared with the gauntlet the way the football Slate is, that gives the bracket as plain data: the rounds in order with their names, each tie with both sides, the legs played with scores, the aggregate and who went through, and the ties not drawn yet as empty places. It reads the data the app already has: no new source, no new request. A competition with no knockout round gives none.
**Tests:** unit: the bracket of a two-legged cup and of a one-game cup from fixtures; a round not drawn yet.
**Estimate:** build ~45 min · suite ~10 min

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

From CalendarKit (note 8): "we made a lot of changes to calendarkit so lets go through stuff that should be translated to footykit". Claude chat listed what CalendarKit shipped since 2026-12-15 that footykit does not have; he took all of it ("fine with everything except 6", then, after a drawing of 6, "build it if it sucks we change it back imma save a few screenshots to compare"). For FK-152 to FK-161: the model is the CalendarKit item named in each (read its code on that repo's `main`, private build), with football's own data and words. Whatever footykit already has is skipped and named in the report.

### FK-150 — League table: rank it by home, away or half
**In short:** In a league's Home / Away table, a click on "Home" or "Away" re-orders the whole table by that record and renumbers the places.
**Batch:** B
**Why (owner, 2026-12-29, note 13, picture of the Premier League's Home / Away table in overall order):** "there should be a system here where i get the dynamic standing for away games the standing placements should change if i select something here the standing have to be insnaely dynamic like that".
**What:**
1. Where: the "Home / Away" and "vs top / bottom half" sets of a league's table (`src/components/LeagueTablePage.tsx`, `src/data/leagueSplits.ts`). Today both list the teams in the overall order.
2. A click on a group's heading ("Home", "Away", "vs top half", "vs bottom half") ranks the table by that record: points, then the league's own tie-breakers on that record's numbers. The heading is marked as the one ranked by; a click on it again goes back to the overall order.
3. While ranked: the "#" column is the place in that ranking, with ▲▼ and a number beside it saying how far that is from the team's overall place ("▲6"). The zone bars (Champions League, relegation) are not drawn, since they belong to the real table; a line over the table says "Ranked by away games. Click Away again for the real table."
4. It follows everything the table already follows: the "after N rounds" stepper, lit rows (FK-147), the edition picker.
5. The ranking picked is in the address, so ← → and a reload keep it.
**Tests:** unit: the order and the ▲▼ for home, away and each half, with a tie. e2e: click Away, the first row and its "#" change; click again, the real table is back; the stepper re-ranks it.
**Estimate:** build ~60 min · suite ~10 min

### FK-151 — League table squares: the opponent's place
**In short:** Each last-5 and next-3 square in a league's table says the opponent's place after its name, like "BRE 7th".
**Batch:** B
**Why (owner, 2026-12-29, note 22, picture of the two-line squares: "H BRE" over "1-1", "A FUL" over "Dec 30"):** "what would look like if these cells had the teams placement in the standings im fine with making each cell bigger to make it work imma need visuals now that i think about it the page has to still show the full standings without scrolling down so not that much bigger maybe 2 collums for a better view makes sense here lets talk it out". Three looks were drawn on the real two-line square (place small in the empty corner, a badge on the corner, the place after the code); he picked the third: "now im feeling 3".
**What:**
1. Where: `Square` of the league table (`.fk-lt-squares`). The square keeps its two lines. The first becomes the code and the place: "BRE 7th", the place in lighter, smaller type than the code. The second line (score or date) and the H / A letter do not change.
2. Each square is about 12px wider so nothing is cut; rows keep their height, and the table stays one column.
3. The place is the opponent's place in this league's table as the page shows it (so it follows the "after N rounds" stepper).
4. The page must still show all the teams with no scrolling at the owner's size (about 1900 x 870), beside the next-games and top-scorers panel. If the wider table does not fit beside it, do not shrink or drop anything: build it, say so in the report with a picture, and leave the choice to him.
5. The other tables that use these squares get the same.
**Chosen in Claude chat, not yet confirmed by the owner:** the place shown is the opponent's place in the table on screen, not its place on the day of that match.
**Tests:** unit: the place for a played and an unplayed match, and with the stepper. e2e @size: 20 rows on screen with the side panel, no scrollbar, no square cut.
**Estimate:** build ~40 min · suite ~10 min

### FK-152 — Share: one button for a link or a picture
**In short:** A "Share" button gives a link to, or a picture of, exactly what is on screen.
**Batch:** C
**Why (owner, 2026-12-29, note 8):** from CalendarKit; model CK-103.
**What:** As CK-103, on every page of footykit: the link opens the same page, day, club, competition and view; the picture is what is on screen without the menus. The pages' own copy buttons stay.
**Tests:** unit: the link for a Slate day, a club's calendar and a league table. e2e: the link reopens the same view; the picture is copied.
**Estimate:** build ~60 min · suite ~10 min

### FK-153 — Right-click works everywhere
**In short:** A right-click on any match, club or competition opens a small menu of what can be done with it.
**Batch:** C
**Why (owner, 2026-12-29, note 8):** from CalendarKit; model CK-167.
**What:** As CK-167: on a match (open it, its competition, each club's schedule, copy, the links the "…" button has), on a club (calendar, list, compare), on a competition (its page, its table). Text boxes and links keep the browser's own menu.
**Tests:** e2e: the menu on a Slate card, on a table row and on a calendar cell; one item of each works.
**Estimate:** build ~60 min · suite ~10 min

### FK-154 — Top bar: "Options" and "Key" in words, notes export and import in Options
**In short:** The top bar says "Options" and "Key" in words, and exporting or importing the notes is inside Options.
**Batch:** C
**Why (owner, 2026-12-29, note 8):** from CalendarKit; models CK-132 and CK-134.
**What:** As CK-132: the two buttons with words, the time zone and the data's time on a bottom line. As CK-134: Options has "Export notes" and "Import notes" for the Slate's notes (footykit has neither today), in CalendarKit's file format for notes so one tool reads both.
**Tests:** e2e: both buttons by their words; export then import brings a note back.
**Estimate:** build ~50 min · suite ~10 min

### FK-155 — Notes page, and a note mark on every match that has one
**In short:** A "Notes" page lists every match he wrote on, and a small mark shows on a match with a note wherever that match appears.
**Batch:** D
**Why (owner, 2026-12-29, note 8):** from CalendarKit; models CK-107, CK-106 and CK-142.
**What:** As CK-107 and CK-142: one list of every match with a note, newest first, filters at the left (competition, club, which of the three note spaces), a line when there are none, a click opens that match's day. As CK-106: the mark on Slate cards with notes hidden, calendar cells, table squares, list rows and the Grid; its hover shows the note.
**Tests:** unit: the list and its filters. e2e: write a note on the Slate, find it on the Notes page and see the mark on the club's calendar.
**Estimate:** build ~75 min · suite ~10 min

### FK-156 — Slate: a note for the whole day
**In short:** The Slate gets one note box for the day as a whole, beside the matches' own.
**Batch:** D
**Why (owner, 2026-12-29, note 8):** from CalendarKit; model CK-182.
**What:** As CK-182: one box per day, saved with the notes, shown with them and hidden with them, in the Notes page (FK-155) and in the export (FK-154).
**Tests:** e2e: a day's note stays on that day only and is back after a reload.
**Estimate:** build ~30 min · suite ~10 min

### FK-157 — Slate: each match its own card with a time rail
**In short:** On the Slate page each match becomes a separate, bigger card with its kick-off time on a rail at the left, three across.
**Batch:** E
**Why (owner, 2026-12-29, note 8):** from CalendarKit; models CK-139, CK-140 and CK-184. Claude chat warned that a full football Saturday has far more matches than an NBA night, so this means more scrolling; he saw a drawing and said: "build it if it sucks we change it back imma save a few screenshots to compare".
**What:**
1. As CK-139: on the Slate page each match is a separate rounded card, the time on a rail at the left, names, places and chips a step bigger, the note box beside the rail. As CK-140: three columns, two with notes showing. As CK-184: a free cell in the last row is put to use.
2. Everything a card shows today stays on it.
3. The gauntlet's football Slate and copied pictures keep today's tight grid.
4. Going back must be cheap: the tight grid's code stays, and which of the two the Slate page draws is one switch in the code. The report says where it is.
**Tests:** e2e @size: three columns at the owner's size, two with notes; a card has everything the old one had; the gauntlet's Slate is unchanged.
**Estimate:** build ~90 min · suite ~10 min

### FK-158 — Hover a club's name: its matches around this one
**In short:** Pointing at a club's name shows its few matches before and after this one, in every competition.
**Batch:** F
**Why (owner, 2026-12-29, note 8):** from CalendarKit; model CK-170.
**What:** As CK-170, wherever a club's name is a link: the matches around this one as squares with competition colour, home or away, score or date, this match marked. In windows (weekend, midweek), since tiredness is counted in windows here. A click on a square opens that match's day.
**Tests:** unit: the matches around one, across two competitions. e2e: the pop-up on a Slate card's club.
**Estimate:** build ~45 min · suite ~10 min

### FK-159 — Club calendar: "↗" on every match, and a day's number opens that day
**In short:** In a club's calendar every match cell gets its "↗" link, and a click on a day's number opens that day's list of every match.
**Batch:** F
**Why (owner, 2026-12-29, note 8):** from CalendarKit; models CK-149 and CK-166.
**What:** As CK-149: the "↗" opens the match where footykit's match links go. As CK-166: the day's number opens the Slate of that day.
**Tests:** e2e: both clicks from a club's month.
**Estimate:** build ~30 min · suite ~10 min

### FK-160 — The Grid: CalendarKit's fixes
**In short:** The Leagues Grid gets what CalendarKit's Grid got since: every second row a shade lighter, dragging sideways to move the days, and its eight fixes.
**Batch:** F
**Why (owner, 2026-12-29, note 8):** from CalendarKit; models CK-180, CK-181 and CK-197. footykit's Grid (FK-145) was made from CalendarKit's as it was on 2026-12-25.
**What:** As CK-180 and CK-181. Of CK-197's eight fixes, each one that applies to footykit's Grid; one that does not apply (an NBA-only mark) is named in the report. The ideas of I-22 (a colour per competition, improving the grid) are not part of this.
**Tests:** e2e: the shaded rows, a drag that moves one day, and one test per fix taken.
**Estimate:** build ~60 min · suite ~10 min

### FK-161 — "Spots": who is rested and who plays twice this week
**In short:** A "Spots" line over the Slate and a Spots page say which of the day's clubs are rested, on their second match of the week, or on a long trip.
**Batch:** G
**Why (owner, 2026-12-29, note 8):** from CalendarKit; models CK-100, CK-140 (the one line over the Slate) and CK-141. Claude chat said this one is not a copy: it has to be made for football.
**What:**
1. Football's own rules, counted in windows (weekend Fri to Mon, midweek Tue to Thu), never in days or hours: "2nd match this week" (played in the window before this one), "free week before", "cup in the next window", and a long trip where footykit's map knows the distance.
2. As CK-140: the day's spots as one line over the Slate; a click opens the Spots page on those clubs. As CK-141: the page, full width, a match's two clubs in one card.
3. Every rule is explained on the page in words a 5-year-old reads, with a real club as the example.
**Tests:** unit: each rule from fixture schedules. e2e: the line over the Slate and the page it opens.
**Estimate:** build ~120 min · suite ~10 min

### FK-162 — Injury news, where a free source has it
**In short:** A club's page and its Slate cards say who is out or doubtful, with when that was last checked, for the leagues a free source covers.
**Batch:** H
**Why (owner, 2026-12-29, note 9):** "can we put injury news on footykit smehow even with delay". From I-2 (its injuries half; suspensions stay there). Said in Claude chat, from memory and not checked that day: the official Fantasy Premier League feed is free and carries injury news per player, so the Premier League is likely; no free source is known for the other leagues.
**What:**
1. First, find out, and write what was found in the report: for each league footykit has, whether a free source with no key gives who is out (first tries: the Fantasy Premier League's public feed for the Premier League; ESPN's team and match data, already used, for the others). A source that turns scripts away is not used and not worked around.
2. For the leagues that have one: read with the snapshot job, never from the browser to a new site; a club's page lists who is out or doubtful, with the reason and expected return when the source says them, and "checked 3 h ago". A Slate card gets a small "3 out" chip per club, the list in its hover.
3. A delay is fine: the time checked is always shown, so old news is seen as old.
4. A league with no source shows nothing, never a guess. If no league has one, build nothing and leave this item with a `Blocked:` line saying what was tried.
**Tests:** unit: the list from a fixture answer; a league with no source. e2e (fixture data): the chip and its hover on a Slate card, the list on a club's page.
**Estimate:** build ~120 min · suite ~10 min
