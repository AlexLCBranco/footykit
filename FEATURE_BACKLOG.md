# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

From CalendarKit (note 8): "we made a lot of changes to calendarkit so lets go through stuff that should be translated to footykit". Claude chat listed what CalendarKit shipped since 2026-12-15 that footykit does not have; he took all of it ("fine with everything except 6", then, after a drawing of 6, "build it if it sucks we change it back imma save a few screenshots to compare"). For FK-152 to FK-161: the model is the CalendarKit item named in each (read its code on that repo's `main`, private build), with football's own data and words. Whatever footykit already has is skipped and named in the report.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### FK-163 — Slate card without notes: eyes at the right, a place for bets, and the note on the bottom line
**In short:** The small football Slate card (notes hidden) gets the eyes at its right edge, room for bets beside the game squares and a one-line note under the teams.
**Batch:** A
**Why (owner, 2026-12-31, notes 5 and 9, "WHERE ARE THEY EYES FOR THE FOOTBALL GAMES" and "this is what the combined slate should look like use the extra space with the smaller soccer cells to put something gimme some options"; of three drawings he picked C, bets on the right and the note on the bottom line):** the pictures showed the football Slate's small cards three across (FT, league, R18, "1/2", Spurs 11th 1, Brighton 3rd 1, "D1", the game squares, the stadium under them): empty to the right of the squares and to the right of the stadium's name, and no eyes. The eyes exist only with notes shown (FK-113).
**What:**
1. The eyes: on a card with notes hidden, the eyes of FK-113 sit at the card's right edge, on the first team's line, with the same menu and the same saved mark. The card's size does not change.
2. A bets place: the card (and the slatekit build the gauntlet uses) takes an optional list of short lines to draw to the right of the game squares, one per team line, right-aligned before the eyes ("Brighton G ×2 · won"); a third and later line folds into "+2", opened on hover. FootyKit itself passes none: the gauntlet does (GT-164).
3. The note: on the bottom line, after the stadium's name, the match's note in one line ("PRE ⇄" and the text, cut with "…" at the card's edge, whole on hover); a click opens the note to write, as the pencil does today. No note, nothing drawn.
4. On the FootyKit site and in the Football Slate widget alike.
**Chosen in Claude chat, not yet confirmed by the owner:** the "+2" fold from the third bet line; the note cut to one line.
**Tests:** e2e: a card with notes hidden shows the eyes and saves a mark; with two bet lines passed it draws them; with a note it shows one line of it.
**Estimate:** build ~50 min · suite as the repo's full check

### FK-164 — Narrow windows and split screen
**In short:** Every page of FootyKit stays usable in a half-screen window.
**Batch:** B
**Why (owner, 2026-12-31, notes 21 and 22, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "focus on calendarkit for those"):** CalendarKit goes first (CK-201) and writes the rules down; this item is the same pass here.
**What:**
1. Blocked until CalendarKit's CK-201 is built: read its `docs/NARROW.md` on that repo's `main` and follow the same rules and sizes (this site is private: the owner's screens only, by his standing rule written in that file).
2. Every page: no sideways scroll, no text over other text, every control reachable.
3. A Playwright walk at those widths fails on sideways overflow or overlapping boxes, in the full check.
4. The report lists what each page drops at each width.
**Tests:** e2e: the overflow walk.
**Estimate:** build ~90 min · suite as the repo's full check
