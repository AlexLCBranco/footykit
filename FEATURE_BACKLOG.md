# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1, FK-2, ... (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### FK-89 — Champions League table: best and worst place each team can still finish
**In short:** Each team in the Champions League table shows the highest and lowest place it can still end the league phase in (for example "1st–19th").
**Batch:** E
**What:** owner's OK (2026-12-05). A "Can finish" column on the UCL league-phase table, shown from matchday 5 until the league phase ends. Points only, the same standard as the stakes chips (`src/data/uclStakes.ts`): best = 1 + the number of teams already on more points than this team can reach; worst = 36 − the number of teams that can no longer reach this team's points. Teams that can end level on points count as able to finish either side. The hover says in one plain sentence that it counts points only, so the real range can be narrower but never wider. A range that sits wholly inside one zone is drawn in that zone's colour. It must never contradict a stakes chip: "Top 8 settled" means worst ≤ 8, "Out" means best ≥ 25.
Clash rules: UCL table only (the six league tables are FK-81's and the relegation race's business). If FK-81's column-set switch is on the UCL table when this is built, the column belongs to Main. If FK-79 has turned the UCL stakes code into shared "certain" helpers by then, use them instead of a second copy. This column counts as part of the table in FK-87's width rule, so it can push the rail under the table; it never makes a scroll bar.
**Tests:** unit on recorded snapshots: for every team best ≤ current place ≤ worst; the final place of every team in a finished season is inside every range shown for it at matchdays 5, 6 and 7; ranges agree with every stakes chip. e2e: the column is on at matchday 5 and absent at matchday 4 and on the final table; no horizontal scroll bar at 1920 × 900 with the Stakes column on.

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
