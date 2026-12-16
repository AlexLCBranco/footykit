# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-128 — Rules of every league and cup, in plain words
**In short:** Every competition page has a "Rules" box that says, in short plain sentences, exactly how that competition works this season.
**Batch:** I
From the owner, 2026-12-15: "i need a description with the rules for every cup and league on footykit cause the rules vary a lot especially with the cups and the rules have to be clear like 2 games on each knockout phase except for the final if theres extra time after a time in regulation or if it goes straight to penalties if btheres goal away advantages stuff like that like a very clear rules thing". His standing rule (2026-11-20): a 5-year-old understands it on one simple read.
- Every competition footykit shows (each league, each national cup, Champions League, Libertadores, Sudamericana, World Cup, state championships if shown) and every edition the edition picker offers (FK-74): rules belong to an edition, because they change.
- One fixed list of questions, same order everywhere, each answered in one line, a line left out only when it cannot apply:
  1. Shape: league / groups then knockout / knockout only; how many teams; how many rounds.
  2. Each knockout round, one by one: one match or two (home and away); who plays the second match at home and why; the final: one match or two, and where.
  3. Level after 90 minutes (or on aggregate): extra time then penalties, or straight to penalties. Said per round when rounds differ.
  4. Away goals: count or do not count (say it even when the answer is "no").
  5. Level on points in a table: the tie-breakers in order (the ones `leagueTable.ts` already applies).
  6. What each place gives: title, each continental spot, play-offs, relegation (reuse `relegationRules.ts`); for groups, who goes through, best third places included.
  7. Draw and bracket: fixed bracket or a new draw each round; seeding; can clubs from the same country meet.
  8. Anything unusual in this edition, in one line (neutral ground, a rule that changed from last season).
- Nothing invented (owner's rule): every line is checked against the organiser's regulations for that edition and the box ends with the source link and "checked on <date>". A line that could not be confirmed is shown as "not confirmed" in grey, never guessed, and listed in the report. Where the simulators (cupSim, conmebolSim, uclKoSim, wcSim) already hold a rule, the text and the simulator read the same data, so they can never disagree.
- Where: a "Rules" button in the competition page's header that opens the box beside the table or bracket (desktop uses the dead space on the right, no page jump); the same box from the competition name's pop-up on the Slate. Words, no icons-only rows; no scroll inside the box at the owner's window size.
**Tests:** unit: every competition × edition offered has a rules entry or is on an explicit "not written yet" list printed by the test; each entry has a source link and date; the away-goals line exists for every competition with two-match ties; simulator and text agree (one test per simulator). e2e: open Rules on a league, a two-match cup and a one-match cup: the box shows, fits without a scroll bar, closes.

### FK-129 — Zoom on any stretch of a club's calendar
**In short:** In a club's calendar, drag a box over some days and press "Zoom on these days" to see just those days as big cells, as in CalendarKit.
**Batch:** J
From the owner, 2026-12-15: "look for any features that are inside calendarkit that would translate well to footykit and lets add them". Checked 2026-12-15: calendarkit built this as CK-79 (v1.133.0; `TeamZoomView.tsx`, `src/data/zoom.ts`); footykit has the selection box (`selection.ts`) but no zoom view.
- Port CK-79 with the same rules (2 to 14 days, ← / → move a day, "Back to month"). Each big cell shows what matters in football: competition (own colour, FK-86), opponent with league place and last 5, home / away and the ground when it is not the usual one (FK-73), first-match score in a two-match tie, days of rest since the last match and travel when `travel.ts` has it.
- Also from the club's List selection bar (calendarkit CK-83).
**Tests:** e2e: select 6 days on a club calendar, zoom, the cells show competition and rest days; arrows move one day; Back returns to the same month.

### FK-130 — Two clubs' schedules side by side
**In short:** Pick two clubs and see their calendars or lists next to each other, to compare what each has before they meet.
**Batch:** J
Same request as FK-129. calendarkit: CK-62 (both schedules at once) and CK-63 (the two lists side by side). Not in footykit (checked 2026-12-15).
- Port both. Entry points: a "Compare with…" control in the club header, and a click on the "×" between the two clubs of any match (opens the two clubs with that match lit).
- The days line up row by row; the match between the two is marked on both sides; rest days and competition windows (FK-13) stay visible so "who rests, who plays a cup tie midweek" is read at a glance.
- Desktop only uses the full width; nothing scrolls sideways.
**Tests:** e2e: open a match's compare view: two columns, same dates on the same rows, the shared match marked twice; changing month moves both.

### FK-131 — Small things CalendarKit has and FootyKit does not
**In short:** Five small touches copied from CalendarKit so the two sites keep looking like one.
**Batch:** K
Same request as FK-129. Each one: check first that footykit really lacks it; if it is already there, say so in the report and skip it.
- The name "FootyKit" in the header is a link to the start page (CK-71).
- Club calendar: today stands out more than any tagged match (CK-74).
- Club month calendar: the empty boxes at the start and end show the neighbouring months' days, greyed (CK-77).
- Slate eyes: the empty spot fades back and the four watch marks cannot be mixed up (CK-80; FK-127 only took CK-72).
- A copied table or bracket carries its day to the gauntlet (CK-76, `calendarkit/src/data/gauntletDay.ts`).
**Tests:** one e2e per bullet built (the link lands on the start page; today's cell has the strongest outline; a month starting on Thursday shows three greyed days before it; a copied table's clipboard data holds the day).

### FK-132 — The selection box can start outside the list
**In short:** Dragging a box to select matches works when the drag starts in the empty space around the list, as asked for CalendarKit.
**Batch:** K
Same as calendarkit CK-82 (owner, 2026-12-15: "the marquee feature has to work outside of the list here cause the marquee usually starts away from the list"); footykit's `selection.ts` is a port of the same code and has the same limit.
- A drag may start anywhere in the page below the header (margins, gaps, under the last row); never from a button, link, field, note or scroll bar; a plain click on empty space clears the selection. Every view that has the selection.
**Tests:** e2e: start a drag left of a club list and end inside: the matches touched are selected; start on a button: no box.
