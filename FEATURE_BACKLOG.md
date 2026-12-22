# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-142 — An address with a day opens that day
**In short:** Opening football with a day in the address shows that day, not today.
**Batch:** A
**Why (owner, 2026-12-22):** "the footbal button directs me to the wrong day on footykit"; "it was directing me to the current day and not the day i wanted which was one day before".
**What:** bettracker's "Football" link on a day (heading, day panel, calendar) opens `https://gauntlet-home.vercel.app/football?date=YYYY-MM-DD` (bettracker `src/lib/dayLinks.ts`), with no `view`. On 22 Dec the link of Mon 21 Dec opened today's games. Make a first visit with `?date=` open the day view on that day, for a past, present or coming day; the address this app writes itself for a day must open the same way. If this app already opens the right day for that exact address, change nothing, and say so in the report so the fault is looked for in bettracker.
**Tests:** unit: the page for `?date=2026-12-21` read on 22 Dec is the day view on 21 Dec; e2e: opening that address shows "21" as the day, and a reload keeps it.
**Estimate:** build ~10–20 min · suite ~5 min
