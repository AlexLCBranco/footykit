# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1, FK-2, ... (never reused; FK is this repo's prefix, unique across the owner's repos).

## Ready

### FK-78 — Season-series popup: past seasons, like calendarkit
**In short:** The season-series popup gets ◀ season ▶ to show the same two clubs' meetings in the two seasons before, every past meeting clickable, and past knockout ties with a "View tie" link.
**What:** port of calendarkit's CK-17, CK-31 and CK-35 (read its `src/slate/series.tsx`). Today the popup (`src/components/Popups.tsx`, `seasonSeries` in `src/data/series`) only reads this season. Add ◀ season ▶ in the popup header for the two previous seasons, all competitions, with that season's count and who led, same card per meeting as today (home crest, "AWAY @ HOME", winner and score, date). Every past meeting is a Google link (FK-10's rule). A past meeting that was part of a knockout tie is drawn in its own colour and the popup has "View tie", opening that competition's season in History (FK-64) on that tie. Past-season data comes from the same free ESPN data FK-64 uses; if a competition has no free past data, the popup says so for that season instead of showing nothing. The site must not get slower: load past seasons only when ◀ is clicked.
**Tests:** e2e: open the popup for two clubs that met last season, click ◀, last season's meetings show with scores and each is a Google link in a new tab; a knockout meeting has "View tie" and it opens History on that season; ▶ returns to this season; a pair with no earlier meetings says so.

### FK-79 — Stakes outside the Champions League: certain tags on the Slate, what today can settle
**In short:** Slate cards and league pages say when something is mathematically settled (champion, relegated, a place in a competition secured) and which of today's matches can settle something.
**From I-6** (the stakes part; the rest of I-6 stays in `IDEAS.md`).
**What:** port of calendarkit's v1.48.0 (IN / OUT tags, only when mathematically certain), v1.49.0 (stakes chips: what tonight can settle) and v1.50.0 ("Tonight in the Cup" strip). footykit has this only on the UCL page (v0.8.0). Extend it to the six leagues, using each league's own rules and zones already in the tables, the relegation race (FK-72) and the simulators: (1) a tag beside the team on Slate cards, only when certain: champion, relegated, and each zone secured or lost, in plain words; (2) a chip on a match that can settle something today, with the hover saying what and with which result; (3) a "Today in <league>" strip on the League view listing those matches. Never a guess: no "must win", no tag unless the maths is certain (owner's rule). The Z4 race rule already agreed (rounds 1–8 only in the Z4 or 1 pt from it, from round 9 up to 3 pts) is unchanged.
**Tests:** unit: on recorded end-of-season snapshots, each tag appears exactly at the round where it became certain and never earlier; a match that can settle the title gets the chip with the right result in its hover. e2e: the strip lists only matches with a chip; with nothing at stake there is no strip.

### FK-80 — Team Calendar cells show the opponent's situation
**In short:** Each match cell in a club's calendar gets a line for the opponent: its league place, its current W/D/L run and its window situation.
**What:** port of calendarkit's CK-29. In `src/components/TeamCalendar.tsx` add one line for the opponent, starting with its crest: league place (FK-28's), result streak (FK-50's chip, same popup) and the window tags footykit already has (free window before / after, cup tie in the previous or next window). Football fatigue is windows only, never days or hours (owner's rule). No scrolling may appear on the month view; if the line doesn't fit a span, show it in that span's hover instead.
**Tests:** e2e: a club's month shows the opponent line on a played and an unplayed match with the right place and streak; hovering the streak opens its popup; the month view at 1920 × 900 has no vertical scroll bar.

### FK-81 — League tables: column sets, and hover a record to see its games
**In short:** League tables get a switch between column sets (Main, Home / Away, vs top half / bottom half), and hovering any record lists those games, each one clickable.
**What:** port of calendarkit's v1.38.0 column sets, v1.68.0 "Extended" and CK-18. Main is today's table unchanged (# · Team · Pts · P · W · D · L · GF · GA · GD, last 5, next 3). New sets: Home / Away (P W D L GF GA Pts for each) and Halves (record against sides in the top half and in the bottom half of the table as it stands). Hovering a record in any set lists the games behind it (date, opponent, score), each a Google link; a click pins the pop-up. Works with the ◀ ▶ round stepper (FK-43). No scroll bars inside tables (FK-5).
**Tests:** unit: home / away and halves records add up to the Main record for every team on a recorded snapshot. e2e: switch sets, hover a Home record, the listed games are that club's home games and each is a link; a click pins it; stepping a round back updates the set.

### FK-82 — Hovering a match's competition icon shows its table or tie
**In short:** Hovering a match's competition icon pops up the league table, group or knockout tie that match belongs to, with the two teams highlighted.
**What:** port of calendarkit's CK-27 and CK-26. Today the hover only names the round (FK-46). Keep that line and add under it: a league match → the table with both teams' rows highlighted (the Quick standings layout); a group match → that group's table; a knockout match → the tie (both legs, aggregate, who is through). The click stays as in FK-46 (opens the League view on that competition and day), and the table or bracket under it outlines the two teams' rows or the tie. Popups close as soon as the pointer leaves, as today.
**Tests:** e2e: hover the icon of a league match, a group match and a second-leg match; each popup shows the right table / tie with both teams highlighted; click opens the League view with the same rows or tie outlined.

### FK-83 — World Cup bracket: rest and travel before each knockout match
**In short:** Every knockout card in the World Cup bracket shows each team's days of rest since its last match and how far it travelled, so an uneven rest is obvious at a glance.
**What:** port of calendarkit's v1.52.0 and CK-43's full-screen bracket. On the World Cup bracket cards (FK-69) add per team: days since its previous match and the distance from that match's stadium to this one, with the difference between the two teams marked when one had at least a full day more. In the Simulator and the thirds race (FK-71) it follows the picked teams. Only for editions whose data has dates and venues; others show nothing rather than a guess. World Cup only: clubs keep the windows rule (no day counts for clubs).
**Tests:** unit: rest days and km for the 2026 knockout matches match hand-checked values for at least four ties. e2e: a 2026 round-of-16 card shows both teams' rest and travel; an edition without venue data shows none; the bracket still fits one screen.

### FK-84 — Big dates marked, and the label opens that day's Slate
**In short:** Calendars and lists mark football's big dates (cup finals, each league's last round, Champions League matchdays, transfer deadline day) with a small label, and clicking the label opens that day's Slate.
**What:** port of calendarkit's CK-32 and CK-36 (its `src/slate/bigDay.tsx`). Today only FIFA windows are marked (FK-14). Add a small label on the day with a one-sentence reason on hover, in the club Calendar, the club List, the League view and the date picker. Finals, last rounds and Champions League matchdays come from the schedule data; transfer deadline days from a small config file with sources. Clicking a label opens the Slate for that day, pushed to history so back returns. FIFA windows stay as they are.
**Tests:** unit: every label's date comes from the snapshot or the config, with its source. e2e: a club calendar shows a final's label; clicking it opens that day's Slate; back returns to the calendar; the label is never in a copied image's way.

### FK-85 — Club header shows league place and record, each clickable
**In short:** The header above a club's Calendar and List adds the club's league place and its record, and clicking either opens the league table or the club's list.
**What:** port of calendarkit's CK-38 and CK-28. `src/components/TeamHeader.tsx` shows the logo, the full name and the period (FK-23). Add the domestic league place ("2nd in the Premier League") and the W-D-L record in that league. The place opens that league's table with the club's row outlined; the record opens the club's List. The header keeps its height (nothing under the header line, FK-75).
**Tests:** e2e: a club's header shows the place and record that the league table shows; clicking the place opens the table with the row outlined, clicking the record opens the List; the calendar still fits without scrolling.
