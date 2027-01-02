# Smaller windows: the rules, and what each page gives up (FK-164)

The same rules and sizes as calendarkit's `docs/NARROW.md` (its CK-201). This site is private: it only has to fit the
screens its owner uses. Where the kit is drawn inside the gauntlet, the widget's own sizes rule, not these.

## The sizes

| Window | Width | Heights checked |
|---|---|---|
| the small monitor, whole | 1280 | 890, 650 |
| between the two | 1366, 1536 | 890 |
| half of the big screen | 960 | 870, 650 |
| half of the small screen | 640 | 870, 650 |

At each: the page never scrolls sideways, no text or box lies over other text, no team's name ends in "…", the header is two
lines at most, every control can be reached. A page may scroll down.

## The order in which a page gives way

1. The empty space.
2. The secondary things, to a hover, a button or another page.
3. The columns: what stood side by side goes one under the other.

**Never:** a team's name (in the Grid and the small boxes its three letters), the time, the score.

## The steps (the window's width; `src/components/narrow.css`)

| From – to | Which window |
|---|---|
| 630 – 1571 px | a small monitor |
| 630 – 1271 px | half of a big screen |
| 630 – 944 px | half of a small screen |
| under 630 px | the phone layout (`nav.css`) |

calendarkit's steps lie elsewhere (1572, 1232, 792); these are where FootyKit's own pages stop fitting, measured at the edges too.
Three things are in code, not in the styles: the "View" button (`behindView` in `nav.ts`), the World Cup bracket's look
(`bracketLook` in `WcBracket.tsx`: wide, folded, a round under the other) and the size of the other brackets (`fitBracket.ts`).
Every rule in `narrow.css` starts at `.fk-root`: a page's own styles load after it and would win otherwise.

## What each page drops

Each column adds to the one before it. What is dropped is in a hover or on the page named.

| Page | Small monitor (1280) | Half a big screen (960) | Half a small screen (640) |
|---|---|---|---|
| Header | nothing | the app's name, the words beside the icons | the page's switches and the Focus are behind "View" |
| Today, Leagues list, rounds | nothing | the competition's name (logo and round stay), last five, streak | the rest chips, the derby and tie chips |
| Day strip | nothing | nothing | a big day is a ★ |
| Slate, My Slate | nothing | names a little smaller | nothing more |
| Spots | nothing | sorted by club: a club takes two lines | always two lines a club; the four rules two by two |
| Notes, Trailing, Clubs | nothing | nothing | nothing |
| A club, list | the competition's name | the record on that day, the rest chips, the run's name (its Calendar has both) | a match takes two lines |
| A club, calendar | a long match goes on in a second line | a long club name puts the dates on a second line | the small logos in the cells |
| Two clubs | the month's name (the page says it) | one club under the other; a big day is a ★ | nothing more |
| Leagues, calendar week | nothing | nothing | four days in a row, then three |
| Leagues, Grid | the clubs' letters instead of names (under 1572) | a big day is a ★ | the month is said once |
| League table | nothing | goals for and against, last five, the opponents' places | W-D-L, places moved; the "Safe" chips go under the name |
| Relegation | nothing | the opponents' places | "Where it stands" ("Gap" says it), games left |
| League simulator | nothing | narrower columns | one column |
| History | nothing | goals, last five | W-D-L |
| Champions, Europa, Conference League | nothing | goals, last five | W-D-L; pots two by two |
| the same, last matchdays | last five | W-D-L | the first matchdays' boxes, games played |
| Their simulators | nothing | the knockouts under the table | one column |
| Libertadores, Sudamericana, cups | groups one under the other (under 1476) | nothing more | knockouts: a round under the other |
| World Cup, groups | nothing | goals, last five | W-D-L |
| World Cup, bracket and poster | its right half goes under its left | the same | a round under the other, no lines |
| World Cup simulator | the groups in one column | the bracket under the groups | one column |
| Player | nothing | nothing | the recent players go under the player |

A picture copied or shared follows the window: copied in a narrow window it has the narrow look.

## The check

`e2e/fk164.spec.ts` opens every page of `e2e/fk164-pages.ts` at the eight sizes and reads the boxes on screen (`e2e/fit.ts`).
**A new page or tab goes on that list.** It leaves out, by design: the tags of a Slate card (room for one, the hover has
all) and a mark in a box's corner (▶, a note's N).
