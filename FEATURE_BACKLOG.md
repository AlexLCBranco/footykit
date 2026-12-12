# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-113 — Slate: mark a match with the eyes, stay away and more
**In short:** Each match on the Slate gets the same mark buttons as the NBA Slate: "I'll watch", "I watched", "stay away", "one bet".
**Batch:** A
From the owner, 2026-12-10 (the request names the Slates of calendarkit and footykit): see calendarkit CK-55, whose
spec is the design. Read it with `git -C ../calendarkit show origin/main:FEATURE_BACKLOG.md` or, once built, its BUILT.md
and code.
Blocked: waits for calendarkit CK-55
- The same single spot under the switch-description button, the same menu, marks, look, hover texts, counts rule,
  storage next to the match's notes and "Copy as image" behaviour as CK-55 (owner, 2026-12-10: no card and no Slate
  may grow; everything sits in that dead space), on every football Slate (the full Slate, the per-competition Slates, My Slate).
- Football has no quarters: the "will watch" choice is "whole match · 2nd half only".
- Card size does not change; the Slate speed tests still pass.
**Tests:** as CK-55, on the full Slate and on My Slate.

### FK-114 — Slate notes: colour or style only the words you selected
**In short:** In a match's note, select a few words and make just those red, bold and so on, as on the NBA Slate.
**Batch:** A
From the owner, 2026-12-10: see calendarkit CK-56, whose spec is the design.
Blocked: waits for calendarkit CK-56
- The same bar, the same styles, the same saved form as CK-56 (a note styled on one site must read right in the
  gauntlet's widgets of both), on every football Slate that has notes.
- Old notes open unchanged; the note keeps its fixed size and own scroll.
**Tests:** as CK-56.

### FK-116 — Slate hover windows can be drawn smaller or bigger, for the whiteboard
**In short:** Nothing changes on the FootyKit site: a football card's hover windows can follow the size of a Slate drawn small or big on the whiteboard.
From the owner, 2026-12-12, for gauntlet GT-39 ("popups have to be dynamic with widget sizes"): see calendarkit CK-66,
the same change for the NBA Slate.
- Every hover window of a football card (the streak, the season series, the competition's table, the game links, the
  small hints) reads, when it opens, the CSS custom property `--slate-pop-scale` from the hovered element (set on it or
  on any parent; none = 1) and is drawn at that scale, also inside the host's layer (setSlatePopupLayer).
- Where it goes is worked out from its drawn size: a scaled window still stays inside the window of the browser and
  still sits next to what was hovered.
- On the FootyKit site nothing sets the property, so nothing changes there.
**Tests:** as CK-66: half as wide at 0.5 (within 2 %), fully visible near the edge, unchanged without the property.
