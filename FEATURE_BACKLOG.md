# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready


### FK-141 — Table squares: one click opens the schedule page, a double click the match on Google
**In short:** On the Tables page, one click on a "Last 5 · next 3" square opens the schedule page and a double click opens the Google search for that match.
**Batch:** A
**Answered (2026-12-20):** which page is "the schedule page" for a square: the schedule of the team whose row it is, the opponent's, or that day in the Matches tab? → the schedule of the team whose row it is (a click on "BOU 2-1" in Arsenal's row opens Arsenal's schedule)
Owner, 2026-12-20, in the calendarkit Standings review: "pointing it to the schedule page on one click and double click goes to google game page", then "put that rule also on the footykit backlog please single and double click on those standings squares". The same rule goes on calendarkit's new standings squares.
- Where: the squares of the league table's "Last 5 · next 3" column (`Square` in `LeagueTablePage.tsx`), played and to come. Today every square is a link that opens the Google search (`matchUrl`) on one click. Other pages' squares (Cups, History, the Slate cards) are not part of this item.
- One click: the schedule page of the team whose row the square is in (see the Answered line), inside the app, same tab.
- Double click: the Google search for the match, in a new tab (what one click does today).
- The single click must not fire when the click is the first half of a double: wait for the double-click interval before opening the schedule page, and keep that wait as short as it can be. Claude chat told the owner the costs of a double click (the single click waits about a quarter of a second, nothing on screen says the double click exists, there is none on a phone); he kept the rule.
- The square's hover text says both: what one click opens and what a double click opens.
- Keyboard: Enter on a focused square does the single click's action. Ctrl+click and middle-click keep opening the Google search in a new tab, if the square stays a link.
- Tests: e2e on the Tables page: one click lands on the schedule page and opens no new tab; a double click opens the Google search and the page does not move; the hover text names both.
