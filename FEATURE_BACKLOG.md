# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1, FK-2, ... (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### FK-90 — Champions League rail: the points 8th and 24th place ended on in past seasons
**In short:** The rail shows how many points 8th place and 24th place finished with in each past Champions League league phase, so the current totals have something to be measured against.
**Batch:** F
**What:** owner's OK (2026-12-05). Needs FK-87's rail. A small block at the bottom of the rail: one line per past edition with the 36-team league phase (2024/25 on), "8th ended on N pts · 24th ended on N pts", each line opening that season in History. The numbers are computed from the History data (FK-64), never typed in. An edition whose league-phase table can't be rebuilt from that data shows nothing rather than a guess; if none can, the block isn't shown. No projection of this season's cut line.
**Unblocked (2026-12-06):** footykit FK-87 shipped (v0.98.0)
**Tests:** unit: the two numbers for each edition equal the 8th and 24th rows of that edition's rebuilt final table. e2e: the block lists one line per available edition and a click opens History on that season; with History data missing there is no block.
