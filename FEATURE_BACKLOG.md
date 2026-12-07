# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1, FK-2, ... (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### FK-92 — Champions League table: drop the "Left" column
**In short:** The "Left" column goes: the clickable match boxes already show the games still to play.
**Batch:** A

From the owner, 2026-12-07 (screenshot): the "Left" text ("@ARS LAS @SHK") repeats the boxes next to it.
- Remove the `Left` column (`Left` in `UclPage.tsx`) from the table and from its simulator if it shows there.
- Its hover gave each remaining opponent's pot and place now: make sure a match box's own hover has both, so nothing
  is lost.
- The freed width goes to the columns that stay (no new dead space on the right; the rail keeps its place).
- Tests: update the UCL table checks; e2e that a box's hover names the opponent's pot and place.
