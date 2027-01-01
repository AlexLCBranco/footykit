# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

From CalendarKit (note 8): "we made a lot of changes to calendarkit so lets go through stuff that should be translated to footykit". Claude chat listed what CalendarKit shipped since 2026-12-15 that footykit does not have; he took all of it ("fine with everything except 6", then, after a drawing of 6, "build it if it sucks we change it back imma save a few screenshots to compare"). For FK-152 to FK-161: the model is the CalendarKit item named in each (read its code on that repo's `main`, private build), with football's own data and words. Whatever footykit already has is skipped and named in the report.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### FK-165 — Popups open beside the Slate, after a pause
**In short:** A hover popup never covers the card or row under the mouse, opens only after the mouse rests, and only from the chip that owns it.
**Batch:** A
**Why (owner, 2027-01-01, note 17, "i like that the popup appears away from the slate so i can hover around stuff freely theres a lot of situations where the poop up covers everything and i get popups that im not interested in being on the way of stuff theres a lot of cases where this happens on a bunch of these websites"; he said "record" to the three rules below):** the picture showed bettracker's Games list with the series popup opening beside it, clear of the list.
**What:**
1. First read every hover popup of the site and list, in the report, which already follow each rule. Build only what is missing.
2. Place: a popup opens beside the Slate, list or table it belongs to, in free space. It never covers the card or row under the mouse or the ones next to it.
3. Pause: a popup opens after the mouse has rested on its chip for about 300 ms. Crossing a card opens nothing.
4. Trigger: only the chip opens its popup, never the card's empty space, a team's name or a score.
5. The same rule is in calendarkit CK-205, bettracker BT-371 and gauntlet GT-172: use the same numbers. The Slate reaches the gauntlet through the package.
**Tests:** e2e: moving the mouse across a row of cards in under a second opens no popup; resting on a chip opens one that does not meet the hovered card's box.
**Estimate:** build ~60 min · suite ~10 min
