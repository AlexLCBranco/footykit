# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

From CalendarKit (note 8): "we made a lot of changes to calendarkit so lets go through stuff that should be translated to footykit". Claude chat listed what CalendarKit shipped since 2026-12-15 that footykit does not have; he took all of it ("fine with everything except 6", then, after a drawing of 6, "build it if it sucks we change it back imma save a few screenshots to compare"). For FK-152 to FK-161: the model is the CalendarKit item named in each (read its code on that repo's `main`, private build), with football's own data and words. Whatever footykit already has is skipped and named in the report.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### FK-164 — Narrow windows and split screen
**In short:** Every page of FootyKit stays usable in a half-screen window.
**Batch:** B
Blocked: waits for calendarkit CK-201
**Why (owner, 2026-12-31, notes 21 and 22, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "focus on calendarkit for those"):** CalendarKit goes first (CK-201) and writes the rules down; this item is the same pass here.
**What:**
1. Blocked until CalendarKit's CK-201 is built: read its `docs/NARROW.md` on that repo's `main` and follow the same rules and sizes (this site is private: the owner's screens only, by his standing rule written in that file).
2. Every page: no sideways scroll, no text over other text, every control reachable.
3. A Playwright walk at those widths fails on sideways overflow or overlapping boxes, in the full check.
4. The report lists what each page drops at each width.
**Tests:** e2e: the overflow walk.
**Estimate:** build ~90 min · suite as the repo's full check
