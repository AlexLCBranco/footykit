# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1, FK-2, ... (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### FK-88 — Champions League rail follows the team you hover
**In short:** Hovering a team's row turns the rail into that team's picture: who it would face now, who waits after that, and its games left with each opponent's place and form.
**Batch:** F
**What:** owner's OK (2026-12-05). Needs FK-87's rail. Hovering any part of a row shows in the rail, for that team: its place and zone in plain words; if 9th–24th, its play-off opponent as the table stands and the two places it would meet in the round of 16; if 1st–8th, the two play-off pairs one of which it would meet; if 25th–36th, "out as it stands" and the points gap to 24th; then its league-phase games left, one line each (date, home or away, opponent with its current place and last 5). The rail keeps the last hovered team when the pointer leaves the table (so its links can be clicked) and a × in the rail returns it to FK-87's default view. Hovering a place (#) keeps lighting up the related places as today; both come from the same row hover, not two separate states. Where there is no rail (narrow screen, phone) nothing changes.
Blocked: waits for footykit FK-87
**Tests:** e2e at 1920 × 900: hover the 10th-placed row, the rail names the 23rd/24th pair and the 7th/8th places and lists its games left with the right opponents' places; move the pointer into the rail, the team stays and a link in it works; × returns the 8 pairings; hover a 30th-placed row, the rail says out as it stands with the gap to 24th.

### FK-90 — Champions League rail: the points 8th and 24th place ended on in past seasons
**In short:** The rail shows how many points 8th place and 24th place finished with in each past Champions League league phase, so the current totals have something to be measured against.
**Batch:** F
**What:** owner's OK (2026-12-05). Needs FK-87's rail. A small block at the bottom of the rail: one line per past edition with the 36-team league phase (2024/25 on), "8th ended on N pts · 24th ended on N pts", each line opening that season in History. The numbers are computed from the History data (FK-64), never typed in. An edition whose league-phase table can't be rebuilt from that data shows nothing rather than a guess; if none can, the block isn't shown. No projection of this season's cut line.
Blocked: waits for footykit FK-87
**Tests:** unit: the two numbers for each edition equal the 8th and 24th rows of that edition's rebuilt final table. e2e: the block lists one line per available edition and a click opens History on that season; with History data missing there is no block.
