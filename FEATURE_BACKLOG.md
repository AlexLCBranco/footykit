# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

From CalendarKit (note 8): "we made a lot of changes to calendarkit so lets go through stuff that should be translated to footykit". Claude chat listed what CalendarKit shipped since 2026-12-15 that footykit does not have; he took all of it ("fine with everything except 6", then, after a drawing of 6, "build it if it sucks we change it back imma save a few screenshots to compare"). For FK-152 to FK-161: the model is the CalendarKit item named in each (read its code on that repo's `main`, private build), with football's own data and words. Whatever footykit already has is skipped and named in the report.

### FK-156 — Slate: a note for the whole day
**In short:** The Slate gets one note box for the day as a whole, beside the matches' own.
**Batch:** D
**Why (owner, 2026-12-29, note 8):** from CalendarKit; model CK-182.
**What:** As CK-182: one box per day, saved with the notes, shown with them and hidden with them, in the Notes page (FK-155) and in the export (FK-154).
**Tests:** e2e: a day's note stays on that day only and is back after a reload.
**Estimate:** build ~30 min · suite ~10 min
