# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-109 — Game squares: clubs footykit doesn't follow get a real badge, never spilled letters
**In short:** The 5 game squares of a team like Toluca show each opponent's badge like everyone else's, instead of three letters spilling out of the square.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of Palmeiras × Toluca (Intercontinental Cup, Doha, 14:00): "the 5 squares
is glitched for teams that aint a regular on footykit". In the screenshot Toluca's five squares show letters ("PAC",
"ATS", "ATS", "CAZ", "CAZ") where the opponent's badge should be; the letters are wider than the square, are cut by its
edge and sit on top of the score. Palmeiras' squares on the same card show badges and look right.
- An opponent with no badge in footykit's own data gets its badge from the same place FK-102 reads these clubs'
  results from (ESPN), with the white background removed as everywhere (FK-100).
- Only when no badge exists at all: the club's short name, sized to fit inside the square, never over the score and
  never cut. The hover still says the full name, the score and the competition.
- Same squares everywhere they are drawn (Slate, My Slate, tables, cup pages, History, World Cup, the kit the gauntlet
  uses).
- Never invent a badge or a result (owner's rule): no source, then the short name.
**Tests:** unit for the badge lookup and the fallback; e2e with a fixture match of a followed club against one that is
not followed: every square holds a badge or a name that fits (no child wider than its square).

### FK-110 — Slate: the competition's name is a link to its page
**In short:** Click a competition's name or icon on the Slate and its league or cup page opens.
**Batch:** A
From the owner, 2026-12-10: "the competition name in the slate should be clickable and direct me to that league/cup
page". Seen in his screenshots: the "LaLiga" in the Slate's top line ("SLATE · 09-12 · LaLiga") and the competition
mark on a card (the "FIC" tag and the small competition icon beside the time).
- Each of those opens that competition's own page (the league's table page, the cup's page), the same page its menu
  entry opens. On the all-matches Slate and My Slate the card's competition mark is the link.
- It looks clickable (pointer, a soft highlight on hover). The hover on a competition stays as FK-104 left it (no
  table pops up).
- A competition with no page of its own in footykit (a one-off like the Intercontinental Cup, if it has none): the
  mark stays plain, no dead link.
- Same in the kit the gauntlet uses: there the click opens the page in a new tab, as team names do.
**Tests:** e2e: click the top line's name on a league Slate and a cup Slate, click a card's mark on the all-matches
Slate; a competition without a page has no link.

### FK-111 — The day picker moves to a better place
**In short:** The arrows, the day, the calendar box and "Today" leave the far right corner of the menu and sit where you look when you change the day.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of the LaLiga Slate (the day controls at the far right end of the second
menu row, after Table / Relegation / Calendar / Slate / Simulator / History): "the date picker is poorly placed gimme
some options".
**Answered (2026-12-10):** which place? → "i think B", after seeing A and B drawn in chat. B as drawn: the day picker (‹ day ›, the calendar box, Today) leaves the far right of the menu and sits at the left end of the "Notes · Switch all" row, the row right under the menu and right above the Slate's top line; the Notes controls follow it on the same row. On pages with a day but no Notes row (Today, all matches without notes), it sits at the left of the first row under the menu, in the same spot.
- Whatever is picked: the header keeps its 92 px (FK-106), nothing drops under the header line, and the same place is
  used on every page that has a day (Slate, My Slate, all matches, Today).
- calendarkit should get the same place afterwards (the two apps look the same): say so in the report, it needs its
  own CK item.

### FK-112 — Libertadores and Sudamericana simulator (qualifying rounds + groups), to try on the 2026 edition
**In short:** A what-if simulator for the Libertadores and Sudamericana, from the qualifying rounds through the groups, opened on the 2026 edition so the mode can be tried now.
**Batch:** B
From I-8
From the owner, 2026-12-10: "footykit i-8 can we get like a simu groups mode situation just to test the mode out i know
there are qualifiers too so idk". I-8 waited for the 2027 draw because every 2026 group match is played.
- A "Simulator" part on the Libertadores and the Sudamericana pages, built from the same pieces as the Champions League
  and league what-ifs (`WhatIfPage`, `CupSim`): click a result for each group match, the group tables move at once, and
  the knockout places it leads to are on screen at the same time as the tables (owner's rule for every simulator).
- It opens on the 2026 groups with the real results filled in. A "Clear every result" button empties them so the whole
  group stage can be played again by hand; "Back to the real results" undoes that. A line on top says in plain words
  that this is the 2026 edition, used to try the mode.
- Each competition's own rules in words a 5-year-old reads (who goes through, what the third place gets, the
  tie-breakers in order), with an example from a real 2026 group. Take the rules from the competition's own
  regulations; if a rule cannot be confirmed, say so in the report and do not guess.
- Saved scenarios work as in the other simulators.
- **Answered (2026-12-10):** are the qualifying rounds before the groups part of it? → "qualifiers are important for the
  sim". So the simulator starts at the first qualifying round, not at the groups: each two-leg tie of each round is on
  screen with its real 2026 scores, a click changes a leg's result, the winner moves on by the competition's own rule
  (in words a 5-year-old reads, with a real 2026 tie as the example), and whoever comes through takes its real place in
  the groups, so the group tables and the knockout places follow. "Clear every result" also empties the qualifying
  rounds. Where a loser drops into the other competition (if the regulations say so), the simulator does that too.
  If the data source does not have every 2026 qualifying tie, say which are missing in the report: never invent one.
- Not in this item: the 2027 edition. When its qualifying rounds or groups are drawn the simulator should open on
  them: say in the report what that will need.
**Tests:** unit for the group tables and tie-breakers against the real 2026 final tables; e2e: change a result and the
table and the knockout places move, clear all, back to real, save and reopen a scenario.
