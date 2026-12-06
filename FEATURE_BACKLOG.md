# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1, FK-2, ... (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### FK-91 — Match links: Google shows the match first, not an AI answer
**In short:** Clicking a match opens Google with the match itself (score, teams, date) at the top instead of an AI-written summary.
**Batch:** C
**What:** owner's report (2026-12-05, with a screenshot): the link from `matchUrl` (`src/data/snapshot.ts`, FK-10), "Real Madrid vs Internazionale Sep 8 2026", opened on Google's AI overview. The owner tested three links by hand and all three put the match on top: the same search with ` -ai` at the end, the teams with ` -ai` and no date, and the teams alone. Use the first, because it keeps the exact date (clubs can meet more than once): the search text becomes `Home vs Away Mon D YYYY -ai`, the `-ai` as the last word, URL-encoded like the rest. No `udm=14` (it would remove the match box as well). Every other place that builds a Google match search must go through `matchUrl` or get the same ending, so no link is left on the old text. CazéTV and FIFA links are untouched.
**Tests:** unit: `matchUrl` for Arsenal v Borussia Dortmund on 2026-11-24 gives a google.com/search link whose decoded `q` is exactly "Arsenal vs Borussia Dortmund Nov 24 2026 -ai" and has no `udm`; a search of the source finds no Google match search built outside `matchUrl`. What Google shows can't be tested automatically: the owner checks one link by hand after it ships.

### FK-83 — World Cup bracket: rest and travel before each knockout match
**In short:** Every knockout card in the World Cup bracket shows each team's days of rest since its last match and how far it travelled, so an uneven rest is obvious at a glance.
**Batch:** D
**What:** port of calendarkit's v1.52.0 and CK-43's full-screen bracket. On the World Cup bracket cards (FK-69) add per team: days since its previous match and the distance from that match's stadium to this one, with the difference between the two teams marked when one had at least a full day more. In the Simulator and the thirds race (FK-71) it follows the picked teams. Only for editions whose data has dates and venues; others show nothing rather than a guess. World Cup only: clubs keep the windows rule (no day counts for clubs).
**Tests:** unit: rest days and km for the 2026 knockout matches match hand-checked values for at least four ties. e2e: a 2026 round-of-16 card shows both teams' rest and travel; an edition without venue data shows none; the bracket still fits one screen.

### FK-87 — Champions League page: "if it ended now" in a rail on the right of the table
**In short:** On a wide screen the empty space to the right of the Champions League table shows who would meet whom if the league phase ended now, and it stays in view while you scroll the 36 rows.
**Batch:** E
**What:** owner's ask (2026-12-05, with a screenshot: "a lot of dead space on the right side"). Today the "if the league phase ended now" pairings (`src/components/UclKnockout.tsx`) and the rules sit under the table, 36 rows down. Put a sticky rail to the right of the table (`src/components/UclPage.tsx`, `ucl.css`), League phase tab only, holding: the 8 play-off pairings as the places stand now (9th–24th, seeded side marked) and, beside each pair, the two places waiting in the round of 16 (1st–8th), from the same code the section below uses (no second copy of the logic). Team names are the usual links. Once the real ties exist (league phase over) the rail is gone and the page is as today. The rules sections stay under the table.
Width rule (this is what keeps it from clashing with the rest of the backlog): the table's columns always come first. The rail shows only when the whole table, with the Stakes column (on from matchday 6) and FK-89's column if built, plus the rail fit side by side with no horizontal scroll bar and no column squeezed; otherwise the pairings stay under the table exactly as today. Never on a phone. Nothing may exist only in the rail. FK-82's table popups and the simulator's table get no rail. Nothing goes under the header line (FK-75).
**Tests:** e2e at 1920 × 900 on a mid-phase snapshot: the rail is beside the table, lists 8 pairings that match the "if it ended now" section's, and is still visible after scrolling to row 36; with the Stakes column on (matchday 6+ snapshot) there is no horizontal scroll bar and the rail either fits or is under the table; at 1280 wide and at phone width the pairings are under the table and there is no rail; on a finished league phase there is no rail.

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
