# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-93 — Form squares: the result is always on show
**In short:** On the Slate's last / next games squares you see each played game's result without pointing at anything.
**Batch:** A
From the owner, 2026-12-08 (screenshot of the squares: opponent logo, "vs" / "@", coloured border): "i need the result
here visible at all times somehow getting this design right is very important".
- Every played square shows its result all the time: won, drew or lost, and the score. Squares still to play stay as
  they are. The border keeps its meaning (FK-86: the competition), so the result must not use the border.
- The owner picks the design live, so build three variants behind a small switch on the Slate (remembered until he
  picks; the losers are deleted in a follow-up):
  1. the score under the logo, in green / grey / red ("2-1");
  2. a thin green / grey / red bar along the square's bottom edge, score only on hover;
  3. the square's fill tinted green / grey / red with the score under the logo.
- The card's height and width do not change; the squares may grow only inside the room the strip has today.
- Colour is never the only sign: W / D / L is also readable as text or in the hover.
- Tests: unit for result and score per square (home and away, penalties); e2e that each variant shows on a played
  square and not on a future one.

### FK-94 — Slate card: the team's place in the competition being played
**In short:** Beside each team's name the Slate can show its place in the match's own competition (for example the Champions League table), not only in its home league.
**Batch:** A
From the owner, 2026-12-08 (screenshot: Barcelona "1st" v Man City "2nd" in a Champions League match, both places
from their home leagues): "i need a clever way of getting the option of displaying the placement in the standings for
each team like in the champions league or in their domestic league".
- Today the place is always the home league's (FK-28). New: one switch on the Slate, "Place: this competition | home
  league", default "this competition".
- "This competition": a match of a competition with a table (a league, the Champions League league phase, a group
  stage) shows the team's place in that table. A knockout match has no table, so it shows the home league place.
- So the two never look the same: a place that is not from the home league has the competition's small icon in front
  of it. Hovering a place always says both in plain words: "1st in La Liga · 3rd in the Champions League".
- Clicking the place opens that table (the rule: everything clicks).
- Tests: unit for which place a match shows in each switch position (league, Champions League league phase, knockout,
  team with no table); e2e for the switch and the hover.

### FK-96 — Champions League table: team logos in the match boxes
**In short:** The match boxes in the Champions League table show the other team's logo instead of its three letters.
**Batch:** A
From the owner, 2026-12-08 (screenshot of the boxes "vs INT 2-1", "@ ROMA 4-3"): "maybe showing team logos here makes
more sense".
- Each box: "vs" or "@", the opponent's logo, the score (or the date when not played). The three letters go; the full
  team name is in the hover with what is there today (pot and place).
- The boxes do not get wider or taller, and the page keeps its speed (logos already loaded elsewhere are reused).
- Tests: e2e that every box has a logo with the team's name as its alt text, and no three-letter code.

### FK-95 — A Slate for each league and cup, and the all-matches Slate always in the menu
**In short:** Every league and cup gets its own Slate, and the Slate with every match of the day is one click away from anywhere, under a clearer name.
**Batch:** B
From the owner, 2026-12-08 (screenshot of the menu: Today · Clubs · Leagues · Cups · Tools, and Champions League ›
League phase · Pots · Calendar · Simulator · History): "i need different slates for different leagues or cups and i
need the current global slate always clickable on the main menu somewhere global slate isnt a good name".
- Each league's and each cup's page gets a "Slate" entry in its own row of views: the same cards as today's Slate
  (notes, odds, hovers, copy, all of it), only that competition's matches. Its arrows jump to the previous / next day
  that competition has matches, never to an empty day.
- The Slate with every competition gets its own entry in the main menu line, always visible and always clickable,
  whatever page is open. It no longer hides under Today › Slate (Today keeps its List).
- Its name on screen: "All matches" (Claude's pick, 2026-12-08; the owner may rename it). "Global Slate" is used
  nowhere on screen.
- A note belongs to the match, so it is the same text on a competition's Slate and on "All matches".
- The header rules hold (FK-75): nothing crosses the header line and the line does not get taller.
- Tests: e2e that the menu entry is on every page and opens the day's full Slate; that a league's and a cup's Slate
  show only their matches; that the arrows skip empty days; that a note typed on one shows on the other.

### FK-97 — My Slate: a Slate with only the matches you pick
**In short:** You mark the matches you care about and a "My Slate" view shows only those.
**Batch:** B
From the owner, 2026-12-08: "i also want the option of having a custom slate where i pick only some of the games on
the slate like a favorites tab or something". After FK-95 (it sits beside the Slates made there).
- Every Slate card (on "All matches" and on each league's and cup's Slate) gets a small star. One click picks the
  match, one more unpicks it. The pick belongs to the match, so it shows on every Slate that has that match.
- "My Slate" is a view next to "All matches": the same cards with everything they do (notes, odds, hovers, copy),
  only the picked matches of the day on show. Its arrows jump to the previous / next day with a picked match.
- A day with no pick says in plain words how to pick ("No matches picked for this day. Click the star on a card.").
- Picks are the owner's content: kept in this browser like the notes, and in the same backup as the notes.
- The star does not change the card's size, and picking re-draws that card only (the Slate stays fast).
- Tests: unit for the picks store; e2e: pick on one Slate and see it on "My Slate" and on the other Slates, unpick,
  arrows skip days without picks, picks survive a reload.

### FK-98 — Slate: the notes bar from calendarkit (Switch all, Show / Hide notes)
**In short:** Above the Slate's cards there is a notes bar: one click puts every card's note on PRE, LIVE or POST, and one button hides or shows all the notes.
**Batch:** B
From the owner, 2026-12-08 (screenshot of calendarkit's Slate bar: "Notes · Switch all: PRE LIVE POST · Show notes"):
"the slate on footykit inside footykit should have this feature". After FK-95 and FK-97 (the bar is on every Slate
made there).
- Today each card's note has its own switch (⇄) and nothing acts on the whole day. The store already has the
  action (`showAll` in `src/slate/notes.ts`); no screen uses it.
- The bar sits above the cards on every Slate inside footykit ("All matches", each league's and cup's Slate, "My
  Slate"): the word "Notes", then "Switch all:" with three buttons PRE, LIVE, POST, then one button that reads
  "Show notes" or "Hide all notes".
- A Switch all button puts every card on show on that Slate, that day, on that slot, and saves it at once like a
  card's own switch. No text is lost. The buttons are off while the notes are hidden or the day has no matches.
- Show / Hide notes works as in calendarkit today (`NotesTools` in calendarkit's `src/components/SlateView.tsx`):
  same wording, same state when the page opens, same rule on what is remembered. Hiding never deletes a note.
- The bar is never in a copy or a capture of the Slate. The header rules hold (FK-75): nothing crosses the header
  line and the line does not get taller.
- Not in this item: Export / Import buttons (calendarkit's bar has them; the owner did not ask for them here).
- Tests: unit that Switch all changes only that day's listed matches and keeps every text; e2e: Switch all to LIVE
  on one Slate, see it on the other Slates and after a reload; hide and show; the bar is not in a copy.
