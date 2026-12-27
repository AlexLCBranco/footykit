# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-148 — Bug: FootyKit opens on an old day (14 Nov) instead of today
**In short:** Opening FootyKit from a bookmark or the address bar always lands on today, never on the day the bookmark was saved.
**Batch:** A
**Why (owner, 2026-12-26, in Claude chat, with a picture of gauntlet-home.vercel.app/football/?date=2026-11-14):** "everytime i load up footykit im getting directed to nov 14 when i should be directed to whenever today is".
**What:**
1. Cause seen in the code: the app writes the day it shows into its own address (`date=`, `src/components/page.ts`), so a bookmark saved on 14 Nov holds `?date=2026-11-14`; and since FK-142 a fresh visit with `date=` and no `view=` opens that day (`pageFromSearch`). Before FK-142 a bookmark's `date=` was never read. (His bookmark itself was not seen: this is what the address in his picture and the code say.)
2. A fresh visit never reads `date=` again, with or without `view=`: it opens today. ← → inside the app keep working as now (they do not go through a fresh visit).
3. A link that really means a day uses `day=YYYY-MM-DD`: `pageFromSearch` opens the day view on it (FK-142's rule, moved to that name), and the app's own address never writes `day=`; after opening, the address is cleaned of it, so a bookmark made then holds no day.
4. bettracker's Football button sends `day=` from bettracker BT-262 on (it sends both names, so the order of the two builds does not matter). Any link inside this repo or its Slate part that means a day uses `day=` too.
**Tests:** unit: `?date=2026-11-14` → today; `?day=2026-11-14` → that day; `?view=cal&date=…` → today's week, as before FK-142. e2e: load with an old `date=` → today is selected.
**Estimate:** build ~30 min · suite ~3 min
