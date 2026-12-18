# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-140 — No live scores window and no Countdown button
**In short:** The "Pop out live scores" button and the "Countdown" button are gone from the Slate.
**Batch:** A
Owner, 2026-12-18: "cut the live scores thing from everything man nd keep it as an idea or something ill do it when i have more resources same for countdown" (said with a screenshot of calendarkit's button; "from everything" is why it is here too: calendarkit CK-114, gauntlet GT-70).
Remove the Slate's live scores pop-out button and its window (`LivePopout.tsx`, `data/popout.ts`) and the "⏱ Countdown" button (FK-61, `data/countdownLink.ts`), with their code, styles, tests and the requests only they make. No gap is left. Scores shown on the cards themselves stay. Both are kept in IDEAS.md (I-19, I-20).
**Tests:** e2e: neither button on any Slate, no gap; cards still show scores.
