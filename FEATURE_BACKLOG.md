# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-134 — The round next to the competition's name
**In short:** Where a match shows its competition, it also says the round: "Premier League · R17", "Champions League · League phase R6", "Coupe de France · Round of 32", "Copa do Brasil · Semi-final, game 1".
**Batch:** M
**Answered (2026-12-18):** the Slate cards (and the Slate widget package, the same card) show no competition name, only its 20 px icon in the card's 68 px left strip (time, then chips on two lines, the rest cut off), so there is no name for the round to sit beside and no room for "Semi-final, game 1". On the cards, should the round (a) not show (the icon's hover already names it: "Copa do Brasil · Semi-final, 1st leg"), (b) show in its short form ("SF 1", "R17", "LP R6") as a chip right after the icon, where it may push the other chips (H2H, derby, N) to the strip's hidden third line, or (c) something else? The Today list and club List rows are clear. → show whatever u can that doesnt change the full slate cards size
**What:** from the owner 2026-12-17, with a screenshot of a list of matches (time, competition logo, competition name: Premier League, Serie A, LaLiga, Bundesliga, Coupe de France): "gimme the round for the game if its a domestic league and the round like group stage round 2 or semi final game 1 or something if its a cup BUT PAY ATTENTION TO THE ALIGNMENT MAN". The round is already known (FK-104's hover names it); this puts it on the row.
- Leagues: "R17" after the name, in a quieter colour. Cups: the stage in plain words and, where a tie has two games, which one ("Semi-final, game 1"); group or league phases: "Group B R2", "League phase R6". A match with no round in the data shows the name alone, never a guess.
- Alignment is the point: in every list the competition names start at the same x as today and the rounds sit in their own column, starting at the same x on every row (width set by the longest round text that day), so a long cup stage never pushes a row's other columns. Nothing is cut with "…": if the row cannot hold it at 1366 px, the short forms are used for that whole list ("SF 1", "R32", "LP R6", "Gr B R2") with the full text on hover.
- Everywhere a match row shows the competition's name: the Today list, the Slate cards and the Slate widget package (the gauntlet gets it with the next package bump), club List rows. Calendar cells keep what they have.
- The name stays clickable to the competition's page (FK-110); the round is part of the same link.
**Tests:** unit: the text and the short form for a league round, a cup stage with one game, a two-game tie's first and second game, a group stage, a league phase, no round. e2e on a fixed day with five leagues and a cup: every row's round starts at the same x (1 px tolerance) and so does every competition name; no row is taller than before; no ellipsis; at 1366 px the list has no sideways scroll.

### FK-136 — The Europa League is a full competition, like the Champions League
**In short:** The Europa League gets its own page (the league-phase table, the knockout bracket, the rules), its place in the menu and in the line of leagues, and its marks on match cards open that page.
**Batch:** N

From the owner, 2026-12-18: "conference league and europa league should be regulars on footykit". Read in Claude chat as: they stop being "other" competitions and get what the Champions League has. Today (`src/data/compPage.ts`): "Others (the Intercontinental Cup, the Europa League, state championships, super cups) have none [no page]: their marks stay plain"; their matches are already loaded (`uefa.europa`, `uefa.europa.conf` in `src/data/trailing.ts`).

What to build, for `uefa.europa`: everything the Champions League has today, from the same code made to work for more than one competition, not a copy: its page (league-phase table with what each place means, the knockout bracket once it is drawn, the Rules box of FK-128), its entry wherever the Champions League has one (menu, Cups / League view, a Slate of its own as in FK-95, the line of leagues of FK-120, big days, what-if where the Champions League has it), the round next to its name (FK-134), and its marks on cards and in the gauntlet Slate kit open its page (`hasCompPage`, `compPageUrl`).
- The format and what each place means are read from the data source and the competition's own rules, never typed from memory. Where the source lacks something the Champions League page shows, that part is left out and the page says so in plain words; say it in the report too.
- History: `src/data/pastSeries.ts` says there is no free past data for the Europa League. Then no history part, and no invented one.
- The Champions League page must look and work exactly as before.

Tests (automatic): the page opens from the menu and from a card's mark; the table shows every team of the league phase with its place meaning; a knockout tie shows once drawn; Rules opens; the line of leagues shows it only on days it plays; the Champions League's own tests still pass unchanged.
**Estimate:** build ~45–70 min · suite ~6 min

### FK-137 — The Conference League is a full competition too
**In short:** The Conference League gets the same as the Europa League in FK-136: its own page with table, bracket and rules, its place in the menu and the line of leagues, and marks that open the page.
**Batch:** N

From the owner, 2026-12-18 (same sentence as FK-136). For `uefa.europa.conf`, exactly FK-136's list, built on FK-136's code. Its league phase has a different number of games per team than the other two: read it from the data, never assume the Champions League's. Same rule for anything the source lacks (left out, said plainly) and for history (only if free past data exists; else none).

Tests (automatic): the same set as FK-136, for the Conference League; a team's games-played total in the table matches the data.
**Estimate:** build ~20–30 min · suite ~6 min
