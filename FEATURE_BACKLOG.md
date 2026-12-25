# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-146 — Focus: Europe or South America
**In short:** A switch in the top bar, "All · Europe · South America", narrows the whole site to one continent's leagues, cups and clubs.
**Batch:** B
**Why (owner, 2026-12-24):** "i should have a way of focusing on the european calendar or on the south american calendar on footykit".
**Read in the code (Claude chat):** nothing filters by continent. The Slate's row of competitions, Matches › Today, the Clubs list and the league and cup boxes always carry both; only the travel map is drawn per continent (`src/map/`).
**What:**
1. In the top bar, one three-way switch: All · Europe · South America. Kept after a reload; a step of ← →.
2. With a focus chosen, only that continent's competitions and clubs are drawn in: the Slate (All matches, its row of leagues, My Slate), Matches › Today and Clubs, the league and cup boxes of Tables and Leagues, the big-day labels (FK-126) and the search box's first suggestions.
3. Which side a competition is on is written once in `config/competitions.ts` beside each one (Europe: the five leagues, their cups, UEFA's three; South America: the Brasileirão, the Copa do Brasil, the state leagues if the app has them, the Libertadores and the Sul-Americana). A competition of both (the World Cup, the Club World Cup, the Intercontinental Cup) shows in both.
4. Nothing is lost quietly: where a list is shorter because of the focus, a small grey "+ 6 in South America" at its end; a click on it turns the focus off.
5. Opening something of the other side on purpose (a search result, a link from bettracker or the whiteboard) shows it and leaves the switch where it was.

Claude chat's choices, not the owner's words: a top-bar switch rather than two separate sites or tabs; the "+ 6" line. Say so in the report.
**Tests:** unit: every competition in the config has a side; the three settings on a day with both continents. e2e: choose Europe: the Slate has no Brasileirão match and shows "+ n in South America"; reload, still Europe; ← goes back to All; a Brasileirão link from outside still opens.
**Estimate:** build ~60 min · suite ~5 min

### FK-147 — League table: click rows to light them up, several at once
**In short:** A click on a team's row in a league table lights it up and keeps it lit; click more rows to follow several teams at once, with a small box on how they stand against each other.
**Batch:** C
**Why (owner, 2026-12-24, on the Premier League table):** "i should be able to click teams here just to select the row and have them highlighted could be multiple at once theres a lot of branches here maybe opens a box of stuff idk".
**Read in the code (Claude chat):** `LeagueTablePage.tsx`: a row has links only (the team's name opens its calendar, a square its match). One team can arrive marked from a place link (FK-123); nothing is chosen by a click, and only the Champions League page has a box that follows a team (FK-88, on hover).
**What:**
1. A click on a row, anywhere that is not one of its links, lights the whole row (a clear band and a bar at its left edge, not a zone's colour). Another click on it turns it off. Any number of rows.
2. The lit rows stay lit while the round changes (◀ ▶), while the columns change (Main, Home / Away, vs top / bottom half) and in the Relegation page; they are in the address, so a reload and ← → keep them.
3. "Clear" appears by the table's title with the count ("3 picked · Clear"); Esc does the same.
4. With two or more lit, a box by the table (in the room at its right at 1900 wide; under it when there is none): the picked teams as a small table of their own, points and the gap between each pair, then the matches between them: played ones with scores, the ones to come with dates. One lit team: its next five games with each opponent's place.
5. FK-123's marked team is the same thing: it arrives as one lit row.
6. All six leagues. The Champions League table keeps its own box (FK-107) and is not touched.

Claude chat's proposal, not the owner's words: what the box holds ("maybe opens a box of stuff idk"). Say so in the report so he can change it after seeing it.
**Tests:** unit: the matches between three picked teams, played and to come; the gaps. e2e: click three rows, all lit and the box lists their meetings; ▶ a round, still lit; reload, still lit; a click on a team's name still opens its calendar and lights nothing; Esc clears.
**Estimate:** build ~60 min · suite ~5 min
