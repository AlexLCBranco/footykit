# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

From the owner's batch of 2026-12-28 (Claude chat).

### FK-149 — Cup brackets handed to the gauntlet
**In short:** Nothing changes on screen here: footykit gives the gauntlet each cup's knockout bracket, so its Bracket widget can show it.
**Batch:** A
**Why (owner, 2026-12-28, on playable brackets in the gauntlet):** "soccer with the cups" (gauntlet GT-155 waits for this).
**What:** For every competition whose knockout rounds footykit already draws (the Champions League, the Libertadores, the domestic cups and the World Cup where it has them), one function, shared with the gauntlet the way the football Slate is, that gives the bracket as plain data: the rounds in order with their names, each tie with both sides, the legs played with scores, the aggregate and who went through, and the ties not drawn yet as empty places. It reads the data the app already has: no new source, no new request. A competition with no knockout round gives none.
**Tests:** unit: the bracket of a two-legged cup and of a one-game cup from fixtures; a round not drawn yet.
**Estimate:** build ~45 min · suite ~10 min
