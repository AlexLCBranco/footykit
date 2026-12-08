# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-98 — Slate: the notes bar from calendarkit (Switch all, Show / Hide notes)
**In short:** Above the Slate's cards there is a notes bar: one click puts every card's note on PRE, LIVE or POST, and one button hides or shows all the notes.
**Batch:** B
From the owner, 2026-12-08 (screenshot of calendarkit's Slate bar: "Notes · Switch all: PRE LIVE POST · Show notes"):
"the slate on footykit inside footykit should have this feature". After FK-95 and FK-97 (the bar is on every Slate
made there).
- Today each card's note has its own switch (⇄) and nothing acts on the whole day. The store already has the
  action (`showAll` in `src/slate/notes.ts`); no screen uses it.
- The bar sits above the cards on every Slate inside footykit ("All matches", each league's and cup's Slate, "My
  Slate"): the word "Notes", then "Switch all:" with three buttons PRE, LIVE, POST, then one button that reads
  "Show notes" or "Hide all notes".
- A Switch all button puts every card on show on that Slate, that day, on that slot, and saves it at once like a
  card's own switch. No text is lost. The buttons are off while the notes are hidden or the day has no matches.
- Show / Hide notes works as in calendarkit today (`NotesTools` in calendarkit's `src/components/SlateView.tsx`):
  same wording, same state when the page opens, same rule on what is remembered. Hiding never deletes a note.
- The bar is never in a copy or a capture of the Slate. The header rules hold (FK-75): nothing crosses the header
  line and the line does not get taller.
- Not in this item: Export / Import buttons (calendarkit's bar has them; the owner did not ask for them here).
- Tests: unit that Switch all changes only that day's listed matches and keeps every text; e2e: Switch all to LIVE
  on one Slate, see it on the other Slates and after a reload; hide and show; the bar is not in a copy.
