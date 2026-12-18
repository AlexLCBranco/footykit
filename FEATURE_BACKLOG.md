# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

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
