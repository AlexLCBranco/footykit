# Reports — footykit

Newest first. One report per backlog run (CLAUDE.md, "Feature backlog, built list and ideas").

## 2027-01-02 — Batch A: FK-166, FK-167, FK-168

**Built:** v0.173.0 FK-166: a "FotMob" button on a player's page, under "Ratings and games" (Brasileirão players and one-name players too). It opens the first search result, so it can be another player.
v0.174.0 FK-167: "See more: FotMob ↗" on every league and cup page, right under its "Source:" line (also on the relegation page and the Champions League's Pots). It opens that competition's stats.
v0.175.0 FK-168: a "FotMob ↗" button in a club's header, and "<club>: FotMob" after each club's injuries in the Slate's "⋯". The right-click menu of a match has the same two lines, because it uses the same list.
**Clubs:** all 116 names in your list matched one club each. Botafogo, Chapecoense, Internacional and Remo have no number, so no link.
**No page, so no link:** the Copa do Nordeste, the four state leagues, the super cups, the Club World Cup and the three qualifying rounds have no page of their own in FootyKit. Their FotMob numbers are in the file, ready.
**Also changed:** in half of the big screen the new button pushed the club header 2 px off the side; its gaps are now smaller and a long club name puts the dates on a second line.
**Checked automatically:** lint, typecheck, unit (1217), list check, build and Playwright (400) passed. I ran Playwright in two halves (3.5 + 5.9 min), because in one go it was at the 10-minute limit last time.
**Not checked:** no FotMob address was opened by me; they are the ones read in your Chrome. Bukayo Saka's search was never tried.
**By hand:** press FotMob on Saka's page once, and see that it opens Saka (a search site blocks automatic browsers).
**Batches still waiting:** B (FK-169, FK-170), C (FK-171), D (FK-172), E (FK-173, FK-174), F (FK-175, FK-176, FK-178), G (FK-177), and FK-179.

## 2027-01-01 — Batch A: FK-165

**Built:** v0.172.0 FK-165: a popup opens only after the mouse rests 0.3 s on its own chip. It opens beside the list when there is room (Today's list, the league tables). On the Slate and the calendars there is none, so it opens past your card or day and the ones next to it. It stays open while you move the mouse towards it.
**What already followed each rule (9 popups read):** Place: none. Pause: only a club's matches (0.2 s) and injuries (0.08 s) waited at all. Own chip only: streak, season series, injuries, "⋯" links, the note's N, the tags and the numbers in league tables did; a club's matches (opened from its name) and the competition (opened from its whole column) did not.
**What you will notice:** a club's matches now open from three small dots after its name (explained under "Key"); the name only opens the calendar. In a list row, the competition's popup opens from its logo alone. A click still keeps the season series, a note and a table's games open.
**In a small window** there can be no place clear of the neighbours: then it keeps clear of your own card only, or as near to that as fits.
**Not changed:** the browser's own small grey hints, and the Champions League side panel and the travel map, which follow the row you point at but cover nothing.
**In the gauntlet:** its football cards get the same rule by themselves (beside the widget, or clear of the next cards). That was tested with a small copy of its layout, not on the gauntlet itself.
**Checked automatically:** lint, typecheck, unit (1208), list check, build and Playwright (396) passed. Older tests that opened a popup from a name or expected it right under its chip were changed to the new rule. The Playwright run took 9.7 of its 10 minutes: the next new tests may push it over.
**The cut-off session:** it had left nothing behind; this was built from the start.
**By hand:** only the feel: is 0.3 s right, and are the three dots easy enough to hit?
**Batches still waiting:** none.

## 2027-01-01 — Batch B: FK-164

**Built:** v0.171.0 FK-164: every page fits your small monitor (1280), half of the big screen (960) and half of the small one (640). Nothing goes off the side, no text lies over other text, no team's name is cut, and the header stays two lines. It was waiting for CalendarKit's CK-201, which shipped (v1.235.0), so it unblocked itself.
**What goes at 1280:** the Grid shows the clubs' three letters; a club's List shows the competition as its logo; the World Cup bracket's right half goes under its left; the Champions League's last weeks lose "Last 5".
**What also goes at 960:** in rows of matches, the competition's name, last five and streak; in tables, goals and last five; two clubs go one under the other.
**What also goes at 640:** the page's switches and All / Europe / South America are behind a new "View" button; the rest chips; W-D-L in tables; brackets show a round under the other. In the Champions League's last weeks only the latest matches stay. Page by page: `docs/NARROW.md`.
**My choices:** the steps are FootyKit's own (1571, 1271, 944), because its tables stop fitting earlier than CalendarKit's. The phone layout now starts under 630 wide (was 700). A picture you copy from a narrow window has the narrow look.
**Checked automatically:** lint, typecheck, unit (1203), build and Playwright (392) passed. The new check opens every page at 8 window sizes. Two older tests were changed to the new behaviour: the World Cup bracket folds instead of scrolling sideways, and Tools keeps its switches in the header from 760 wide (was 700).
**What went wrong on the way:** the first Playwright runs did not count. One used a test server I had left on; others ran past the 10 minutes, partly because bettracker's tests were running too (I waited 8 and 3 min for its check). The good run took 10.0 minutes, right at the limit: the next new tests will push it over.
**By hand:** only the look: at 640, is the "View" button easy enough to find?
**Batches still waiting:** none.

## 2026-12-31 — Batch B: nothing built

**Built:** nothing. The version stays v0.170.0.
**Left:** FK-164 (narrow windows and split screen). Its text says to wait for CalendarKit's CK-201, and that one is still planned: it is not in CalendarKit's built list, and the file with the sizes and rules to follow (`docs/NARROW.md`) does not exist yet.
**Changed:** the wait was only written in the item's text, so BacklogKit offered the item as ready. FK-164 now has the line `Blocked: waits for calendarkit CK-201`. It unblocks itself once CK-201 ships.
**Checked automatically:** only the list check; no app code changed, so the full check did not run.
**By hand:** nothing.
**Batches still waiting:** B (FK-164), blocked. Build CalendarKit's CK-201 first.

## 2026-12-31 — Batch A: FK-163

**Built:** v0.170.0 FK-163: on a Slate card with the notes hidden, the eyes are at the right edge, on the first team's line (same menu, same saved mark). Your note is in one line after the stadium: point at it for all the words, click it to change it. The card's size is the same.
**In the gauntlet:** the Football Slate widget gets the eyes and the note line by itself. The combined Slate stays as it is until GT-165 is built.
**Bets:** the place is ready, but nothing shows until the gauntlet sends them. In a card of today's width a bet takes two small lines and the names get a little less room; in a wider card (from about 620) it is one line. The item says GT-164 sends them; in the gauntlet's backlog it is GT-165.
**My choices:** when a match has prices, the first price moves down a little and the eyes stand over it. "Stay away" and "the one bet" show at the end of the bottom line, under the eyes. ⇄ goes only to notes that have words. The note line is never in a picture. The yellow "N" stays. "Key" explains the eyes.
**Checked automatically:** lint, typecheck, unit (1201), build and Playwright (388), all passed on the first full run, no waiting for another repo's check. Not tried inside the gauntlet itself, only with the same kit on an empty page.
**By hand:** only the look: eyes without a mark are very faint until you point at the card (your rule from FK-131). Are they easy enough to find?
**Batches still waiting:** B (FK-164), blocked: it waits for CalendarKit's CK-201.

## 2026-12-30 — Batch D: FK-156

**Built:** v0.169.0 FK-156: on the Slate, click "Show notes": a thin line above the matches takes a note about the whole day. One note per day. It is on the Notes page as "The whole day", before that day's matches, and goes with Export and Import.
**How it looks:** like CalendarKit's today: one thin line that grows only while you type; the rest of a long note is in its hover. In the Batch E report I said the note would take the empty place in the last row. It does not: on 2026-12-28 you had that box taken away in CalendarKit. The "This day" card stays there.
**Different from CalendarKit:** the line hides with the notes, as the item says (CalendarKit's stays). With the notes hidden nothing on the Slate says a day has a note; the Notes page lists it.
**My choices:** the same note shows on every league's and cup's Slate and on My Slate, also on a day without matches. A click on the day on the Notes page opens that Slate with the notes on show. A picture of the whole day has the note; a picture of a few matches does not. Picking a league, a club or PRE / LIVE / POST on the Notes page leaves the days out.
**Not changed:** the gauntlet's Slate does not show the line. These notes are saved under a name of their own (`fk:notes:days:v1`).
**Checked automatically:** lint, typecheck, unit (1197), build and Playwright (383), all passed on the first full run, no waiting for another repo's check. The build still prints its warning about big files.
**By hand:** only the look: is the line in the right place.
**Batches still waiting:** none, the backlog is empty.

## 2026-12-30 — Batch H: FK-162

**Built:** v0.168.0 FK-162: on the Slate a Premier League match says how many players of each club are injured, like "ARS 3 out". Point at it: who, why, when they should be back, and "Checked 3 hours ago". A club's Calendar and List have the same list under the club's name.
**What I found, league by league:** Premier League: yes, the official Fantasy Premier League game's public data (free, no key; it also answers GitHub's job, 101 players today). LaLiga, Serie A, Bundesliga, Ligue 1, Brasileirão: no. ESPN has an injuries address for each of them, but the list is empty; its team lists call every player "active" and its match pages say nothing. I tried only ESPN for these five. They show nothing.
**My choices:** the mark is only on matches still to be played in the next 7 days. A player who should be back by the match's day counts as "maybe", not "out". Banned players are left out (idea I-2), and the app says so; the same source has them for the Premier League, if you want them.
**If the source is closed for a while** (around a round's deadline): the last news stays, with the time it was really checked, for 7 days at most. News older than a day is marked as old.
**Where it is not:** the gauntlet's Slate, two clubs side by side, a zoomed stretch, and pictures.
**Each summer:** the clubs that come up need their number in `config/injurySources.ts`; until then they show nothing and the job's log names them.
**Checked automatically:** lint, typecheck, unit (1189), build and Playwright (378), all passed on the first full run, no waiting for another repo's check. The build still prints its warning about big files. This report went up in a second push, after the job on GitHub was seen working.
**By hand:** only the look: is the list over a club's calendar useful or too long (Manchester United's is 4 lines today).
**Batches still waiting:** D (FK-156).

## 2026-12-30 — Batch G: FK-161

**Built:** v0.167.0 FK-161: over the Slate's cards one line, "Spots", counts the day's clubs: "2nd match this week", "Rested", "Cup match next", "Long trip". A click opens the new page Slate › Spots on those clubs. There each match is one card with its two clubs: what each played just before, what comes just after, and how far the trip is. Every rule is on the page in plain words with a real club as the example. "Next 7 days" names the clubs day by day; a click on a column's name sorts.
**My choices, say if you want another:** a long trip is 1,000 km or more from the last match's stadium, in a straight line (about 1 in 10 trips in Europe, 1 in 3 in Brazil). A club that rested and plays at home made no trip. Two matches in the same weekend count as "2nd match this week" too. "Free week before" is called "Rested".
**Good to know:** on a midweek day nearly every club is on its 2nd match (42 on Dec 2), because the rule counts the weekend before. A club FootyKit does not follow says "not known" where its matches are missing, never "Rested". Free days that were for national teams have the "FIFA" mark.
**Where the line is not:** on one league's or cup's Slate, on My Slate, in the gauntlet's Slate and in pictures.
**Checked automatically:** lint, typecheck, unit (1177), build and Playwright (375), all passed on the first full run, no waiting for another repo's check. The build still prints its warning about big files.
**By hand:** only the look: is the line over the Slate useful or in the way.
**Batches still waiting:** D (FK-156), H (FK-162).

## 2026-12-30 — Batch F: FK-158, FK-159, FK-160

**Built:** v0.164.0 FK-158: point at a club's name on a match and a window shows its three matches before and three after, by weekend and midweek, this match marked; a click on one opens that day. v0.165.0 FK-159: every match in a club's calendar has "↗"; a day's number opens that day's Slate. v0.166.0 FK-160: the Grid (below).
**The Grid now:** pull the days left or right with the mouse. A played match says "W 2-1" on green, grey or red. Each day says how many matches it has, and a big day has its label. "Matches" sorts. Pointing at a match lights its two clubs' rows. The date box is never cut, also over New Year.
**Already there, skipped:** every second row lighter (only the row under the pointer got stronger), and a coming match's time in the hover.
**Not taken from CalendarKit's eight:** the TV and "4 games in 6 days" marks (NBA only). The Slate's "REST" and "5th" marks are words in a match's hover: a cell has no room for them.
**Different from the spec:** the Grid's key is on top, on its own line over the days, not beside List / Calendar / Grid: with all the cup names it does not fit there.
**My choices:** the club window opens after a short rest on the name (0.2 s), so moving down a list opens nothing. It is only where the name is on a match; league tables, brackets and the club names at the left of the Grid have no "this match", so no window. It is not in the gauntlet's Slate. The Grid's order goes back to A to Z after a reload.
**Checked automatically:** lint, typecheck, unit (1161) and build passed, no waiting for another repo's check. Playwright: 368 of 369 passed; the one that failed was an older test looking for the club's full name in the old tooltip (it is in the new window now). I changed that test and ran its file again (49 passed), not the whole suite. The build still prints its warning about big files.
**By hand:** only the feel: is the drag smooth, and does the club window open at the right moment.
**Batches still waiting:** D (FK-156), G (FK-161), H (FK-162).

## 2026-12-30 — Batch E: FK-157

**Built:** v0.163.1 FK-157: on the Slate each match is its own bigger card, its time and small marks on a rail at the left. Three across on your screen, two with notes. All a card showed is still there.
**To go back:** one line, `SLATE_PAGE_CARDS` in `src/slate/layout.ts`: `true` is the new look, `false` the old one. I tried it: the old look comes back. Just say "change the Slate back".
**The empty place in the last row:** a "This day" card: how many matches, first and last kick-off, which leagues and cups, old rivals, clubs without a rest. In CalendarKit the day's note goes there first, but footykit has no day note yet (FK-156 is not built). When it is, the note takes the first empty place. What the card says is my choice.
**My choices:** league and cup Slates and My Slate have the new cards too. The small squares of last and next games did not grow: bigger ones cut names like "Real Madrid".
**Not changed:** the gauntlet's Slate, and every picture you copy or save.
**Checked automatically:** lint, typecheck, unit (1153), build, Playwright (356), all passed on the third full run, no waiting for another repo's check. The first two runs failed one speed test: the new Slate opened too slowly on a busy PC. Fixed: it now opens about as fast as the old one. The older tests that fixed the card's size now follow the new size. The build still prints its warning about big files.
**After the push:** GitHub's own check failed: a selection box could not always start on a new card's left edge, where a mark was too close. Fixed in v0.163.2, with a test.
**By hand:** only the look: do you like it better than the old one?
**Batches still waiting:** D (FK-156), F, G, H.

## 2026-12-30 — Batch D: FK-155

**Built:** v0.162.0 FK-155: Slate has a new part, "Notes": every match you wrote on, newest first, by month. At the left you pick a league or cup, a club, a month, PRE / LIVE / POST, or type a word to find. A click on the day opens that day's Slate with the match outlined. A match with a note has a small yellow "N" on Slate cards (while the notes are hidden), in the calendars, lists, tables and the Grid: point at it to read the note, click it to change it.
**Left, not started:** FK-156 (a note for the whole day). This session's memory filled up and was summarised once, and the rule is then to finish the item in hand and stop. It is not blocked: the next session can build it as it is.
**My choices:** three small dots beside the N say which of the three notes have words; the small squares have room for the N only. Options can turn the N off. A right-click on a match has "Write a note" / "Open your note". On the Notes page a click on the words changes them there. Your notes never go into a picture or a link: the Notes page's Share has only "Copy link", and the N is left out of pictures. Notes on old matches the site no longer has are counted in a line, not listed.
**No N here:** the small last / next squares on Slate cards, the season series and streak windows, History, the World Cup and the travel map.
**Checked automatically:** lint, typecheck, unit (1148), build, Playwright (348), all passed, no waiting for another repo's check. New: fk155, unit and e2e; it also checks that no cell or row grows or moves because of the N. The build still prints its warning about big files.
**By hand:** only the look: is the N easy to see and not in the way.
**Batches still waiting:** D (FK-156), E, F, G, H.

## 2026-12-30 — Batch C: FK-152, FK-153, FK-154

**Built:** v0.159.0 FK-152: "Share" in the top bar gives a link to the page on screen, or a picture of it. v0.160.0 FK-153: a right-click on a match, a club or a competition opens a menu with what you can do with it. v0.161.0 FK-154: "Options" and "Key" in words; Options saves your notes in a file and brings them back; a line at the bottom says the time zone and when the data was updated. v0.161.1: a fix, see Checked.
**My choices, FK-152:** one match's Share lines are in the Slate card's "⋯" and in the right-click menu, not on every list row (no room there). The site's name on pictures is off at first. A link does not carry simulator picks, notes, the focus or a table's round. A My Slate link opens the reader's own My Slate.
**My choices, FK-153:** a right-click on a day, a note, a link, a text box or the empty page keeps the browser's own menu.
**My choices, FK-154:** the Tags settings moved into Options. Key explains only the marks of the open page, in simpler words; pages with no marks (like Clubs) have no Key. The time of the data turns orange when it is older than 7 hours. If a match has a note here and in the file, the file's note stays.
**Not the same as CalendarKit's file:** the notes file has CalendarKit's shape, so one tool can read both, but each app refuses the other's file.
**Checked automatically:** lint, typecheck, unit (1137), build, Playwright (343), all passed, no waiting for another repo's check. The first full run found one fault: the new bottom line stopped a selection box from starting at the window's bottom edge. Fixed in v0.161.1, then the full check ran again. The build still prints its warning about big files.
**By hand:** only the look of the menus.
**Batches still waiting:** D, E, F, G, H.

## 2026-12-30 — Batch B: FK-150, FK-151

**Built:** v0.157.0 FK-150: in a league's Home / Away table (or the top / bottom half one), a click on "Home", "Away" or a half puts the teams in that order; ▲▼ says how far each is from its real place; a second click brings the real table back. v0.158.0 FK-151: every last-5 and next-3 square says the opponent's place, like "BRE 7th", also on the Relegation page and in past seasons.
**Needs your eye (FK-151):** the wider table still fits beside the side panel. But in a window 870 high, the 20th team is cut off at the bottom: the 20 rows end about 900 down. It was the same before this change (the rows did not grow), and in a window 911 high all 20 show. I shrank nothing, as you asked. Picture: docs/backlog-img/FK-151-table.png. If your window cuts the last team, say so and the rows can get about 2 px less each.
**Not confirmed by you yet (FK-151):** the place is the opponent's place in the table on screen, not on the day of that match.
**My choices:** the line "Ranked by away games..." stands where the colour key was, so the table does not move. Picking "Main" or clicking a team's place elsewhere shows the real table. Past seasons have no Home / Away table, so there is nothing to rank there. The Champions League's and the cups' squares are a different kind and did not change.
**Checked automatically:** lint, typecheck, unit (1122), build, Playwright (326), all passed, no waiting for another repo's check. New: fk150 and fk151, unit and e2e. The build still prints its warning about big files.
**By hand:** only the look of the two pages.
**Batches still waiting:** C, D, E, F, G, H.

## 2026-12-29 — Batch A: FK-149

**Built:** v0.156.0 FK-149: footykit gives the gauntlet each cup's knockout bracket as plain data. Nothing changes on screen here. The gauntlet's GT-155 waited for this.
**Which cups:** the Champions, Europa and Conference Leagues, the Libertadores, the Sudamericana, the seven domestic cups, and every World Cup that had a final. The World Cup is a file of its own, so the gauntlet loads that one file for it (the same one footykit's page reads).
**Good to know for GT-155:** many cups draw each round anew, so who a winner meets next is only given once it is known; it is never guessed. How to use it: docs/slate-in-gauntlet.md, "Cup brackets".
**My choices:** a domestic cup starts at its first round of 16 ties or fewer that halves down to the final, close to what its page draws; bigger early rounds are left out. Quarter-finals, semi-finals and the final are always there, as empty places until drawn (the cup pages leave out rounds nobody has drawn). State championships and super cups have no bracket page, so they are not included.
**Checked automatically:** lint, typecheck, unit (1069), build, Playwright (317), all passed, no waiting for another repo's check. New: tests/fk149.test.ts. The build still prints its warning about big files.
**By hand:** nothing to test.
**Batches still waiting:** B, C, D, E, F, G, H.

## 2026-12-27 — Batch A: FK-148

**Built:** v0.155.1 FK-148: opening FootyKit from a bookmark or the address bar always lands on today. Your old bookmark works as it is, no need to save it again.
**Cause:** the app writes the day on screen into its own address, so the bookmark held 14 Nov, and since FK-142 a fresh visit opened that day. This is what the code does; your bookmark itself was not seen.
**Links that mean a day** now say `day=`: bettracker's Football button already sends it. A club's name on a Slate card in the gauntlet sends it too; links in the older form (`on=`) still work.
**Good to know:** a reload keeps the day you were on, as before. So may a tab that the browser itself reopens when it starts: that was not tested. If you still land on an old day, tell me whether it came from a reopened tab.
**Checked automatically:** lint, typecheck, unit (1053), Playwright (317), all passed, no waiting for another repo's check. The new tests fail on the old code.
**By hand:** nothing to test.
**Batches still waiting:** none, the backlog is empty.

## 2026-12-25 — Batch C: FK-147

**Built:** v0.155.0 FK-147: a click on a row of a league table lights it, as many rows as you like. A second click, "Clear" or Esc turns them off. All six leagues, and their Relegation pages.
**Claude chat's proposal, not your words:** what the box holds. Two or more teams: points, the gap between each pair, their games against each other (played and to come). One team: its next five league games with each opponent's place. Tell me what you would rather see there.
**My choices:** the box sits above the top scorers' lists, which move down. It also shows on the Relegation page and under a league's Calendar. A click on a number with a dotted line still lists its games, so it does not light the row. Lighting a row is not a step of ← →. With a pop-up open, the first Esc closes that. A click on a competition's icon still only outlines the match's two teams, as before.
**Checked automatically:** lint, typecheck, unit (1051), Playwright (316), no waiting for another repo's check. In the full run 315 passed; one old test (fk117, the marks menu) failed because the PC's network changed during it (ERR_NETWORK_CHANGED). It passed 5 times out of 5 on its own; the full run was not repeated. New: tests/fk147.test.ts, e2e/fk147.spec.ts.
**By hand:** nothing to test.
**Batches still waiting:** none, the backlog is empty.

## 2026-12-25 — Batch B: FK-146

**Built:** v0.154.0 FK-146: a switch in the top bar, "All · Europe · South America". It narrows the Slate, My Slate, Today, Clubs, the menus of Tables and Leagues, the big-day labels and the day counts.
**Claude chat's choices, not yours:** a top-bar switch rather than two sites or tabs; the small grey "+ 6 in South America" at the end of a shorter list (a click shows both sides again).
**My choices:** the switch also stays for your next visit, not only after a reload. It is not in the address, so a link never changes it. "Go anywhere" shows nothing about a continent before you type, so its first results are the chosen side's and the other side's come after. Changing the switch leaves you on the page you are on, even one of the other side. The goals-while-trailing tool, the quick standings and a club's or a competition's own page are not narrowed.
**Also changed:** the top bar drops some words and icons in windows narrower than 1480 px, to make room. Between about 700 and 860 px the switch can still touch the menu (it already overlapped there before).
**Checked automatically:** lint, typecheck, unit (1036), Playwright (306), all passed, no waiting for another repo's check. New: tests/fk146.test.ts, e2e/fk146.spec.ts.
**By hand:** nothing to test.
**Batches still waiting:** C (FK-147).

## 2026-12-25 — Batch A: FK-144, FK-145

**Built:** v0.152.0 FK-144: the "Leagues" tab (List by round, and the Calendar moved from Tables). v0.153.0 FK-145: its Grid, clubs by days for two weeks.
**Claude chat's choices, not yours:** leagues only (cups stay in Tables); the List goes by round; the Calendar was moved, not copied; the Grid shows 14 days with weekend / midweek bands and every competition.
**My choices:** a "Now" button goes back to the round being played. A round counts as being played until its last day ends; after that the List opens on the next one. In the Grid a "*" marks clubs we don't follow: all their league games are there, some cup games may be missing.
**Found on the way:** rounds worked out from dates gave LaLiga 40 rounds instead of 38. ESPN's game numbers hold the real rounds for LaLiga and the 2027 Brasileirão, so the List and the round labels now use them. The Tables page's "after round N" still goes by dates, so for LaLiga it can differ from the List.
**Not built:** dragging the Grid sideways (it waits for calendarkit CK-181, as the spec says).
**Checked automatically:** lint, typecheck, unit (1026), Playwright (302). In the full run 301 passed; the one failure was an old test expecting four menu tabs, corrected and passed on its own (the full run was not repeated). The end-to-end run waited 4 min for calendarkit's check, lint 1 min.
**By hand:** nothing to test.
**Batches still waiting:** B (FK-146), C (FK-147).

## 2026-12-24 — Batch A: FK-143

**Built:** v0.151.0 FK-143: Brasileirão, Copa do Brasil, Libertadores and Sudamericana show 2027; 2026 is in History. ESPN already had all 380 Brasileirão games (27 Jan to 1 Dec). In: Fortaleza, Juventude, Novorizontino, Vila Nova. Out: Botafogo, Internacional, Remo, Chapecoense.
**Next January:** by itself. The season is worked out from ESPN's games, and the snapshot job saves the finished one in History (it commits to `main` and deploys on that run only; that step has not had a real season to save yet).
**Also fixed:** a link to a league's History page opened the Premier League's (the address check refused names with a number, like bra.1).
**Places:** same as 2026, says Portuguese Wikipedia; 4 go down (Exame). CBF's own 2027 rule book was not found, so please confirm.
**Not known yet, and the page says so:** where the Libertadores and Copa do Brasil finals are; the Libertadores and Sudamericana group tie-breakers and what the group places give.
**Good to know:** ESPN's squad lists for the Brazilian clubs are empty now, so their players are missing from the Player page (it was already so before this change). Last 5 and streaks of South American clubs stay blank until they play in 2027. Vila Nova's ground is not on the map (no sure source). From 2028 on the games switch by themselves, but each year's rules must be looked up; until then the page says they are not written. Europe's season is still changed by hand in summer.
**Checked automatically:** lint, typecheck, unit (1006), Playwright (296). New: tests/fk143.test.ts, e2e/fk143.spec.ts (both fail on the old code).
**By hand:** nothing to test.
**Batches still waiting:** none.

## 2026-12-22 — Batch A: FK-142

**Built:** v0.150.2 FK-142: an address with only a day in it (`/football?date=2026-12-21`, bettracker's "Football" link) opens the games of that day: past, today or coming. A reload keeps it.
**Cause:** in footykit, not bettracker: it wrote the day into its addresses but ignored it on a first visit, on purpose ("a fresh visit opens on today").
**Good to know:** a bookmark of a day in footykit now opens that day too; `/football` with no day still opens today. The other pages (Slate, calendars, League view) still open on today, as the spec names only the day view.
**Not in the spec, my choice:** a day that doesn't exist (like Feb 31) opens today. A day far outside the season can be stepped back towards it (the arrows would have been stuck).
**Checked automatically:** lint, typecheck, unit (994), Playwright (292). New: tests/fk142.test.ts and e2e/fk142.spec.ts (both fail on the old code).
**By hand:** nothing.
**Batches still waiting:** none.

## 2026-12-20 — Batch A: FK-141

**Built:** v0.150.0 FK-141: on the Tables page a "Last 5 · next 3" square opens the row team's calendar on one click (in the app, same tab; it waits a quarter of a second in case a second click comes) and the Google search for the match on a double click (new tab). Hover: "Click: see Arsenal's games" and "Double-click: look this match up on Google". Enter on a focused square opens the calendar; Ctrl+click and middle-click still open Google.
**Not in the spec, my choice:** a club with no calendar in footykit (La Liga, Serie A, Bundesliga clubs not in the Champions League) keeps one click = Google, as before. The Relegation race page uses the same squares and is unchanged (the spec names only the league table).
**Checked automatically:** lint, typecheck, unit (984), Playwright (290). New: e2e/fk141.spec.ts (one click, double click, Enter, Ctrl+click, a club with no calendar; fails on the old code). Ctrl+click opening a tab can't be seen in a headless browser, so the test checks the app leaves that click to the browser.
**By hand:** nothing.
**Batches still waiting:** none.

## 2026-12-18 — Batch A: FK-140

**Built:** v0.149.0 FK-140: the Slate's "Pop out live scores" button and its window, and the "⏱ Countdown" button, are gone from every Slate (also the Slate kit calendarkit uses), with their code, styles and tests. The live data no longer keeps fetching every minute in a hidden tab (only the window needed that). The Place and Home/away switches now sit at the header's right edge. Cards still show scores. Kept as ideas I-19 and I-20.
**Checked automatically:** lint, typecheck, unit (984), Playwright (286). New: e2e/fk140.spec.ts (All matches, a competition's Slate and My Slate; fails on the old code). Removed: tests/popout, tests/countdown-link, e2e/fk61, the two FK-62 tests in e2e/features. Changed: tests/fk115 (it read the deleted window file).
**By hand:** nothing.
**Batches still waiting:** none.

## 2026-12-18 — Batch O: FK-138, FK-139

**Built:** v0.147.0 FK-138: Tools → Player. Search every player of the six leagues' 116 clubs (3,986 players in today's run, no club skipped), one line about him, his ESPN pages, Recent (12), and names in the top scorers / assists lists open his page. The list is its own file (136 KB gzipped), loaded only by this page; the snapshot job makes it (one ESPN request per club). v0.148.0 FK-139: Transfermarkt, StatMuse (five big leagues only), YouTube and Wikipedia under the ESPN links, grouped, each in a new tab with a hover.
**Site check (Rossi, Saka, Andrew):** YouTube works for all three. Transfermarkt and Wikipedia find Rossi and Saka but not "Andrew", so they are left off for one-name players. StatMuse works for Saka; Rossi and Andrew are Brasileirão, so it doesn't show for them.
**Dropped, not proven:** WhoScored, FBref, SoFIFA (Cloudflare blocked the automated browser), Sofascore, FotMob, Capology, Understat (DuckDuckGo's "first result" refuses automated browsers), Google News (Google rate-limited it), oGol (its search sent the automated browser to an empty search page). Auto mode also stopped me from retrying in a visible Chrome. Adding one back is one entry in config/playerSites.ts. `npm run check-sites -- --samples --headed` opens every address in a window you can watch.
**Checked automatically:** lint, typecheck, unit (997), Playwright (290). New: tests/fk138, tests/fk139, e2e/fk138, e2e/fk139. Changed: tests/fk121 (leaders carry ids), e2e/fk75 (Tools has two parts).
**By hand:** nothing.
**Batches still waiting:** none.

## 2026-12-18 — Batch N: FK-136, FK-137

**Built:** v0.146.0 FK-136 and FK-137, one commit: both are the Champions League's page and simulator made to work for any of the three (FK-137 is only its config). The Europa League and the Conference League each have a page under Tables (table of 36 with each place's meaning, games per team read from the data: 8 and 6, knockout section with a tie as soon as ESPN has it, Rules, "if it ended now" rail), a Simulator, a Calendar (League view), their own Slate, a place in the line of leagues on days they play, big days per matchday, and card marks that open the page (also in the Slate kit).
**Left out, said on the page:** pots (ESPN gives none) and History (no free past data). Europa League draw dates not confirmed: not shown. Facts from UEFA's 2026/27 regulations, Art. 16–21, and Wikipedia (config/uefaLeaguePhase.ts, config/rules.ts), for you to confirm; 3 Rules lines marked "not confirmed".
**Changed tests:** tests/fk110 and e2e/fk110 (the Europa League was the example of "no page"; now the Intercontinental Cup), tests/nav (13 cups), tests/big-days (2026-11-26 is now a Europa League matchday).
**Checked automatically:** lint, typecheck, unit (972), Playwright (284). New: tests/uefa-league-phase.test.ts, tests/uefa-league-phase-page.test.tsx, e2e/fk136.spec.ts.
**By hand:** nothing.
**Batches still waiting:** O (FK-138, FK-139).

## 2026-12-18 — Batch M: FK-134

**Built:** v0.145.0 FK-134: the round after the competition's name on the Today list, the League view's day list and club List rows, in its own column (same x on every row, as wide as the longest round shown). Leagues "R17" ("~R17" where rounds are a best guess: LaLiga, Brasileirão; the hover explains "~"); cups the stage and, for two-game ties, "game 1/2"; league phase and groups their matchday ("League phase R6", "Group F R6"), worked out from the schedule like league rounds. When the window has no room for the list grown by the full texts, the whole list uses short forms ("LP R6", "SF 2"); at 1366 px that happens for long cup and phase texts. Slate cards (and the widget package): the short round as a chip after the logo, inside its link; card size unchanged, other chips may move to the hidden third line (as answered). The hover label now also names a phase or group matchday.
**Checked automatically:** lint, typecheck, unit (934), Playwright (280). New: tests/fk134.test.ts, e2e/fk134.spec.ts (fail on the old code). Adjusted: e2e/smoke.spec.ts (the copied list may be wider by the rounds column), tests/fk116.test.tsx (the card's hover sits on the icon and its chip), e2e/backlog-81-82.spec.ts (the group hover now names the matchday).
**By hand:** nothing.
**Batches still waiting:** N (FK-136, FK-137; added on main during this run).

## 2026-12-18 — Batch L: FK-133

**Built:** v0.144.0 FK-133: in a club's Calendar, the opponent's line shows the opponent's result box and five last-game squares, the same piece as the club's line (as answered: plain green / grey / red squares, one hover for the line, a click opens the standings); its run of games (the old "L1" chip's popup) opens on hover of the box and squares; league place and window tags stay after them. Other teams' results come from ESPN (FK-102); fewer known games show fewer coloured squares. Month, 2 weeks, 1 week checked; the Zoom view already showed these squares.
**Found (not changed):** a month at 1366x768 has no room for the opponent line (it stays in the hover, as before FK-133) and the page scrolls by 23 px there, also on the old code (six rows at the 92 px minimum).
**Checked automatically:** lint, typecheck, unit (926), Playwright (276). New: tests/fk133.test.ts, e2e/fk133.spec.ts.
**By hand:** nothing.
**Batches still waiting:** M (FK-134, answered, ready).
## 2026-12-17 — Batch M: FK-135 (FK-134 blocked)

**Built:** v0.143.0 FK-135: Shift + click picks a match into the selection, Shift + click again drops it; same outline and bar (Copy, Zoom on these days) as a box; box and Shift + clicks mix; a Shift + click never opens a link or selects text; Esc (new, for the box too) or a click on empty space clears. Pages with the box: Today list, club Calendar (month, 2 weeks, week) and List, every Slate (All matches, league / cup, My Slate), League view calendar and its today strip, Compare.
**Blocked:** FK-134. Slate cards (and the widget package) show no competition name, only its icon in a 68 px strip: no room for "Semi-final, game 1". Question in the backlog: on the cards, (a) no round, (b) the short form as a chip after the icon, or (c) else? The Today list and club List rows are clear.
**Checked automatically:** lint, typecheck, unit (922), Playwright (271). New: tests/shift-pick.test.ts, e2e/fk135.spec.ts (fails on the old code).
**By hand:** nothing.
**Batches still waiting:** L (FK-133, answered, ready), M (FK-134, blocked).

## 2026-12-17 — Batch L: none built (FK-133 blocked)

**Built:** nothing.
**Blocked:** FK-133. The spec says the club's own calendar line has per-game squares (cup borders, a hover per game, a click to its Google search); it doesn't: plain squares, one hover for the line, a click opens the standings. Question written in the backlog: copy the club's line as it is, or give both lines per-game squares?
**Batches still waiting:** L (FK-133, blocked), M (FK-134, FK-135).

## 2026-12-16 — Batch K: FK-131, FK-132

**Built:** v0.141.0 FK-131: the name "FootyKit" opens the start page (today's matches); in a club's calendar today has a thick light-blue frame and its day number in a filled chip, stronger than any marked match (a side-by-side meeting's outline is now 2px at most); the Slate's grey eyes are almost invisible until you point at the card, and the four watch marks differ (white = live, red = recorded, outlined = planned, filled with a green tick = watched); a copied league table, Champions League page or cup page carries its day for the gauntlet. v0.142.0 FK-132: the selection box can start anywhere on the page below the header (margins, gaps, under the last row), never on a button, link, field, note or scroll bar; a click on empty space clears.
**Skipped:** FK-131's third touch (the month calendar showing the next-door months' days, greyed) was already there since v0.2.0; now guarded by a test.
**Choices to check:** a copied table's day is the day of that competition's latest played match (calendarkit's "Through" day); the World Cup and History pages and the simulators carry no day (past seasons or picks, not a day on the whiteboard).
**Checked automatically:** lint, typecheck, unit (919), Playwright (268). New: tests/fk131.test.tsx, e2e/fk131.spec.ts, e2e/fk132.spec.ts.
**By hand:** only whether today's frame and the fainter eyes feel right.
**Batches still waiting:** none.

## 2026-12-16 — Batch J: FK-129, FK-130

**Built:** v0.139.0 FK-129: on a club's Calendar or List, drag a box over 2 to 14 days (or select matches) → "Zoom on these days": big boxes with the competition in its colour, the opponent's place and last 5, home / away (and the stadium when it is not the usual one), first-leg score, days since the last match, km from it; ← / → move a day, "Back to month" / "Back to list"; more than 14 days greys the button. v0.140.0 FK-130: "Compare with…" in a club's header, or the "×" of a match between two followed clubs, opens both clubs' Calendars (or Lists) side by side for a month: same day on the same row, their meetings outlined on both sides, ‹ › moves both, "Swap sides", "Only <club>".
**Choices to check:** the "×" of a match with a club footykit doesn't follow still opens the Google search (only its games against followed clubs are known). Compare is a month at a time (calendarkit's is 14 days), since the spec says "changing month moves both". "Days since the last match" counts like the Team List (Sat → Tue = 3).
**Checked automatically:** lint, typecheck, unit (915), Playwright (260). New: tests/zoom.test.ts, tests/compare-zoom-page.test.ts, e2e/fk129.spec.ts, e2e/fk130.spec.ts.
**By hand:** only whether the big boxes and the side-by-side pages feel right to read.
**Batches still waiting:** K (FK-131, FK-132).

## 2026-12-16 — Batch I: FK-128

**Built:** v0.138.0 FK-128. A "Rules" button on every league, cup, Champions League and World Cup page (also History, Calendar, Slate and Simulator of one competition) opens a box at the right: the same 8 questions in the same order, one short line each, sources and "checked on 16 December 2026". On a Slate card, hover the competition icon and press R (that pop-up can't be clicked). A long box goes into two columns so it never scrolls.
**Written (17):** the 6 leagues 2026-27 (Brasileirão 2026), the 7 domestic cups, Champions League 2026-27, Libertadores and Sudamericana 2026, World Cup 2026. Simulator rules (two-game rounds, UCL play-off pairs, CONMEBOL rounds, World Cup group order and thirds, league tie-breakers) are built from the simulators' own config, tested.
**Not written yet (399, the test prints them):** every past season (History) and World Cups 1930–2022; Slate-only competitions (state championships, super cups, Europa / Conference League, Copa do Nordeste, Club World Cup). Say which you want next.
**Not confirmed (grey in the box):** EFL Cup: penalties after 90 min before the semis, semi-final extra time, away goals, home side (efl.com rules page unreadable); Ligue 1 play-off home side / extra time / away goals (only 2025-26 found); FA Cup "drawn first plays at home"; Copa del Rey preliminary round (RFEF rules say both 1 and 2 games); UCL same-country knockout ties (allowed by silence). Libertadores / Sudamericana and Coupe de France rest on Wikipedia (CONMEBOL and FFF blocked automated reading).
**Fixed on the side:** Serie A relegation rules said a tie for 17th is 1 more game; FIGC 2026-27 says 2 games (test added).
**Checked automatically:** lint, typecheck, unit (903), Playwright (255). New: tests/rules.test.ts, e2e/fk128.spec.ts.
**Batches still waiting:** J (FK-129, FK-130), K (FK-131, FK-132).
**Test by hand:** nothing.

## 2026-12-13 — Batch H: FK-121, FK-123, FK-125, FK-126

**Built:** v0.134.0 FK-121 (ESPN's free feed has goal and assist leaders for all six leagues, and for the UCL, UEL, UECL, Libertadores and Sudamericana; the six league table pages now show top 10 Goals and Assists right of the table, measured so the table never moves or narrows; one ESPN request per league in the snapshot job, no Vercel request). v0.135.0 FK-123 (every place chip opens its table with the team's row marked and scrolled into view: the day list and Team Calendar open the league table page, the Slate opens the League view as before; the team is in the address both ways). v0.136.0 FK-125 (UCL boxes show the three letters again; colours, H/A mark, link and hover stay). v0.137.0 FK-126 (a team's Calendar and List show a big-day tag only for a competition it plays in; the FIFA mark only when its league stops for that window; tags wrap instead of "…"). v0.137.1: a test-only clash from FK-123 fixed.
**Not changed (say if you want it):** leaders on the Champions League / Libertadores pages (ESPN has them; the spec said league tables). A badge of a club FootyKit doesn't follow (e.g. a Bundesliga club not in the UCL) is not a link: only followed clubs have a calendar. In this season's data every league, the Brasileirão too, stopped for every FIFA window, so no FIFA mark disappears today.
**Changed on the side:** day-strip tags now wrap onto 2–4 short lines in a narrow window instead of ending in "…", so the strip gets taller there. The old FK-84 test that expected a UCL matchday tag on Palmeiras's calendar now expects none.
**Checked automatically:** lint, typecheck, unit (890), Playwright (249). New: tests/fk121, fk126; e2e/fk121, fk123, fk125 (replaces fk96), fk126.
**Batches still waiting:** none in Ready.
**Test by hand:** nothing.

## 2026-12-13 — Batch G: FK-120, FK-122, FK-124, FK-127

**Built:** v0.130.0 FK-120 (the Slate line lists only the leagues and cups with a game on the day shown; a day change the open league has no game on goes to All matches; the open league stays lit if its Slate is opened on a day it has none). v0.131.0 FK-122 (calendarkit's Slate "⋯" read on GitHub main: player props, each team's injuries, the official NBA injury report. The football "⋯" already had the first two (FK-40); now in calendarkit's order, props first. **Left out:** the official injury report: no football league publishes one list for all its clubs. The whiteboard drew football cards without "⋯" (gauntlet passes `gameMenu` only to NBA cards), so the kit now draws it by default.) v0.132.0 FK-124 (every last/next-game square on Slate cards is a link to its game, on the site and the whiteboard; the table, cup, UCL and history squares already were). v0.133.0 FK-127 (eyes 24 px tall instead of 18, growing up from the same bottom edge: 6 px higher; built before calendarkit CK-72, which is still in its backlog).
**Changed on the side:** FK-124: a click on a strip slot with a game now opens the game; the club's calendar on that window opens from the slot's left edge or an empty window.
**Not changed (say if you want it):** the small W/D/L colour dots in Today's list and the Team Calendar have no opponent and open the standings; they are not links. The whiteboard's football "⋯" shows no weather (the gauntlet doesn't turn weather on for football).
**Checked automatically:** lint, typecheck, unit (879), Playwright (244). New: e2e/fk120, fk122, fk124, fk127 specs, two kit tests in slatekit.spec.ts, nav unit tests.
**Batches still waiting:** H (FK-121, FK-123, FK-125, FK-126).
**Test by hand:** nothing.

## 2026-12-12 — Batch FK-119: FK-119

**Built:** v0.129.1 FK-119. Cause: the style bar measured its own box while it still sat where the last change put it (and scaled), so from the second change on it landed by the difference. It now goes back to 0,0 unscaled before measuring, as calendarkit CK-68. The FootyKit site had the same bug (bar about 250 px off after a second change); fixed too. Kit API stays 1.
**Checked automatically:** lint, typecheck, unit, Playwright. New: e2e/fk119.spec.ts (box scaled 0.5 with --slate-pop-scale 0.5, box scaled 0.75 without it, the Slate page: selection grown letter by letter, bar just over the words and inside the window after every step). All three fail on the old code.
**Batches still waiting:** none.
**Test by hand:** nothing.

## 2026-12-12 — Batch FK-118: FK-118

**Built:** v0.129.0 FK-118 (the note style bar measures the scaled box it sits in, as FK-117's marks menu does, and is placed just over the selected words, else just under them, inside the window, drawn at `--slate-pop-scale`). Nothing changes on the site; kit API stays 1.
**Not done (not in the spec):** the bar is not moved into the host's layer (`setSlatePopupLayer`) the way the marks menu is, so a widget that cuts what sticks out of it could still cut the bar. Say if you want that.
**Checked automatically:** lint, typecheck, unit, Playwright. New: e2e/fk118.spec.ts (box scaled 0.5 + property 0.5: half size, just over the words, inside the window, a later card too, Bold works; box scaled without the property: full size over the words; Slate page: exactly where it was). The two whiteboard tests fail on the old code.
**Batches still waiting:** none.
**Test by hand:** nothing.

## 2026-12-12 — Batch FK-117: FK-117

**Built:** v0.128.0 FK-117 (the marks menu measures the scaled box it sits in and is placed and drawn to open right under the eyes at `--slate-pop-scale`, inside the window; Escape, a click outside and a scroll still close it). When the host gives its layer (`setSlatePopupLayer`) the menu is drawn there too, like the hover windows, so a widget's edge can't cut it. Kit API stays 1; nothing changes on the site.
**Checked automatically:** lint, typecheck, unit (876), Playwright (227). New: e2e/fk117.spec.ts on the kit in a blank page (box scaled 0.5 + property 0.5: half size, beside the eyes, inside the window, closes, sets a mark; box scaled without the property: full size beside the eyes; in the host's layer). All three fail on the old code.
**Batches still waiting:** none.
**Test by hand:** nothing.

## 2026-12-12 — Batch FK-116: FK-116

**Built:** v0.127.0 FK-116 (every hover window of a football card reads `--slate-pop-scale` from what was hovered or a parent, is drawn at that scale, also in the host's layer, and is placed by its drawn size: inside the browser window, beside what was hovered). Nothing sets it on the site, so nothing changes there.
**How I read the gaps (say if any is wrong):** "the small hints" read as the team tags window (the hover window beside a team's name); the marks menu is a click menu, not a hover window, and the browser's own tooltips cannot be scaled. The game links and team tags windows keep their old placement at full size and are measured and placed by their drawn size at any other scale. calendarkit CK-66 is not built yet, so this was written from the spec.
**Checked automatically:** lint, typecheck, unit (876), Playwright (224). New: tests/fk116.test.tsx, e2e/fk116.spec.ts (half as wide and tall at 0.5 within 1 %, fully inside a 900×700 window at 1.6 near its bottom edge, unchanged without the property).
**Batches still waiting:** none.
**Test by hand:** nothing.

## 2026-12-12 — Batch A: FK-113, FK-114

**Unblocked (2026-12-12):** calendarkit CK-55 shipped (v1.110.0), CK-56 shipped (v1.111.0), so both items were built in this run.
**Built:** v0.125.0 FK-113 (each card's marks: faint cartoon eyes open a small menu — will watch / watched, live or recorded, whole match or 2nd half only, stay away, the one bet; stay away dims the card; counts "eyes · stay away · one bet" in the notes bar filter the day; saved with the match's note on every Slate, My Slate included). v0.126.0 FK-114 (select words in a note → a bar colours them or makes them bold, italic, underlined, struck through or highlighted; same saved form as calendarkit's).
**How I read the gaps (say if any is wrong):** football's card has PRE ⇄ just above the note box, so "under ⇄" is the note itself; the marks sit in the empty corner right above ⇄ instead (no card or Slate grew; a test compares the sizes). The marks show only while notes are shown, as on the NBA Slate.
**Checked automatically:** lint, typecheck, unit (869), Playwright (222). New: tests/marks.test.ts, tests/richnote.test.ts, e2e/fk113.spec.ts, e2e/fk114.spec.ts.
**Flaky:** FK-109's ESPN-badge test failed once in the full run and passed 5 reruns (game squares, not touched here).
**Batches still waiting:** FK-116 (no batch letter).
**Test by hand:** nothing.

## 2026-12-11 — Batch B: FK-115

**Built:** v0.124.0 FK-115 (the site's name reads "FootyKit" in the browser tab on every page, the header, the live-scores window's title and the three help texts that named it). Addresses (/football/), file, repo and package names and storage keys (fk:…) keep "footykit".
**How I read the gaps (say if any is wrong):** the spec's e2e line says the tab title "starts with FootyKit", but page titles are "<page> — FootyKit" (the first title before the app loads is plain "FootyKit"); the test checks they end with " — FootyKit". Code comments were left as they were.
**Checked automatically:** lint, typecheck, unit (850), Playwright (213). New: tests/fk115.test.ts, e2e/fk115.spec.ts; every e2e title check now reads "— FootyKit".
**Blocked / ideas added:** none built from Batch A: FK-113 and FK-114 still wait for calendarkit CK-55 and CK-56. **Batches still waiting:** A (blocked).
**Also fixed (tests only):** the click-speed test failed once: the e2e menu helper looked for a league on the row before the header had drawn it, then searched "More" for it. It now waits for the row.
**Test by hand:** nothing.

## 2026-12-10 — Batch B: FK-112

**Built:** v0.123.0 FK-112 (the Libertadores / Sudamericana "Simulator" now starts at the first qualifying round: every 2026 tie and group game with its real result, a click changes a score, the ties, group tables and "where they go next" move at once; Clear every result / Back to the real results; saved scenarios; the rules in plain words with real 2026 examples). The FK-30 knockout picks stay below it.
**How I read the gaps (say if any is wrong):** your answer today: a team that goes through in another's place starts its group games empty. A level tie you changed asks who wins the penalties. The 4 Libertadores round-3 losers in the Sudamericana groups, and the Libertadores 3rds (its play-off opponents), follow your Libertadores simulator. Places are listed per group, not paired (the round of 16 is a draw).
**Rules:** from Wikipedia's 2026 pages (Regulations Art. 2.4.2 / 2.4.3). Not on those pages: what happens to Libertadores round 1 and 2 losers; the app says "out" because none of them plays in the 2026 Sudamericana (the data). Red / yellow cards (tie-breakers 7-8): footykit has no card counts, so such teams show level (=). Data: every 2026 qualifying tie is there (Libertadores 3 + 8 + 4, Sudamericana 16), none missing.
**2027:** needs the snapshot's CONMEBOL season moved to 2027 and ESPN's 2027 groups; config/conmebol.ts's 2026 parts (final, sources, round sizes in the rules) re-checked; and the top line made to say games are still to play.
**Checked automatically:** lint, typecheck, unit (846), Playwright (212). New: tests/conmebol-sim.test.ts (tables = real 2026 final tables, winners, drop-down, emptied slots, shootouts, clear, storage), e2e/fk112.spec.ts.
**Blocked / ideas added:** none. **Batches still waiting:** none (backlog empty).
**Test by hand:** only taste: the simulator page on a full-size window.

## 2026-12-10 — Batch A: FK-109, FK-110, FK-111

**Built:** v0.120.0 FK-109 (game squares of clubs footykit doesn't follow: footykit's own logo file, else ESPN's picture, else the short name drawn to fit inside the square above the score). v0.121.0 FK-110 (the competition's name on a league's or cup's Slate, and the competition icon on every Slate card, open its table or cup page; new tab on the gauntlet's cards; no page = no link). v0.122.0 FK-111 (option B: the day picker leads the "Notes · Switch all" row on every Slate; on Today it sits at the left of the row of days; the header stays 92 px).
**How I read the gaps (say if any is wrong):** FK-109: a team with no local logo file loads ESPN's picture straight away (the list of local files is read at build time), so it costs no request to the Vercel site; the league / cup / History / World Cup table boxes kept their designed three letters (they are wide enough and never spilled). FK-110: list rows (Today, a club's List) still open the League view on a click (FK-46); only Slate cards changed. FK-111: on the all-matches Slate the picker is in the notes row, under the row of days.
**Checked automatically:** lint, typecheck, unit (833), Playwright (210). New: tests/fk109.test.tsx, e2e/fk109.spec.ts, tests/fk110.test.tsx, e2e/fk110.spec.ts, e2e/fk111.spec.ts; FK-46 / FK-82 click tests moved to a club's List, FK-75 / FK-98 tests read the new picker place. e2e builds point ESPN's image server at the local preview server (FK_LOGO_CDN), so no test calls ESPN.
**Blocked / ideas added:** none. **Batches still waiting:** B (FK-112). calendarkit needs its own CK item to move its day picker the same way (FK-111).
**Test by hand:** only taste: a Slate with a club footykit doesn't follow (badges), and the new day picker place.

## 2026-12-09 — Batch FK-108: FK-108

**Built:** v0.119.0 FK-108 (the Slate kit's hover windows, for gauntlet GT-30): `closeSlatePopups()` closes the open window at once; one window at a time across every card of the page (calendarkit's `claimPopup` / `releasePopup`, same names); `setSlatePopupLayer(el)` draws them, the season series too, in the host's layer. SLATEKIT_API stays 1. Guide: docs/slate-in-gauntlet.md.
**How I read the gaps (say if any is wrong):** the game button's links window ("⋯") is a hover window too, so it joins the gate and the layer. A season series pinned by a click is not a hover window: the close call leaves it. The gate is page-wide, so footykit's own pages also never show two hover windows at once (no other change there). footykit's gate is its own: the gauntlet must close calendarkit's and footykit's both.
**Checked automatically:** lint, typecheck, unit (820), Playwright (198; nav.spec.ts "click to screen in under 100 ms" timed out once on the More menu under load, as in the last report, and passed 3 of 3 alone). New: tests/slate-popups.test.tsx (close now, one window across separate cards, host layer, pinned stays, no layer as before; 4 fail on the old code).
**Blocked / ideas added:** none. **Batches still waiting:** none (backlog empty); gauntlet GT-30 can now be built.
**Test by hand:** nothing in footykit.

## 2026-12-09 — Batch C: FK-107

**Built:** v0.118.0 FK-107 (the Champions League rail, layout L3 "Team first"): it starts right after the table and fills the width left; with no team picked it draws the 8 "if it ended now" play-off ties as a bracket, lines joining each pair of ties to the two top-8 teams they lead to; a click on a row pins that team (points bar from its points now to the most it can reach, with last season's 8th and 24th marked; its path; its games left with each opponent's place); "Compare" + a second click puts two teams side by side.
**How I read the gaps (say if any is wrong):** "clicking a second team compares" and "a pin stays until another row is clicked" clash, so Compare is a button on the pinned team: press it, then click the second team; without it, a click moves the pin. A hover still previews any team and goes back to the pinned one (or the bracket) when the pointer leaves the table; while comparing, hovers change nothing. The bar runs 0 to 24 points; its marks are the newest past season (2025-26). Clicking a link or a match box in a row opens it and pins nothing.
**Checked automatically:** lint, typecheck, unit (814), Playwright (198; nav.spec.ts "click to screen in under 100 ms" timed out once on the header's More menu under load and passed 3 of 3 alone). New: e2e/fk107.spec.ts (no gap, full width, every tie drawn and joined, pin stays when the pointer leaves, hover previews and goes back, bar maximum = points + 3 per game left, the two marks, Compare side by side); FK-87/88/92 tests moved to the new rail.
**Blocked / ideas added:** none. **Batches still waiting:** FK-108 (its own batch).
**Test by hand:** only taste: open the Champions League page, look at the bracket, click a team, try Compare.

## 2026-12-09 — Batch C: FK-106

**Built:** v0.117.0 FK-106 (two-row header, still 92 px: Slate · Matches · Tables · Tools on top, always all on screen; the open section's parts on the second row with "More" for the rest; the page's buttons at its right). **Not built yet:** FK-107 (Champions League right side): the session stopped after FK-106 to stay short (batch rule); it is next, still in Batch C.
**How I read the gaps (say if any is wrong):** Slate's parts are All matches, ★ My Slate, the six leagues and the cups (no World Cup: it has no Slate). Tables' parts are the six leagues, then the cups and the World Cup. Picking another competition on the Tables row keeps the view (Simulator stays Simulator; a cup without a table opens its bracket). Clicking "Tables" while on Tables keeps the open competition (the old Leagues tab jumped back to the last league). On a league's or cup's Slate, its Table / History… buttons stay at the right, so its table is one click away. Matches opens Today; a picked club is lit with its logo and ×, the club box stays at the right to switch club. The app's name "footykit" sits at the top left. Windows narrower than about 1300 px put the page's buttons under the header, as before.
**Checked automatically:** lint, typecheck, unit (809), Playwright (194). New: e2e/fk106.spec.ts (92 px on 20 pages, Slate in one click from a club, a table and Tools, every old place in ≤ 2 clicks, "More", the club's ×, back / forward, Go anywhere); old breadcrumb / tab tests moved to the two rows (e2e/menu.ts).
**Blocked / ideas added:** none. **Batches still waiting:** C (FK-107) and FK-108.
**Test by hand:** only taste: look at the two rows on a few pages; calendarkit's CK-48 must match this look.

## 2026-12-09 — Batch B: FK-103, FK-104, FK-105

**Built:** v0.116.0 FK-103 (the "vs" / "@" are gone; a mark in each game square's top-left corner, "Home/away:" switch on the Slate's top line: "D · Letter" H / A, the default, and "A · Icon" house / plane), v0.116.1 FK-104 (the competition hover names the competition and round only; a knockout match keeps its tie box), v0.116.2 FK-105 (no stakes tags on cards once every match of the league is played). Live: v0.116.2.
**How I read the gaps (say if any is wrong):** FK-103: the mark is on every game square (Slate strip and last 5, Champions League, league tables, cups, History, World Cup, where H means named first); the hovers say "at home to" / "away at"; the away mark is a warm yellow, home is white. The 7 px the words took stays as room, so every square keeps its place. FK-104: a cup group is a table too, so it is gone from the hover as well. FK-105: "over" is counted at the card's kick-off: a card from before the end still shows the tags it had then.
**Checked automatically:** lint, typecheck, unit (804), Playwright (188, one FK-100 logo test failed once under load and passed on its own). New: e2e/fk103.spec.ts, tests/stakes-over.test.ts; FK-82's test now checks that no table shows.
**Blocked / ideas added:** none. **Batches still waiting:** C (FK-106, FK-107) and FK-108.
**Test by hand:** only taste: on a Slate, try both Home/away looks and pick one.

## 2026-12-09 — Batch A: FK-100, FK-101, FK-102

**Built:** v0.113.0 FK-100 (logos with no disc, full size, a thin light edge so dark crests read), v0.114.0 FK-101 (every match reads home × away; Slate cards were already home-first), v0.115.0 FK-102 (streak and last 5 for every team, both sides the same width, the "×" one straight column).
**How I read the gaps (say if any is wrong):** FK-102 on the Slate: a club you don't follow shows its last 5 played games as squares in the same room as a followed club's window strip (only followed clubs have every match to come, so no windows for them). The day list had to grow from 980 to 1220 px so no team name is cut; the map beside it is narrower (about 560 px on a 1920 px screen). Club calendars now show any opponent's streak too.
**Data:** the snapshot job now reads every other team's own ESPN schedule (about 900 more ESPN requests per run, ~50 s; no Vercel requests) and keeps only the results a shown match needs: the file grows from 132 to 163 KB gzipped.
**No results from ESPN (five grey squares, "no results from the source"):** Americano Campos, Bangu, CA Juventus (its schedule could not be read), Capivariano, Democrata SL, Ferroviária, Itabirito, North EC, Pouso Alegre, URT, Villa Nova-MG. ESPN's open cup slots ("TBD Home") say "Team not known yet".
**FK-100:** no crest looked unreadable in the screenshots; none listed.
**Checked automatically:** unit (802) and Playwright (185) locally; new e2e/batch-a.spec.ts and tests/fk102.test.ts.
**Blocked / ideas added:** none. **Batches still waiting:** B (FK-103, FK-104, FK-105), C (FK-106, FK-107), and FK-108.
**Test by hand:** only taste: is the wider list and smaller map OK on your screen?

## 2026-12-09 — FK-99 (a direct request, for gauntlet GT-33)

**Built:** v0.112.0. FK-99, Slate kit: My Slate for the whiteboard. Nothing changes on screen in footykit. The kit the gauntlet whiteboard loads (`/football/slatekit/`) has new names, none removed or changed, so its API number stays 1:
- the stars' store: `localPicksStore`, `createPicksStore`, `parsePicks`, `PICKS_KEY`, `usePicked`, `usePicks`, type `PicksStore`;
- `slatePickedMatches(data, day, picked)`: the starred matches of a day, any match of the snapshot, in `slateMatches`' shape and day rule (São Paulo time, the day starts at 05:00); `slatePickedDays(data, picked)`: the days with a starred match;
- `SlateMatchCard` draws any match of the snapshot (before: only the followed clubs' matches), and `SlateMatchCard` / `SlateDay` take `picks?` (the store): each card then has its star.
**How I read the gaps:** the work got the ID FK-99 (it was never in the backlog) so gauntlet GT-33's `Blocked:` line can name it. `slatePickedDays` was not asked for; it is what My Slate's arrows need.
**Checked automatically:** unit tests (tests/slate-picked.test.tsx: the list, the day rule, a non-followed club's card, the star on and off) and a browser test through the built kit (e2e/slatekit.spec.ts); the full check is in the commit message.
**Blocked / ideas added / to test by hand:** none.

## 2026-12-08 — Batch B: FK-95, FK-97, FK-98

**Built:** v0.109.0, v0.110.0 and v0.111.0.
- FK-95 (v0.109.0): the menu line is Today · All matches · Clubs · Leagues · Cups · Tools. "All matches" opens the Slate with every match of the day from any page; Today is the list only. Every league and cup has a "Slate" button beside Calendar: only its matches, same cards, and its arrows jump to the next day it plays.
- FK-97 (v0.110.0): every Slate card has a star beside the time. "My Slate" is a button beside "All matches" (All matches | My Slate): only the picked matches of the day; its arrows jump between days with a pick; a day without one says "No matches picked for this day. Click the star on a card."
- FK-98 (v0.111.0): above the cards of every Slate: "Notes · Switch all: PRE LIVE POST · Show notes / Hide all notes", calendarkit's words and rules (notes hidden when the page opens, never remembered, hiding deletes nothing).
**How I read the gaps (say if any is wrong):** FK-95: a league's or cup's Slate shows every match of that competition, also clubs you do not follow (like its Calendar); "All matches" is unchanged (followed clubs). The World Cup has no Slate (its page shows past editions, the app has no matches of it). A competition's Slate opens on today; if it has no match that day it says so and offers two buttons to the nearest days that do. To fit the sixth entry on the header line at 1912 px the date label and the competition box got narrower (nothing is cut; 64 px spare at the tightest page the test measures, a league's Calendar). FK-97: "My Slate" is a switch inside "All matches", not a seventh menu entry (no room on the line); unpicking on "My Slate" removes the card at once; picks are kept in this browser under `fk:picks:v1`. FK-98: the "Hide notes" tick in the header is gone, the bar replaces it; the bar is also there on a day without matches, with Switch all off. On a competition's Slate and "My Slate" the row of days under the header is not shown (its counts are of all matches).
**Checked automatically:** unit tests for the day stepping, which matches each Slate shows, the menu and addresses, the picks store, and Switch all (only that day's matches, every text kept); e2e for every bullet of the three specs (menu entry on 14 pages, league and cup Slates, arrows skipping empty days, a note on both Slates, pick / unpick / reload, a pick re-draws only its star, card still 561 × 96, the bar on all four kinds of Slate, Switch all across Slates and a reload, the copy without the bar, header 92 px with nothing cut on 23 pages). Full check: lint, typecheck, 777 unit tests, 176 of 176 e2e (third full run; see below), version check.
**Needs your attention:** (1) I did not open the gauntlet's backup code: the picks are "in the same backup as the notes" only because PROJECT.md says that backup saves every localStorage key. (2) The first full e2e run had 3 failures, all older tests whose expectations had to follow the change (the menu has six entries; the kit-against-site comparison now ignores the star, which the gauntlet's cards do not have); fixed. (3) On the next full run one new test failed once ("a pick re-draws only its star"): its watcher also counted the header's date box, which the page was still updating as the day's live data arrived, not the pick; the test now lets the page settle and rests the pointer on the star first (10 of 10 after that, 7 of 8 before). (4) Older tests that clicked Today › Slate or the "Hide notes" tick now click "All matches" and "Show notes".
**Blocked:** nothing. **Ideas added:** none. **Batches still waiting:** none, the backlog is empty.
**Test by hand:** nothing that a script could do. Only taste: is "All matches" the right name, and is the star easy enough to see and hit beside the time?

## 2026-12-08 — Batch A: FK-93, FK-94, FK-96

**Built:** v0.103.0, v0.104.0 and v0.105.0.
- FK-93 (v0.103.0): on the Slate's last / next games squares a played game shows its result all the time. "Results: Score · Bar · Colour" on the Slate's top line switches between the three looks: the score under the badge in green / grey / red; a thin coloured bar under the badge (score on hover); the whole square coloured with the score. The border still says the competition. The hover now says it in words ("won 2-1 vs Inter").
- FK-94 (v0.104.0): on a Slate card the small place beside a team is its place in the match's own competition, with that competition's small icon in front (Arsenal in a Champions League match: "3rd", not "1st"). "Place: this competition · home league" on the Slate's top line switches it. The hover says both ("Arsenal: 1st in the Premier League · 3rd in the Champions League") and which one the number is; a click opens that table with the team's row outlined.
- FK-96 (v0.105.0): the Champions League table's match boxes show the other team's logo instead of its three letters; same box size, full name in the hover.
**How I read the gaps (say if any is wrong):** FK-93: a first visit sees "Score" (the first look in the spec); the old solid colour fill is gone, "Colour" is a softer tint so the score reads on it; the square of the card's own match shows its score too once played; a game decided on penalties stays a draw (as on the form line) and the hover adds "then won 4-3 on penalties"; two games in one window share the slot with a smaller score. FK-94: only Slate cards changed (list rows and the club calendar keep the home league place); the switch is remembered in this browser; a cup group match shows the place in the team's group; the place is the table's place now, as before. FK-96: only the Champions League table (league, cup, History and World Cup boxes keep letters).
**Checked automatically:** unit tests for the result and score per square (home, away, penalties) and for which place a match shows in each switch position (league, Champions League league phase, cup group, knockout, team with no table); e2e for each look on a played square and not on a future one, the card size (561 × 96 in every look), the Place switch, hover and click, and all 288 boxes (logo with the team's name, no code, same size). Full check: lint, typecheck, 743 unit tests, 169 of 169 e2e, version check.
**Needs your attention:** two older tests had to change with FK-93 (the square is 27 px tall in the Score and Colour looks, was 21; the fill-by-result check now runs in the Colour look). On a window narrow enough for one column of cards the two switches wrap the Slate's top line onto a second line (not tested; the app is for a full-size window).
**Blocked:** nothing. **Ideas added:** none. **Batches still waiting:** Batch B (FK-95, FK-97, FK-98).
**Test by hand:** FK-93: open the Slate on a day with results behind it, click Score, Bar and Colour and tell me which look to keep (which one reads best is a matter of taste, a script can't judge it); the other two are then deleted.

**Later the same day (owner picked the look):** none of the three FK-93 looks was good enough (the bar was weak, the colour fill muddy on the dark card). From four new drawings the owner picked the "score tab": a solid green, grey or red tab along the bottom of a played square with the score in dark numbers, the badge above on plain grey, the competition border around all of it. Shipped as v0.106.0 as the only look; the "Results" switch and the three looks are deleted. Checked by e2e (tab colour per result, dark numbers, tab under the badge and inside the border, card still 561 × 96, no switch).

**Later again (v0.107.0):** the owner asked for a switch between drawing C and drawing E to compare them live. "Results: C · Pill | E · Score" is on the Slate's top line: C is the square as it always was with a solid green, grey or red pill under it holding the score; E is the first version's look (the fifth row of the drawings: the score under the badge in coloured numbers). A first visit sees C. The score tab (v0.106.0) is gone. Checked by e2e for both looks. Waiting on the owner: which of the two to keep.

**Decided (v0.108.0):** after comparing C and E live the owner first said to keep C, then that A (the score tab of v0.106.0) was better. A is the only look now; the "Results" switch, C and E are deleted. C alone was built and tested but never pushed.

## 2026-12-07 — Batch A: FK-92

**Built:** v0.102.0.
- FK-92: the "Left" column is gone from the Champions League table. Pointing at a match box now also says the other team's place ("Shakhtar Donetsk: pot 3, 26th in the table now"), so nothing the old column told you is lost. The simulator never had this column, so nothing changed there.
**How I read the gaps (say if any is wrong):** the freed width went to the match boxes, not to the number columns: the 8 boxes share exactly the width the old column had (it got narrower as games ran out, so the boxes do too: 78px wide with 4 games left, 73px with 3, 58px at the end). The table is as wide as before at every matchday, so the rail shows exactly when it did. The place is on every box's hover, also for games already played.
**Checked automatically:** e2e at 1920 × 900 (no "Left" heading, the rail still beside the table at full width, each of the leader's 8 boxes names the other team's pot and its real place in the table) and a unit test on the box width. Full check: lint, typecheck, 730 unit tests and the version check passed; e2e 158 of 160.
**Needs your attention:** 2 e2e tests fail on this computer, both speed limits on the World Cup page (opening its groups took 120–143 ms, the limit is 100 ms): "fast: on 2026…" in wc-quality.spec.ts every time, "click to screen in under 100 ms" in nav.spec.ts once in two runs. They fail the same way on yesterday's commit without FK-92 (I ran it), so this batch did not cause them; I have not found the cause and did not change the tests.
**Blocked:** nothing. **Ideas added:** none. **Batches still waiting:** none, the backlog is empty.
**Test by hand:** nothing.
**Later the same day (owner said yes):** the cause of the 2 failing speed tests is the computer, not the app. The same click took 59 to 145 ms six times in a row, and 43 to 49 ms once the processor was awake; most of the time is the browser laying out the 1,900 parts of the Groups view. Both tests now time each click three times and count the fastest, limit still 100 ms (`e2e/timing.ts`). They passed 10 runs out of 10 after that. A slowdown that only shows on a cold first click would no longer fail them.

## 2026-12-06 — Batch F: FK-88, FK-90

**Built:** v0.100.0 and v0.101.0.
- FK-88 (v0.100.0): pointing at any part of a team's row turns the rail into that team's picture: its place and points in a plain sentence; for 9th–24th the two teams it could play in the play-off and the two top-8 teams after; for 1st–8th the two play-offs it waits for; for 25th–36th "Out as it stands" and how many points it is behind 24th place; then its games left (date, home or away, opponent, the opponent's place and last 5). It stays when the pointer leaves the table; × brings the 8 pairings back. Both were waiting only for FK-87, which shipped (v0.98.0), so they unblocked in this run.
- FK-90 (v0.101.0): the bottom of the rail lists 2025-26 (8th ended on 16 pts · 24th on 9) and 2024-25 (16 and 11), worked out from the History files; a click opens that season in History. A season whose league phase is not whole in the data shows no line; with none, no block.
**How I read the gaps (say if any is wrong):** the related places still light up only while the pointer is on the #, not on the rest of the row (one row handler feeds both). The rail follows a row after the pointer rests on it for a tenth of a second, so crossing other rows on the way to the rail does not change the team. The play-off opponent is drawn, so the rail shows "X or Y". The past-seasons block also shows under a team's picture. The dates of the games left are Google links, like the squares.
**Checked automatically:** unit tests (every team's picture against the table; the past points equal the 8th and 24th rows of ESPN's final tables for both seasons; broken data gives nothing) and e2e at 1920 × 900 (10th, 5th and 30th rows, pointer into the rail, a link, ×, 1280 without rail, History data missing). Full check passed: lint, typecheck, 728 unit tests, 158 e2e tests.
**Blocked:** nothing. **Ideas added:** none. **Batches still waiting:** none, the backlog is empty.
**Test by hand:** whether moving from a row to the rail feels right (feel only).

## 2026-12-06 — Batch E: FK-87, FK-89

**Built:** v0.98.0, v0.98.1 and v0.99.0.
- FK-87 (v0.98.0, fix v0.98.1): on a wide screen a rail right of the Champions League table shows "if the league phase ended now": for each play-off section, each seeded team (marked S) v the two teams it could draw, then the two top-8 teams waiting. A few plain lines on top explain it. It stays in view below the header while the 36 rows scroll. It is the same data as the knockout section under the table (one function feeds both). It shows only when the whole table and the rail fit side by side; otherwise (1280 wide, phones) nothing changes. No rail on Pots or once the league phase is over.
- FK-89 (v0.99.0): a "Can finish" column (for example "1st–19th") from matchday 5 until the league phase ends, by points only, in the zone's colour when the whole range is in one zone. The hover says it in sentences.
**Fixed before release (v0.98.1):** if a rail line was wider than the rail, the page went blank (at the eve of matchday 8). Lines now wrap, and the rail uses the free room up to 460 px.
**How I read the gaps (say if any is wrong):** 9th–16th v 23rd/24th is drawn, so each rail line shows "v X or Y", not one guessed opponent. The column counts as part of the table, so it can push the rail under the table.
**Checked automatically:** unit tests (rail data matches the table's places; every 2025-26 final place inside every range shown after matchdays 5, 6 and 7; ranges agree with every stakes chip; 500 random finishes) and e2e (rail beside the table and in view at row 36, 1280 / phone / final table / Pots without it, no sideways scroll with Stakes and "Can finish" on). Full check passed: lint, typecheck, 715 unit tests, 152 e2e tests.
**Blocked:** nothing. **Ideas added:** none.
**Batches still waiting:** F (FK-88, FK-90; their wait on FK-87 is over: they unblock when Batch F is built).
**Test by hand:** whether the rail feels right beside the table (feel only).

## 2026-12-06 — Batch D: FK-83

**Built:** v0.97.0.
- FK-83 (v0.97.0): every 2026 World Cup knockout card shows, under each team, its days since its last match and the straight-line distance from that stadium ("4 days' rest · 2,171 km", or "same stadium"). The team with at least one more day of rest gets an orange "+1 day"; the hover says it all in plain sentences (last match, opponent, stadium, days, km). The Simulator follows the picked teams, and the thirds race's "round of 32 as it stands" shows each team's rest from its last group match. Editions without stadium data (all before 2026) show nothing.
**How I read the gaps (say if any is wrong):** a day of rest is counted from the dates (match on the 30th, next on the 4th = 5 days), not from kick-off hours; "+1 day" means at least one calendar day more. Distances are in a straight line between stadiums, not by road. The cards got taller (the bracket already scrolled down before); it still fits the width at 1920 with no sideways scroll.
**Checked automatically:** unit tests (rest and km for six 2026 knockout matches against hand-checked dates and great-circle distances, every knockout match has both lines, the simulator's picked teams, no data = nothing) and e2e (a round-of-16 card, 2022 shows none, a simulator pick moves the line, the race's round of 32, no sideways scroll). Full check passed: lint, typecheck, 698 unit tests, 143 e2e tests.
**Blocked:** nothing. **Ideas added:** none.
**Batches still waiting:** E (FK-87, FK-89), F (FK-88, FK-90; blocked on FK-87).
**Test by hand:** whether the taller cards feel right on the bracket (feel only).

## 2026-12-06 — Batch C: FK-84, FK-86, FK-91

**Built:** v0.94.0, v0.95.0, v0.96.0 and v0.96.1.
- FK-84 (v0.94.0): a small orange label marks big days in the club Calendar and List, the League view (List and Calendar) and the day strip: cup finals (super cups too), each league's last round, the 8 Champions League matchdays and transfer deadline days. Pointing at it says why in one sentence; a click opens that day's Slate, and back returns. A day with several reasons shows the first and "+2". The label is left out of copied images. FIFA windows are as before.
- FK-86 (v0.95.0): the border of each last / next games square on the Slate says the competition: one grey for every league match (played or to come), a colour per cup (Libertadores gold, Sudamericana pink, Copa do Brasil turquoise, state championships violet...). This match keeps its blue. The hover names each game's competition; the ⓘ key lists every colour with its cup. Cards stay 561 × 96, copies and the gauntlet's Slate kit show the same borders.
- FK-91 (v0.96.0): every match link searches Google for "Home vs Away Mon D YYYY -ai". History and the World Cup pages had their own copies of the link; they now use the same one.
- v0.96.1: two old tests updated (a List test read the new label as part of the date; link tests expected the old text).
**How I read the gaps (say if any is wrong):** transfer deadlines are in `config/transferDeadlines.ts`, for you to confirm: Sep 1 2026 (all five European leagues, from premierleague.com; one tracker says the Bundesliga closed Aug 31), Feb 1 2027 (Premier League, Serie A, Bundesliga, Ligue 1; not official sources), Mar 2 2027 (Brasileirão, CBF calendar via CNN Brasil). Left out: LaLiga's January close (sources say Feb 1 or 2) and the Brasileirão's 2026 windows (not found). A league's last round shows once its whole season is fixtured. "Playoffs - Final" counts as the competition's final ("Mineiro final"); "Taça Guanabara - Final" keeps its own name. The cup colours are a first try for you to judge.
**Checked automatically:** unit tests (every big day's date comes from a match or the config with its source; every cup has its own colour, none close to the result / blue / league grey colours, a Brazilian club's cups far apart; the exact "-ai" search and a scan that no other code builds a Google search) and e2e for all three. Full check passed: lint, typecheck, 686 unit tests, 139 e2e tests.
**Blocked:** nothing. **Ideas added:** none.
**Batches still waiting:** D (FK-83), E (FK-87, FK-89), F (FK-88, FK-90; blocked on FK-87).
**Test by hand:** click one match link and check that Google shows the match on top (Google's page can't be tested automatically); judge the cup colours live (feel only).

## 2026-12-06 — Batch B: FK-81, FK-82

**Built:** v0.92.0, v0.93.0 and v0.93.1.
- FK-81 (v0.92.0): league tables have a switch: Main (today's table), Home / Away, and vs top / bottom half (the top half is 1st–10th of the table shown, so it follows the ◀ ▶ round). Hovering a played, won, drawn or lost number (or a set's points) lists those games: date, opponent, result and score, each a Google link. A click keeps the list open until Escape or a click elsewhere.
- FK-81 fix (v0.93.1): the switch first used the chip-row style, which the Leagues page must not have (a FK-75 test caught it in the full check before the push).
- FK-82 (v0.93.0): hovering a match's competition icon shows the round as before and, under it, the league table or group with both teams lit (the Champions League's 36 teams in two columns), or the knockout tie: both legs, the score over the two games, who went through. It closes as soon as the pointer leaves. Clicking opens the League view with those two rows, or that tie, outlined.
**How I read the gaps (say if any is wrong):** tables in the pop-up are ESPN's, like Quick standings. A competition phase with no table in the data (a state championship's first phase) shows only the round line, never a guess. The outline is not kept in the address.
**Checked automatically:** unit tests (home + away and both halves add up to the Main record in every league, now and 3 rounds back; table / group / tie / super cup / no-table cases) and e2e for both items. Full check passed: lint, typecheck, 668 unit tests, 136 e2e tests.
**Blocked:** nothing. **Ideas added:** none.
**Batches still waiting:** C (FK-84, FK-86, FK-91), D (FK-83), E (FK-87, FK-89), F (FK-88, FK-90; blocked on FK-87).
**Test by hand:** whether the pop-ups feel right live (feel only).

## 2026-12-05 — Batch A: FK-80, FK-85

**Built:** v0.90.0 and v0.91.0.
- FK-80 (v0.90.0): each match in a club's calendar has a second line for the opponent: its crest, its league place, its current run (for example "L1": one defeat in a row; hover it to see the games) and its windows before and after the match (free, league or cup). If a cell ever has no room for the line, the same facts show in the match's hover instead. At 1920 × 900 the month fits with no scroll bar.
- FK-85 (v0.91.0): the header above a club's Calendar and List now says "1st in the Premier League" and "9-0-1 won-drew-lost". Clicking the place opens the Premier League table with that club's row outlined; clicking the record opens the club's List. The header is no taller than before.
**Earlier try:** the saved half-done FK-80 was used. Its browser test had failed because the first played match it picked was Arsenal at Fleetwood (League One, so no league place to show), not because of the app; the test now picks opponents that are in a league table.
**How I read the gaps (say if any is wrong):** an opponent outside the six league tables (Fleetwood, a European club) shows its crest and windows but no place, and a run only for clubs footykit follows. The address of an outlined table is `?view=table&league=eng.1&team=359`.
**Checked automatically:** e2e for both items (places equal the league table's, the streak popup opens, no scroll bar, the outlined row, the List opens), unit tests for the record and the address. Full check passed: lint, typecheck, 644 unit tests, 134 e2e tests.
**Blocked:** nothing. **Ideas added:** none.
**Batches still waiting:** B (FK-81, FK-82), C (FK-84, FK-86, FK-91), D (FK-83), E (FK-87, FK-89), F (FK-88, FK-90).
**Test by hand:** whether the opponent line reads well on the live calendar (feel only).

## 2026-12-05 — FK-78, FK-79 (run stopped by the owner after FK-79)

**Built:** v0.88.0 and v0.89.0.
- FK-78 (v0.88.0): the season series popup has ◀ season ▶ in its header. ◀ shows the same two clubs' meetings in each of the two seasons before, in every competition that has free past data (League, Copa do Brasil, Libertadores...). Every card searches that match on Google in a new tab. Games from a past knockout tie are purple, with a line saying who went through and a "View tie" button. It opens that season in History with the tie outlined. A pair that didn't meet says so. Competitions both clubs play this season that have no past data (for example a state championship) are named. Past seasons load only on the first ◀, so the site is no slower.
- FK-78 fix: the popup could open past the bottom of the window, so its lower part could not be reached. It now goes above the chip when there is no room below.
- FK-79 (v0.89.0): in the six leagues a team gets a tag only when something is settled for sure: Champions, Top 4 ✓ (or another zone), Safe ✓, Relegated, "16th or lower", or "No top 5" when a place can't be reached any more. Slate cards show short words (Champs, Top 4, Safe, Down, No 5) beside the team, and the hover says it in a full sentence. League tables show the full words. A league match whose result can settle something for its two teams has a yellow ⚑ chip, and the hover says which result settles what ("If Liverpool win: Liverpool are the champions..."). The League view has a "Today in the <league>" strip listing those matches; when nothing is at stake there is no strip. The ⓘ key explains the tags.
**How I read the gaps (say if any is wrong):**
- Points only. A team that could end level on points counts as a risk, so a tag shows only when even a tie can't change it. No "must win" chips.
- Zones marked "only with some outcomes" (for example England's 5th place) get no "secured" tag. Brazil's "Top 11" means a Sudamericana place or better.
- The chip on a match counts only what that match settles for its own two teams. When other teams' fates were counted too, almost every Brasileirão match had a chip.
- A card's tags describe the match going in: results from the league's earlier days count, and the same day's results don't.
**Checked automatically:** FK-79 gets the real 2024-25 Premier League dates right to the day: Southampton relegated 6 April, Leicester 20 April, Ipswich 26 April, Liverpool champions 27 April (a win or a draw against Spurs; a defeat would not have done it). Across 7 recorded seasons (England, Spain, Italy, Germany, France, Brazil), every tag shown on any day held at the real end of the season and in 20 random finishes from that day. e2e: tags and chips on the Slate and the table, the card still 561 × 96, the strip lists exactly the matches with a chip, and there is no strip when nothing is at stake. FK-78: unit tests on the real history files, and e2e for ◀ ▶, Google links, "View tie" opening History on the tie, and "did not meet". The full suite passed for both (one World Cup timing test was 102 ms against its 100 ms limit in the full parallel run, and 63 ms when run alone).
**Not built (owner's change of plan, 2026-12-05):** FK-80 to FK-91 stay in the backlog untouched. FK-80 was half built when the run stopped, and nothing of it is committed.
**Blocked:** nothing new. **Ideas added:** none.
**Test by hand:** whether the tag and chip words read well on the live Slate (feel only).

## 2026-11-21 — FK-76, FK-77 (added on GitHub during the same run)

**Built:** v0.87.0. Nothing changes on screen in footykit.
- FK-76 — footykit now serves its Slate as a kit, the same way calendarkit does. The build writes three files under /football/slatekit/: one module, its stylesheet, and manifest.json (api 1, the version, and the two files' addresses), which is never cached. It answers at /slatekit/manifest.json on footykit's own address and at /football/slatekit/manifest.json through gauntlet. The kit holds the whole-day Slate (SlateDay) exactly as gauntlet uses it today, the data loader, the notes store and the card sizes. React is not inside: gauntlet hands over its own before loading the kit (as it does for calendarkit's, under the name `__footykitHost`).
- FK-77 — The kit also gives one match's card on its own (`SlateMatchCard`) and the day's list of matches (`slateMatches`: each match's id and its start as an exact instant, in start order). The single card is the very card the Slate is made of (one card code), 561 × 96, live score included when asked for. The whole-day Slate works as before.
**The day rule (you asked me to say):** footykit's own Slate uses another rule than the one in the spec. Today it shows the matches that start on the day in the viewer's own time zone, counted from midnight. I changed nothing there. The kit's new list uses your rule: São Paulo time, and a start before 05:00 counts for the day before (04:30 → the day before; 05:00 → that day). For football the two rules give the same matches whenever you are on São Paulo time, because no match starts between midnight and 05:00. `slateDayOf` is also in the kit so gauntlet can put NBA games on days by the same rule.
**How I read the gaps in the specs (say if any is wrong):**
- FK-76, everything calendarkit's kit does had a clear match here; nothing is blocked.
- FK-77, a match with no kick-off time yet has no exact instant, so it stays on the day footykit shows it and is marked `timeUnknown`.
- FK-77, several single cards with live scores on share one request per day instead of each sending its own.
- Not new, but you may not know: the Slate that gauntlet gets (whole day or single card) has never shown the small tags beside the teams ("UCL▸", "3rd"); the site's own Slate does. I left that as it was.
- The guide for gauntlet is updated: docs/slate-in-gauntlet.md (how to load the kit, the single card, the day list).
**Blocked:** nothing. **The backlog is empty.**
**Ideas added:** none.
**Checked automatically:** 4 unit tests that build the kit and read what it wrote (the manifest has api, version, js and css and the files exist; one module with every name a host uses; React not inside; no-cache on both addresses), 17 unit tests for the day list and the single card (start order, exact instants, the 05:00 rule, other time zones, a single card equals its card in the Slate for all 20 matches of the test day, no request at rest, shared live requests), and 3 browser tests (e2e/slatekit.spec.ts: the manifest and its files answer; the module imports in a blank page with its own React and draws the same cards as the site's Slate; one card alone is the same size and content as on the site). The same 3 browser tests were then run against the live site (`npm run e2e:live-kit`); the result is in the session's final message.
**Test by hand:** nothing in footykit. The whiteboard side is gauntlet's GT-14 and GT-21.

## 2026-11-21 — FK-75, the rest (answered on GitHub during the same run)

**Built:** v0.86.0. FK-75 is finished and out of the backlog.
- Leagues, Cups and Tools now have their controls in the tabs row too. The header is 92 px tall on every page and nothing sits under its line.
- The row of league / competition buttons is one box that looks and works like the club box: same height and style, the open league or competition in it with its logo. Click it to see them all; type to filter ("bundes" leaves Bundesliga); ↑ ↓ and Enter pick; Esc closes.
- Leagues, left to right: the five tabs · league box · Table / Relegation / Calendar / Simulator / History · Day / Week and the dates (on Calendar only).
- Cups: the five tabs · competition box · the World Cup's year box (only when the World Cup is open) · the views.
- Tools: the five tabs · competition box · "Trailing".
- The controls stay in the tabs row on every view of a page. Today's strip of day boxes and a club's title row stay where they are, as you said.
- Room left in the tabs row at 1912 px: Leagues' Calendar 44 px (the tightest), a cup's Calendar 119 px, a club's month 245 px, everything else 350 px or more.
**How I read the gaps in the spec (say if any is wrong):**
- Each box lists exactly what the buttons listed, in the same order: 6 leagues; 11 competitions on Cups (Champions League first, World Cup last); 15 on Tools.
- The World Cup has no logo file, so its box shows a small 🏆.
- A window narrower than the row needs (Leagues about 1880 px wide, Cups about 1800, Clubs about 1690) keeps that page's controls in a row under the header instead of cutting them off. One rule per page, so they never jump between views.
- The "WHAT" / "HOW" labels are gone on every page at full size.
**Blocked:** nothing. **The backlog is empty.**
**Ideas added:** none.
**Checked automatically:** 12 new unit tests (the box: list, filter, click, Enter, Esc, arrows; each box's list equals the old buttons' list; one answer per page at every width) and 3 new browser tests at 1912 × 913 (Leagues on Calendar, Cups with the World Cup open, Tools: header 92 px, no control row under the line, the box lists everything that had a button, picking one opens it), plus the every-page test now covering 20 pages of all five places. Older browser tests updated to pick from the box. 596 unit tests and 126 browser tests pass.
**Test by hand:** look at Leagues → Calendar: the tabs row is nearly full there (44 px spare). Say if it feels crowded (looks can't be automated).

## 2026-11-21 — FK-61, FK-68 (unblocked on GitHub while FK-75 was being built)

**Built:** v0.85.0.
- FK-61 — Countdown button. The Slate's header has "⏱ Countdown", to the left of "Pop out live scores". It opens halftime-timer in a new tab on a timer that ends at the first match's kick-off, named like "First match · Man City–Fulham 09:30" (the time is in your time zone). Once the first match has started it counts to the next match that hasn't, named "Next match · Nice–PSG 13:15". With no match left the button is greyed out and its hover says "No more matches today".
- FK-68 — Full matches of the 2022 World Cup. 12 of the 64 matches have a ▶ (same places as 2026's: group squares, bracket cards, simulator rows). 7 open FIFA's own site, hover "Full match on FIFA+": Argentina's seven matches (v Saudi Arabia, v Mexico, v Poland, v Australia, v Netherlands, v Croatia, and the final v France). 5 open FIFA's YouTube, hover "Full match on FIFA's YouTube": Japan v Spain, South Korea v Portugal, Brazil v South Korea, Morocco v Spain, Croatia v Brazil. The other 52 matches have no ▶: FIFA shows no free full replay of them on either site.
**What I found for FK-68:** cxm-api.fifa.com can be read now. FIFA's video sitemap lists all 32,197 of its videos with titles and lengths; only 7 are full matches of the 2022 World Cup. FIFA's YouTube channel (all 12,568 uploads, its 1,297 live videos and its "historic World Cup games" playlist were listed) has 8, of which 3 are matches FIFA+ also has. Every one of the 12 addresses answers (and all 104 of 2026's).
**How I read the gaps in the specs (say if any is wrong):**
- FK-61, the timer's end is sent as the kick-off in UTC ("2026-11-21T12:30:00Z"); halftime-timer's README accepts "Z" as an offset, and the same match always gives the same link, so the timer is reused, not added twice.
- FK-61, team names are the short ones the Slate shows ("Man City", not "Manchester City"). A postponed or cancelled match, or one with no kick-off time yet, is never the target.
- FK-61, a day with no match at all has no Slate header, so it has no button (the page already says "No matches today").
- FK-68, 2026's videos file now holds full addresses too (one file shape for both years), as the spec asked.
- FK-68, a "full match" must be at least 90 minutes long, so a clip with "full match" in its title is never linked.
**Seen on the way (not built, not added to the ideas list because you didn't ask for it):** FIFA+ has free full replays of all 64 matches of 2018, 2006 and 1998, 63 of 2014 and 2010, 59 of 2002, 52 of 1994 and 1990, and fewer for older World Cups. The same script could give those editions their ▶.
**Blocked:** nothing new. FK-75 still waits on your answer for Leagues, Cups and Tools (see the report below).
**Ideas added:** none.
**Checked automatically:** 6 new unit tests for the countdown (tests/countdown-link.test.ts), 10 new unit tests for the 2022 videos (titles, pairing, FIFA+ before YouTube, the file's shape, the ▶ with each title and with none), 3 new browser tests for the button (e2e/fk61.spec.ts) and 1 for the 2022 ▶ links (the final's link is the FIFA+ page). The data check `npm run check-wc-videos` asked every address: 12 of 12 (2022) and 104 of 104 (2026) answer. 585 unit tests pass; 122 of 123 browser tests pass (the same touchy World Cup speed test as below read 131 ms once, limit 100).
**Test by hand:**
1. On the 2022 World Cup's bracket, click the ▶ on the final. Does the full match play without paying or signing in? (A script can't watch a video.)
2. On today's Slate, click "⏱ Countdown". Does halftime-timer open with the right match and time? (halftime-timer's own page is outside this repo's tests.)

## 2026-11-21 — FK-75, first part (FK-61, FK-63, FK-68 still blocked)

**Built:** v0.84.0, FK-75 on Today and Clubs.
- The header is still 92 px tall with its two rows. On Today and Clubs the controls now sit in the tabs row, to the right of Today / Clubs / Leagues / Cups / Tools, and nothing is under the header line.
- Clubs, left to right: the five tabs · "All clubs" · the club box · Calendar / List · 1 week / 2 weeks / Month · the arrows with the month name and Today. On a club's List the "Rest days" tick box comes last.
- "All clubs" replaces the small ×. It is always on screen on Clubs. One click goes back to every club. It is lit when no club is open.
- Today: List / Slate · the arrows with the day, the date box and Today · "Hide notes" on the Slate.
- The "WHAT" and "HOW" labels are gone on these two pages.
- A club's month at 1912 × 913: the calendar now starts 46 px higher (116 px from the top, was 162), and that height went to the day boxes. The page doesn't scroll.
**How I read the gaps in the spec (say if any is wrong):**
- "Page" = one of the five tabs. Leagues fits on four of its five views and not on Calendar, so I left all of Leagues alone rather than have its controls jump under the line when Calendar is picked.
- A window too narrow to hold everything on one line (under about 1650 px wide) keeps the controls under the header, as before, instead of cutting them off.
- The spec doesn't mention them, so they stay: Today's strip of day boxes under the line, and a club's title row (crest, name, month). calendarkit's mock C has no title row.
- The header still starts 16 px below the window's top edge (calendarkit removed that gap in CK-33; the spec here doesn't ask for it).
**Blocked:** FK-75 stays in the backlog for Leagues, Cups and Tools. The tabs row has 1348 px free; Leagues needs 1622 (Calendar view), Cups 1667, Tools about 1730. It needs your answer: what should those three pages do (for example, one dropdown box for the league / competition, like the club box), and do the day strip and the club's title row stay? FK-61, FK-63 and FK-68 were skipped as blocked.
**Ideas added:** none.
**Checked automatically:** 2 new unit tests (which pages have their controls in the header; a narrow window doesn't) and 4 new browser tests (e2e/fk75.spec.ts: Palmeiras's month at 1912 × 913: header 92 px, no control row under the line, nothing cut or overlapping, "All clubs" leaves the club and is lit, no page scroll; every Today and Clubs page; the controls work from the header; the narrow window). Older browser tests updated for the button that replaced the ×. 569 unit tests pass; 118 of 119 browser tests pass. The one that fails now and then is the older World Cup speed test (limit 100 ms): it read 101 to 127 ms in 3 of 9 runs alone, and 106 ms in 1 of 6 runs on the code from before this change, so it is the test being touchy on this computer, not this change (the World Cup page was not touched).
**Test by hand:** look at Today and a club's month and say if the tabs row reads well (looks can't be automated).

## 2026-11-21 — FK-72, FK-73, FK-74 (FK-61, FK-63, FK-68 still blocked)

**Built:** v0.83.0.
- FK-72 — Relegation race. Leagues → pick a league → "Relegation" (also a "Relegation race" button on the league table, the breadcrumb, and "Go anywhere": type "brasileirao relegation"). On top, the rules in plain words: how many go down and which places, the play-off place (Bundesliga, Ligue 1), what decides between teams with the same points (in order), and "Right now" with the real teams on the line (Brasileirão: "Internacional is 16th with 38 points. It is the last safe team. Corinthians is 17th with 37 points… needs 1 more point to catch Internacional."). Then a table: place, team, where it stands (In the drop zone / Play-off place / Close to the drop zone), points, the gap in words ("1 point from safety", "3 points above the drop zone"), games left, last 5 and next 3 as squares. Under it, the games these teams still play against each other, with date and time.
- FK-73 — Stadium on Slate cards. Every card has a new line under the two teams: stadium and city. When the home team is not at its usual stadium: "⚠ Not their stadium · 55 km from home" (hover: "Santos usually play at home at Estádio Vila Belmiro, Santos. This match is at …, 55 km away."). A neutral-venue match says "Neutral ground". No reason is shown. The gauntlet's football Slate gets the same line by itself (it is the same card).
- FK-74 — Edition dropdown. The World Cup's 23 year chips are now one dropdown showing the open edition, listing all of them newest first, with ◀ (the edition before) and ▶ (the edition after). Switching is as fast as before (measured 56 ms). A competition's History has the same dropdown for its season.
**How I read the gaps in the specs (say if any is wrong):**
- FK-72, who is listed: teams in a place that goes down, plus teams close above by the Z4 tag's rule (1 point in a team's first 8 games, then 3). For the Bundesliga and Ligue 1 the team in the play-off place (16th) is always listed too, with its own label; the spec did not say, and a relegation page without it would be wrong. Its gap, like a drop-zone team's, is to the last fully safe team (15th).
- FK-72, places use the league table's tie-breakers (a team level on points with the zone is in or out by them), so the page always agrees with the table; the Z4 tag itself still counts points only.
- FK-72, the play-off: the page says the 16th "plays 2 more games against a team from the league below" and does not say which team, because that is not in the researched config.
- FK-72, odds: nothing on screen. The column's spot is marked in the code, between "Games left" and "Last 5 · next 3" (IDEAS I-15).
- FK-73, usual stadium: the one with more than half of the team's home matches this season, and at least 3 of them (neutral-venue and cancelled matches not counted). With fewer (cup opponents footykit only sees once or twice) there is no flag. The same stadium under two ESPN spellings counts as one. A hand override goes in `config/homeGrounds.ts` (empty today).
- FK-73, distance: straight line between the two stadiums; left off when footykit has no coordinates for one of them or they are under 1 km apart.
- FK-73, the card is 18 px taller (561 × 96, was 561 × 78): the stadium line had no room inside the old card. It no longer has calendarkit's height, which matters for the combined Slate (GT-14).
- FK-74, History: the season dropdown was added; the champions list under it stays, because it also shows who won each season, and a click on it still opens that season.
**Blocked:** nothing new. FK-61 (waits for halftime-timer HT-1), FK-63 (no publishable bookmaker odds) and FK-68 (FIFA+ pages can't be listed) were skipped as blocked.
**Ideas added:** none.
**Checked automatically:** 37 new unit tests (tests/relegation.test.ts: the closeness rule by round, gaps, games left, play-off place, the recorded Brasileirão and Bundesliga, every tie-break line has a plain twin, the rules box for all six leagues, the address and Go anywhere; tests/home-ground.test.ts: usual ground, too few matches, two spellings, override, distance, neutral ground, Santos v Grêmio on Nov 23 at 55 km; tests/edition-picker.test.tsx: newest first, neighbours, pick, Escape, ◀ ▶) and 3 new browser tests (e2e/backlog-72-74.spec.ts), plus the older browser tests updated for the dropdown and the taller card. 567 unit tests and 115 browser tests pass. One older browser test (World Cup speed, limit 100 ms) read 143 ms once while every test ran at the same time, and 56 ms alone and on the next full run.
**Test by hand:** read the relegation page's rules box once and say if any line needs a second read; look at the Slate's new stadium line and say if the taller card is fine (reading ease and looks can't be automated).

## 2026-11-20 — FK-71

**Built:** v0.82.0 FK-71 — World Cup thirds race (2026; any later edition with a pairing table for thirds gets it by itself).
- A switch beside the edition's title: "After matchday 1 / After matchday 2 / Final" (in the address as `&at=1` / `&at=2`). Final is the default and is today's view. Picked from the Bracket, it opens the Groups.
- Groups at a past point: every table as it stood (the later matches show as "–"), a "For sure?" column with Through / Out / Open, the two or four matches still to play under each group (teams, date, time, city), the third-placed teams ranked with a thick line under the 8th and a status each, and "Round of 32 as it stands" (16 pairings, each side labelled "1st of Group A", "3rd of Group C", marked as not real fixtures).
- "Who next?" on every row: for each place the team can still finish, who it would play (the slot, and who that is right now), which side of the bracket, and for 3rd place whether that 3rd is in the best eight right now and which group winners it could meet. Places it can't reach are not shown.
- Simulator from a point: opened at "After matchday 2" it has matchdays 1–2 as played and matchday 3 and the knockouts empty; picks re-rank the thirds, update the statuses, the first round "as it stands" and the matchups. Its picks are kept apart from the ordinary simulator's. "Start again from after matchday N" empties the later matches again; "Reset to real results" fills everything.
- "Rules" button beside the switch: who goes on, teams level on points, how thirds are ranked, who plays who (the 495-row table), what Through / Out / Open mean. One short sentence per line, with examples worked out from the edition's own results (2026: Senegal 8th best third and through, Iran 9th and out, on goal difference; Canada above Bosnia and Herzegovina after a 1–1 draw, on goal difference).
**How "certain" is worked out:** every win / draw / loss of a group's matches left is tried. A status counts only on what points alone settle, plus the match between two teams level on points (2026's first tie-breaker). Anything goal difference could still decide stays Open, because any score is possible. So Through and Out are never wrong (checked against 500 random sets of results), but a case only an exact goal count would settle shows Open a little longer than a full proof would. After matchday 2 of 2026: 7 teams Through, 5 Out, 36 Open; no third place was certain yet.
**Not done, and why:**
- "A running edition defaults to now": no edition in the data has unplayed matches, so there is nothing to default to; Final is always the default.
- Editions before 2026 are left alone (no switch, no Rules button): the spec made them optional, and their tables are shown in the official final order, which can't be rewound without ranking rules for each era.
- The per-team matchups open from the "Who next?" button, not from a click on the team's name: the name keeps opening the team's World Cup history, as before.
**Blocked:** nothing in FK-71. FK-61, FK-63 and FK-68 stay blocked.
**Ideas added:** none.
**Checked automatically:** 23 unit tests (tests/wc-race.test.tsx: matchdays per group, 2026's tables and thirds after matchday 1 and 2 against standings worked out by hand, Through / Out / Open cases, the random-results check, the pairing-table row behind "as it stands", matchups limited to reachable places and still-possible opponents, the simulator from matchday 2 filling to the real bracket, the rules box's sentences and examples) and 3 browser tests (e2e/wc-race.spec.ts: the whole flow on 2026, the simulator from matchday 2 with a pick that changes the best eight, reload, restart, reset; the switch from the Bracket; no switch on 2022).
**Test by hand:** read the Rules box and the "Who next?" sentences once and say if anything needs a second read (whether it reads easily can't be automated).

## 2026-11-20 — FK-69, FK-70 (FK-68 blocked)

**Built:** v0.81.0.
- FK-69 — World Cup bracket redesign. Two sides meeting at the final, cards joined by lines (the champion's path in the accent colour), full page width (9 columns at 1920 with no sideways scroll; a narrower window scrolls sideways, text never under 12px, no zoom). Every card: both teams with flag and full name, the score once (shootout in brackets, "a.e.t." / "pens" tags), the team that went out dimmed, date · kick-off time, stadium + roof tag, weather at kick-off only under the sky, a red "▶ Watch" button where there is a video. The final is the biggest card with 🏆 and the champion; third place is a small labelled card under it. Team names, the score's Google link and the squad ↗ work as before. Other cups' brackets untouched.
- FK-70 — Poster mode. A "Poster" switch above the bracket: flag tiles with team names joined by lines, growing toward the champion in the middle, losers dimmed, "?" tiles for undecided slots, the edition's title on top, and a copy-as-image button (transparent background, like the app's other copies). The switch is kept while stepping through editions; it is not in the address.
**Data added (FK-69):**
- Flags: flag-icons (MIT), 82 files copied to `public/worldcup/flags/` by `npm run make-wc-flags`. No flag (a tile with the code instead): Czechoslovakia, East Germany, Serbia and Montenegro, Soviet Union, Yugoslavia, Dutch East Indies, Zaire. Every other team shows today's flag of its country, also in old editions (e.g. Germany 1934, Iran 1978): say if those should be tiles too.
- 2026 stadiums: `config/wcStadiums.ts` (16 host cities → stadium, Wikidata item, roof type, each with its Wikipedia article as source), `npm run make-wc-venues` reads coordinates from Wikidata and writes `public/worldcup/2026-venues.json`. **For you to confirm:** open air: Gillette, Akron, Arrowhead, Azteca, Hard Rock, BBVA, MetLife, Lincoln Financial, Levi's, Lumen, BMO; fixed roof ("Roofed"): SoFi; retractable: Mercedes-Benz, AT&T, NRG, BC Place.
- Roof open or closed per match: no source found (searched; only a pre-tournament explainer). The 31 matches at the four retractable-roof stadiums (9 of them in the bracket) show "Retractable roof" alone and, as the spec says for an unknown state, the weather. Matches: 3, 10, 11, 18, 20, 25, 31, 33, 35, 40, 42, 43, 45, 47, 57, 60, 61, 63, 66, 67, 76, 78, 80, 85, 88, 90, 93, 95, 96, 101, 102. A state can be added per match in `WC_ROOF_STATE` (config/wcStadiums.ts).
- Past weather: Open-Meteo's historical archive, saved in the venues file (the page never asks for it): 104 of 104 matches. How I read "weather at kick-off": the temperature in the kick-off's hour and the rain that fell in the two hours from kick-off ("no rain" under 0.05 mm).
**Not done, and why:**
- Stadium coordinates, roof and weather exist for 2026 only (the spec's data list and data check are about 2026). Editions 1930–2022 show flags, names, score, date, time and the stadium name their data already has; roof, weather and Watch are left off. Researching the roofs of ~200 older stadiums with sources is a separate job: say if you want it.
- Forecasts for matches to come: the weather line and the card take a forecast (temperature + chance of rain, unit-tested), but nothing fetches one, because no edition in the data has an unplayed match (2026 is complete, 2030 isn't in the data). Same for the "not decided yet" placeholder card: built and tested, today only used by 1938's walkover slot.
- The bracket no longer fits the first screen in height (2026 is about 1,360 px tall at 1920 wide): at 12px text with everything on each card it can't. The old "whole on the first screen" test was replaced.
**Blocked:** FK-68 — the FIFA+ replay pages couldn't be listed: FIFA publishes them through cxm-api.fifa.com (the sitemap in its robots.txt and the pages' own data), and Claude Code's permission guard refused every read of that host. Note added to the item; nothing built. Seen on the way: the 2022 final's page plays without a sign-in. FK-61 and FK-63 stay blocked.
**Ideas added:** none.
**Checked automatically:** 26 new unit tests (tests/wc-bracket.test.tsx: roof tags, weather only under the sky, played / forecast / no weather, Watch only with a link, no-flag tile, the lines' wiring against the real 2026 bracket, the champion's path, poster tiles; data checks: every 2026 match has a stadium, coordinates, roof type and sources, every team of every edition has an existing flag file or is listed as having none) and 5 browser tests (e2e/wc-bracket.spec.ts: 2026's cards, 30 lines each ending on the right card, the final's trophy / stadium / weather / Watch link, full width at 1920 with no sideways scroll and no text under 12px, sideways scroll when narrow, 1974 / 1962 / 1938, the poster's 32 outer tiles and champion, a PNG on the clipboard). Two older browser tests updated for the new cards. 507 unit tests and 112 browser tests pass.
**Test by hand:** look at the bracket and the poster and say if it's still ugly (taste can't be automated).

## 2026-11-20 — FK-67

**Built:** v0.80.0 FK-67 — CazéTV full-match links on 2026 World Cup matches. A ▶ ("Full match on CazéTV (YouTube)", opens in a new tab) on the corner of every group square, beside every bracket tie's date, and on the simulator's group rows and bracket ties. The Google link on each match is unchanged. Editions before 2026 show no ▶ and load no videos file.
**Data:** `npm run make-wc-videos` lists CazéTV's playlist "Jogos Completos | Copa do Mundo FIFA™ 2026" with yt-dlp (no API key, nothing downloaded) and writes `public/worldcup/2026-videos.json`. Result on 2026-11-20: 104 videos in the playlist, 104 of 104 matches paired, none missing, none unpaired, no duplicates. Every video is at least 2 h 15 min long, so these are full broadcasts, not highlights.
**How the pairing reads the spec:** by the two teams in the title (Portuguese names in `config/wcNamesPt.ts`, either order, "x" / "vs" / "v", accents ignored). The date: a playlist listing only gives a rough date ("5 months ago"), so it is used as a guard (a video can't be older than its match) and to pick the match when two teams met twice (none did in 2026), not as an exact-day match.
**Not checked:** whether each video is the unedited broadcast (some were re-uploaded edited after June 2026); only that it is in the playlist, titled as that match and of full length. Links are as of the run: if CazéTV removes a video, its ▶ opens YouTube's "unavailable" page until the script is run again.
**Installed on this PC (owner said yes):** yt-dlp 2026.10.26 with winget, which also installed its FFmpeg package.
**Checked automatically:** 13 unit tests (tests/wc-videos.test.tsx: titles → teams, the pairing rules, the file's shape, ▶ only where there is a video) and 3 browser tests (e2e/wc-videos.spec.ts: groups, bracket, simulator, an older edition). 481 unit tests, 106/106 e2e; layout shift on 2026 still 0.000–0.002, edition switch 68 ms.
**Blocked:** nothing in FK-67. FK-61 and FK-63 stay blocked (not part of this run).
**Ideas added:** none.
**Test by hand:** only the look: is the ▶ on a group square's corner big enough to hit comfortably.

## 2026-11-20 — FK-66

**Built:** v0.79.0 FK-66 — World Cup quality pass (NAV_PATTERN.md §5 on history, brackets, simulator and team history). FK-61 and FK-63 skipped: both still blocked.
**Fixed:**
- Fast: an edition already seen or preloaded now shows in the same frame (it used to go through a "Loading…" frame every time, even cached); the two editions either side are fetched and their tables worked out ahead while idle. Measured on 2026: edition switch 49 ms (was 75 ms before the precompute), Groups 43 ms, Bracket 36 ms, a simulator pick 17 ms.
- No jumps: while an edition arrives the last one stays on screen dimmed instead of the page emptying; the first visit keeps the page's room; a new edition or view fades in over 120 ms. Stepping 2002 → 1930 → 2026 through the strip: the heading never moves, no loading frame. Layout shift on load 0.000–0.002 for 1930, 1950, 2002, 2026 in every view.
- Plain words: hovers on every short column header (#, Pts, P, W, D, L, GD, GF, Goals), on every stage title (Round of 32 … Final, Third place, Group stage, Second group stage, Final round), on the vs / @ squares, bracket scores and penalty numbers, the 1 X 2 / Detailed switch; "Grp" → "Group", simulator "M74" → "Match 74", "a.e.t." / "pens" inputs → "extra time" / "penalties"; the simulator's third-placed table got its missing header row.
- Clickable: team names now look like links (dotted underline); a click anywhere on a table row opens that team's World Cup history (groups, third-placed, simulator tables); the bracket scores open the match search; "won by …" opens the champion; every team name in the simulator (tables, matches, Detailed bracket, champion) opens its history; the simulator's match numbers open the real match search.
**Couldn't fully meet the bar:**
- 1938's walkover slot (Sweden through without playing) does nothing on click: there was no match to open; the hover says so.
- "Brackets of different sizes animate" is a 120 ms fade, not a size morph: each edition's bracket is zoomed to fit the screen and CSS zoom can't be animated smoothly.
- In the simulator's Fast mode a bracket team click picks the winner (that's the tool), so it doesn't open the team's history there; it does in Detailed mode and everywhere else.
**Checked automatically (e2e/wc-quality.spec.ts):** the timings above (<100 ms), neighbours preloaded, no loading frame and no heading move across all 23 editions, layout shift ≈ 0, every team name / match square / score / table row in 2002 and 2026 (Groups, Bracket, Simulator Fast and Detailed) clickable and every abbreviation explained, a row / score / champion / simulator team each open what they say. 103/103 e2e, 468 unit tests.
**Screenshots:** Groups, Bracket and Simulator for 1930, 2002 and 2026 in `test-output/fk66/` (local, made by the e2e run).
**Test by hand:** only the look and feel: do the dotted underlines and the fade feel right.

## 2026-11-20 — FK-65

**Built:** v0.78.0 FK-65 — the shared layout from backlogkit's NAV_PATTERN.md. A header pinned at the top of every page (same 92 px everywhere): ← →, a breadcrumb (e.g. Cups › World Cup › 2002 › Bracket; each part opens its neighbours), "Go anywhere" (Ctrl+K: clubs, competitions in each view, World Cup editions, "brazil 2002" → Brazil's 2002 World Cup), the Tags / copy / standings / info buttons, and the five places Today · Clubs · Leagues · Cups · Tools. Under it, scrolling away: What chips (leagues, cups, the World Cup's 1930 … 2026 strip with the chosen year scrolled into view, Trailing's competitions) and the How switch. No `<select>` is left for a What choice (the cup title, League, Cup, Competition, edition, history competition and season, and the quick standings popup's competition are all chips now). Every old address still opens its page; three new forms: `?view=clubs`, `?view=cups&cup=…&sim=1`, `?view=wc&year=…&how=groups`.
Checked automatically: header on every main page, same height, still on screen after scrolling; every Where tab, What chip, How option and breadcrumb part navigates, reload gives the same screen, back / forward work; click-to-screen 23–47 ms (World Cup 2026 Groups ↔ Bracket, a league chip, List → Slate); layout shift 0.000–0.001 on all 18 main pages; 390 px: header fits, all five places visible, no sideways scroll; World Cup 2026 bracket whole on a 1920×1080 screen under the header. 96/96 e2e, 468 unit tests.

**Where today's pages went (flagged where the mapping needed a choice):**
- Leagues: How = Table / Calendar (the old League view; its List / Calendar became Day / Week) / Simulator / History.
- Cups: Champions League = League phase / Pots / Calendar / Simulator / History; other cups = Bracket / Calendar / Simulator / History; World Cup = Groups / Bracket / Simulator. Groups and Bracket are now separate views (they were one long page); 1950 opens on Groups and its Bracket says it had none; 1934 / 1938 Groups say they had no groups; Simulator on 1930–1994 says in words it isn't ready for that year.
- Clubs: a new "Pick a club" page (every followed club by league) when no club is open; the club's × now goes back there (it used to go to Today's List).
- Tools: Trailing (its old Extra tools menu is gone).
- History: the season is picked from the champions list on the page (the season dropdown is gone).
- Kept as they were: the simulators' "one team's matches" filter is still a dropdown (a filter, not a What); the cup and UCL copies shown inside a Calendar page keep their own small Simulator / Pots toggles.
- Trade-off: on a 1366×768 window the World Cup 2026 bracket still fits but is drawn at 63% (it was 80%+), because the header and rows take height. At 1920×1080 it stays full size.

**Blocked:** FK-61 and FK-63 unchanged (waiting on you).

**Ideas added:** none.

**For you to check by hand** (looks and feel can't be automated): open a few places and the World Cup strip at your window size; screenshots of all 18 main pages are in test-output/fk65/ on this machine.

## 2026-11-19 (late night) — FK-57 … FK-64

**Built** (each its own commit, pushed to main):
- v0.71.0 FK-57 — Position arrows in every domestic league table (green ▲, red ▼, grey –; hover "Was 7th after round 11"), following ◀ ▶; none after round 1.
- v0.72.0 FK-58 — Trailing left the main tabs; a new "Extra tools" icon button (beside copy / standings / info) opens a menu with Trailing; pressed while on it; old links work.
- v0.73.0 FK-59 — World Cup section (Cups → World Cup), every edition 1930–2026: group tables with match squares, second group stages (1950, 1974, 1978, 1982), 2026's thirds table, full bracket with extra time and penalties, hovers with date / venue / 90' score / scorers, Google links, Wikipedia squad links, a team's World Cup history on a name click. Data: Fjelstul World Cup Database (CC-BY-SA 4.0, credited on the page) for 1930–2022, openfootball for 2026, Annex C third-place table from Wikipedia. Checked: group tables equal Wikipedia's for 1982, 1994, 2014, 2022, 2026; all 964 results 1930–2022 agree between the two sources. Gaps shown, not filled: 2026 venues are host cities only (no stadium names in the source); 1938's Austria–Sweden walkover has no match (an empty bracket slot); 2026 thirds E and L are level on everything but fair play, shown as a shared 3rd.
- v0.74.0 FK-60 — World Cup simulator for 1998–2022 and 2026 (older editions say it doesn't cover them yet): groups and bracket side by side, fast (1 X 2) and detailed (scores, extra time, pens), Reset to real results, Clear all. Pairings are read from the real bracket (1A v 2B…, winners of matches), 2026's thirds through Annex C. Teams level on everything the data has keep their real order and show "=".
- v0.75.0 FK-62 — "Pop out live scores" on the Slate header (Chrome / Edge): countdown to the first match, then one line per match by itself at kick-off; stays open while you browse; keeps polling while the tab is hidden.
- v0.76.0 FK-64 — "History" on every league table, cup page and the Champions League page: past seasons (final table + last 5, or groups + bracket), champions by season, who goes far. First season covered (ESPN's free data): Premier League, LaLiga, Serie A, Bundesliga, Ligue 1 2002-03 (2000-02 present but without standings, marked incomplete); Brasileirão 2006; Champions League 2001-02; Libertadores 2002 (2002–03 only the final rounds); Sudamericana 2006; Copa do Brasil 2013; FA Cup and League Cup 2001-02; Copa del Rey, Coppa Italia, DFB-Pokal 2006-07; Coupe de France 2007-08. Leagues checked against football-data.co.uk for 2005-06, 2015-16, 2023-24: all equal except one wrong Empoli–Messina score on football-data.co.uk's side (ESPN agrees with Wikipedia). Seasons ESPN has only in part (e.g. Ligue 1 2019-20, stopped by COVID; one Ligue 1 2025-26 match missing) show no champion.

- v0.76.1 fix — The full e2e run caught that v0.75.0 put the pop-out button inside the Slate header's label element (its text read "…FootballPop out live scores"); the label now has its own element. FK-35's test failed on the old code and passes now.

**Blocked:**
- FK-61 — unchanged: waits for halftime-timer HT-1.
- FK-63 — no free odds source usable without you: Footiqo has World Cup 1X2 odds but forbids scripted extraction (manual exports allowed); OddsPapi's free tier needs an account key; FootyStats' samples need a sign-up. The Blocked note lists the three options.

**Ideas added:** none.

**For you to check by hand** (can't be automated):
- FK-62: click "Pop out live scores" in Chrome or Edge once — a real Picture-in-Picture window needs your click (tests check its content inside the page).
- Feel: the World Cup simulator's layout at your window size; the 2026 bracket (16 ties a column, natural size, scrolls).

## 2026-11-19 (late) — FK-56

**Built:** v0.69.0 FK-56 — your answer: a swap per section. In the UCL simulator, "Start knockouts from current standings" fills the play-offs (9th–24th) and the round of 16 from the real table as it stands (results left ignored), shown beside the table. A click on a side sends it through, again clears; it runs on to the quarter-finals (A v D and B v C in each half), semis and final. Each section has three swap buttons for what UEFA draws: ⇄ ties (9 v 24 / 10 v 23 ↔ 9 v 23 / 10 v 24), ⇄ R16 (which seed each play-off winner meets; default the 9/24 winner v 8th), ⇅ halves (each R16 tie labelled top / bottom). A pick a swap moves out of its tie drops. Undo, reload and saved scenarios keep it; "Knockout places" goes back to the old view.
**Blocked:** FK-41 (unchanged: needs a free The Odds API key).
**Ideas added:** none.
**For you to check by hand:** whether the bracket column reads well beside the table while you run simulations.

## 2026-11-19 (night) — FK-49 … FK-56

**Built** (each its own commit, pushed to main):
- v0.62.0 FK-51 — No copy button inside Slate cards; the bar's day copy and the marquee copy stay.
- v0.62.1 fix — A copy as image failed ("!") whenever it held a team with no crest file (e.g. a Copa del Rey opponent ESPN has no logo for): html-to-image dropped the whole copy on one missing picture. Missing pictures are now left blank.
- v0.63.0 FK-52 — Slate scores in one column on every card: the name and league place sit in a box of one width (long names end in "…", full name on hover), the score in its own column; same in the copy.
- v0.64.0 FK-53 — Strip squares 21 px (were 17), crests 15 px (were 12). The card is 20 px wider for it.
- v0.65.0 FK-49 — calendarkit's side arrows beside the Team Calendar and the League view's Calendar: a month back / forward (in a week view: the same weekday a month away), greyed out at the first / last month with data, never in a copy.
- v0.66.0 FK-50 — Result streak W3 / D2 / L1 (all competitions; a shootout counts as a draw) on Slate cards after the name, on List rows outside each team's form squares, and on a club's List rows; hover for the games (date, vs / @, crest, result, "(pens)", Google link). Followed clubs only (the snapshot has every match of theirs, not of their opponents). The window tag is now "Windows in a row" so "streak" means one thing.
- v0.67.0 FK-54 — On every cup page the bracket is zoomed to fill the first screen (checked at 1920×1080 and 1366×768); the groups start right under it. Not in the League view, where the bracket sits below the games.
- v0.68.0 FK-55 — A cup page's title (and the Champions League page's) is the competition dropdown, in the bar picker's style at the old title's size.

**Note on card width:** FK-53 (+20 px) and FK-50 (+32 px, calendarkit's streak track) take Slate cards from calendarkit's 509 to 561 px, so a combined gauntlet Slate no longer has equal card widths (docs/slate-in-gauntlet.md updated).

**Blocked:** FK-56 — UEFA draws which of 9th/10th meets which of 23rd/24th, and which R16 seed gets which play-off winner; the Blocked note in FEATURE_BACKLOG.md asks you to pick a rule (fixed pairing, a swap per section, or FK-30's unpaired style). FK-41 unchanged (needs a free The Odds API key).
**Ideas added:** none.
**For you to check by hand** (judging feel, can't be automated): the 561 px Slate cards and the streak's colours at your whiteboard size; the zoomed cup bracket's look.

## 2026-11-19 (evening) — FK-44 … FK-48

**Built** (each its own commit, pushed to main):
- v0.56.0 FK-44 — Slate cards no longer show the draw price; home and away prices stay.
- v0.57.0 FK-45 — League view (bar: League): a picker with the six leagues, the Champions League and the cups; every game of the picked competition (all its teams), List (one day, "No games" shown) or Calendar (the week's 7 days; a day's header opens it in the List), ‹ › / date picker / Today, its teams, and under them its standings (the league table with the ◀ ▶ round step-through, the UCL page, or the cup's bracket and groups). Step 1 check: the snapshot has every game of each of these competitions (leagues 380 / 306 matches, the UCL's 144 league-phase matches, full cup draws with every club), so nothing was blocked. Only followed clubs have a Team Calendar, so other clubs' names in the Teams list are plain text.
- v0.58.0 FK-46 — Competition icon hover: "Premier League · Round 12", "Brasileirão · ~Round 35" (~ for LaLiga and the Brasileirão), cups "Copa do Brasil · Semi-final, 1st leg". A click on the icon (or the competition name in list rows) opens the League view on that competition and day. Competitions the League view doesn't have (Europa League, state championships, super cups) stay plain.
- v0.59.0 FK-47 — The Slate strip is now 5 window slots per team (2 before, this match's in the middle in the accent colour with its competition icon, 2 after); empty windows are dashed "–" slots ("No match · weekend 13–16 Nov"; also "Nothing fixtured yet" / "Before the season"); two matches split a slot. Slots shrank (squares 18 px, was 20) to keep the 509 × 78 card.
- v0.60.0 FK-48 — ◀ ▶ on each strip, one window earlier / later; a click on this match's square re-centres (a reload too). There was no free width left in the card, so the arrows sit over the strip's two ends and show only while the pointer is on the strip (or while it is moved).

**Blocked:** FK-41 (unchanged: needs a free The Odds API key to check coverage).
**Ideas added:** none.
**For you to check by hand** (judging feel, can't be automated): whether the hover-only strip arrows and the 18 px squares read well at your whiteboard size, and the League view's first layout (games, then teams, then standings, one column).

## 2026-11-19 (later) — FK-37

**Built:** v0.55.0 FK-37 — your answer: the series popup, on hover. Hovering a k/n chip (List, Team views, Slate) opens the season series popup; it stays while the pointer is in it, closes about 100 ms after it leaves both; a click keeps it open until Escape or a click outside.
**Blocked:** FK-41 (unchanged: needs a free The Odds API key to check coverage).
**Ideas added:** none. **For you to check by hand:** nothing new.

## 2026-11-19 — FK-35 … FK-43

**Built** (each its own commit, pushed to main):
- v0.48.0 FK-36 — Slate strip: last 2 played + next 2. Also a fix: the strip squares had been all grey since v0.44.0 (a CSS rule order bug); the win/draw/loss colours show again.
- v0.49.0 FK-35 — Slate cards in calendarkit's shape: 509 × 78, same strip / rows / odds column, tight shared-border grid, "SLATE · 19-11 · Football" header (`slateHeaderLabel` exported for the gauntlet's combined Slate). To fit calendarkit's width, the tags on the card show their highlights only (all of them on hover) and the strip squares are 20 px (were 22).
- v0.50.0 FK-38 — Home team on the first line of every Slate card (no "@" any more).
- v0.51.0 FK-40 — "⋯" game button: both clubs' Transfermarkt injuries & suspensions pages (all 54 followed clubs found and opened, Brazilian ones included; no fallback was needed, a club without an id gets Transfermarkt's search) and FanDuel's soccer section (a per-match props link needs FanDuel's own event id, which ESPN doesn't give).
- v0.52.0 FK-39 — Weather at kick-off from Open-Meteo: sky sign on the card's second row, temperature / feels-like / rain chance / wind + credit in the game pop-up; one request per day's venues, each venue at most hourly, forecasts only (16 days).
- v0.53.0 FK-42 — Pts first after Team in every league table, the simulators' tables, the UCL table and the quick standings.
- v0.54.0 FK-43 — ◀ ▶ (and ← →) step a league table back to "after N rounds". ESPN gives no round numbers anywhere (snapshot, raw payloads, scoreboard, core API checked), so rounds are worked out from the schedule; a postponed match counts in its own round. Exact on the recorded Premier League, Serie A, Bundesliga and Ligue 1 seasons; LaLiga and the Brasileirão have many moved matches, so their past rounds are a best guess (the latest round always equals today's table).

**Blocked** (notes in FEATURE_BACKLOG.md):
- FK-37 — the spec names the "2/2" series chip but describes calendarkit's fatigue popup; which one did you mean?
- FK-41 — step 1 done: `team_totals` (Over 0.5) on The Odds API ≈ 200 credits/month of the free 500. It fits on paper, but whether a bookmaker covers it for these leagues can only be checked with a key you'd create.

**Ideas added:** none.

**For you to check by hand** (judging feel, can't be automated): how the 509 px Slate cards read at your whiteboard size, and whether "highlights only" tags on the card are enough.
