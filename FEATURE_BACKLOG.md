# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-143 — Brasileirão 2027: the new season loads
**In short:** The Brasileirão and the other calendar-year competitions show the 2027 season; 2026 moves to History.
**Batch:** A
**Why (owner, 2026-12-23):** "ARE THE BRASILEIRÃO NEW SEASON AND NEW STYANDING LOADING UP ON FOOTYKIT THE SEASON STARTS IN JANUARY THERE I THINK THE SCHEDULES ARE OUT"
**Read in the code (Claude chat):** `config/season.ts` has `'bra.1': 2026`, and `scripts/update-snapshot.ts` keeps only events of that season year, so 2027 games are dropped. Also written for 2026 only: `config/conmebol.ts`, the Brasileirão places (REC 2026), `config/relegation.ts` (its source), `config/fifa-windows.ts`.
**Known (CBF, basic table of 2026-12-19, from news reports; check it again):** round 1 on 27-28 Jan 2027, last round 1 Dec 2027; exact days and times come later, in the detailed table.
**What:**
- First check that ESPN has the 2027 games. If it does not yet, say so in the build notes and make the switch happen by itself when they appear, with no new build.
- The Brasileirão is the 2027 season everywhere: its 20 clubs (promoted in, relegated out, with crests), its games in every view, the table at zero until round 1. 2026 is in History.
- Copa do Brasil, Libertadores and Sudamericana switch the same way. Where the 2027 rules or draw are not known yet, the page says so (as FK-128 does) and never shows 2026's as if it were 2027's.
- The Brasileirão places (Libertadores, Sudamericana, Z4): check the 2027 rules; if they did not change, say so with the source.
- The 2027 FIFA windows and the stop for the Women's World Cup are marked.
- Next January must not need this again: the year lives in one place, or is worked out from the date.
**Tests:** unit: a 2027 game is kept and a 2026 one is not in the current season; the table of 20 clubs at zero. e2e: the Brasileirão page shows 2027 and round 1's games; History has 2026.
**Estimate:** build ~60–90 min · suite ~5 min

