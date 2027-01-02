# Using footykit's Slate in the gauntlet

For a gauntlet widget that shows one day of football matches as Slate cards. Self-contained: an assistant in the
gauntlet repo can follow it without reading footykit's code. It mirrors calendarkit's Slate part
(calendarkit's docs/slate-in-gauntlet.md); the differences are listed at the end.

**Install** like calendarkit: a package pinned to a footykit commit,
`"footykit": "https://codeload.github.com/AlexLCBranco/footykit/tar.gz/<commit>"`. Import from
`footykit/src/slate/index.ts` only.

**One origin.** footykit is served at gauntlet-home.vercel.app/football/ through the gauntlet's rewrites, so the
whiteboard and footykit share localStorage. The snapshot (`/football/data/snapshot.json`), the day function
(`/football/api/day`), the logos (`/football/logos/…`) and the font all live under `/football/`: don't copy them.

**Live kit (FK-76, the way calendarkit's works): no pin.** footykit's build also writes the Slate part as a kit:
`/football/slatekit/manifest.json` (never cached) is `{ api, version, js, css }`. Load `css` as a stylesheet and
`import(js)`: one ES module with every name below plus `SLATEKIT_API`. Before importing, hand over the page's own
React (the kit bundles none, so the cards are part of the page's React tree):
`globalThis.__footykitHost = { react, jsxRuntime, reactDom }` (the `react`, `react/jsx-runtime` and `react-dom`
modules, React 19). If `api` is higher than the one the gauntlet was written for, keep the pinned copy until the
gauntlet is updated; names are only ever added without a bump.

**One card and the day's list (FK-77, for the combined Slate).**
- `slateMatches(data, day)` — the day's matches in start order: `{ id, start, startMs, timeUnknown }`, `start` an exact
  instant (ISO, UTC). The day is the combined Slate's: São Paulo time, and a start before 05:00 counts for the day
  before (`slateDayOf(instant)` gives the day of any instant, for the other sport's games too). footykit's own Slate
  (and `SlateDay`) still shows the viewer's local day from midnight; for football the two agree on São Paulo time.
- `SlateMatchCard` — one match's card alone, exactly the Slate's card (561 × 96 without notes). Props: `data`,
  `matchId` (an id from the list), and `SlateDay`'s `timeZone`, `notes`, `teamLink`, `live`, `gameMenu`, `weather`,
  `now`; `width?` (default the card's width; with notes, the room it is given). Cards with `live` on share one
  request per day.
- `SlateMatchCard` draws any match of the snapshot (FK-99, v0.112.0), also one of a club that is not followed (before,
  only the followed clubs' matches; such an id drew nothing).
- Neither the kit's cards nor `SlateDay` draw the small tags beside the teams (the site's own Slate does).
- The game button "⋯" (FK-40) is on by default since FK-122 (v0.131.0), as on calendarkit's cards: a host that leaves
  `gameMenu` out gets it; `gameMenu: false` hides it. Its pop-up lists, in calendarkit's order, the betting site's
  football page, then the home club's and the away club's injuries and suspensions.

**The card without `notes` (FK-163, v0.170.0; for gauntlet GT-165).** A card (or `SlateDay`) drawn without `notes` has, with nothing
to pass: the eyes at its right edge (the marks menu of a card with notes) and the match's note in one line after the
stadium. Both read and save `localNotesStore()`. A click on that line opens the note box on the card, which is then
taller until the note is left. All three are inside `.fk-card-venue`; a card inside a `.fk-pop` window draws none of them.
- `bets?: readonly string[]` (`SlateMatchCard`) — short lines right of the game squares, before the eyes: the first beside
  the home team, the second beside the away team, the rest behind "+n" (all of them in its hover). E.g.
  `["Brighton G ×2 · won", "Brighton 2h G · lost"]`. Not drawn on a card with `notes`.
- In the usual 561 px card a bet has about 66 px: two small lines of about 11 letters, longer ends in "…" (whole on
  hover), and the names get 29 px less. Pass a `width` over 561 (from about 620) and the card fills it, the extra room going
  to the bets.

**My Slate (FK-99, v0.112.0; for gauntlet GT-33).** footykit's "My Slate" (FK-97) is the matches the person starred;
a star belongs to the match and can be on any match of the snapshot (also a club that is not followed, starred on a
league's or a cup's Slate).
- `localPicksStore()` — the page's stars store (one per page, localStorage `fk:picks:v1`: a list of match ids; follows
  other tabs, so a star clicked on footykit's site shows on the whiteboard at once). A `PicksStore`: `has(id)`,
  `toggle(id)`, `all()` (a Set, the same one until a star changes), `subscribe(id | '*', fn)` (returns the undo),
  `listen()`. `createPicksStore(storage?, window?)` makes a separate one (tests); `PICKS_KEY`, `parsePicks`.
- `usePicks(store, on)` — a React hook: every starred id, re-drawing on any change (`on` false: never).
  `usePicked(store, id)` — is this match starred, re-drawing for this match only.
- `slatePickedMatches(data, day, picked)` — the starred matches of a day (`picked`: `store.all()` or `usePicks(…)`), in
  start order, in `slateMatches`' shape and with its day rule (São Paulo time, the day starts at 05:00). Any match of the
  snapshot. A star on a match the snapshot no longer has counts for nothing.
- `slatePickedDays(data, picked)` — the days (same rule) with a starred match, in order: where My Slate's arrows stop.
- `picks?` — a prop of `SlateMatchCard` and `SlateDay`: pass the store and every card gets its star (☆ / ★, beside the
  time; one click stars or unstars, saved at once). Leave it out: no star, as before. The card's size does not change.
- A typical My Slate: `const picks = localPicksStore(); const picked = usePicks(picks, true);` then
  `slatePickedMatches(data, day, picked).map((m) => <SlateMatchCard key={m.id} data={data} matchId={m.id} picks={picks} … />)`.
- Live scores (`live`) work for every starred match: `/football/api/day` answers for every competition footykit shows.

**Cup brackets (FK-149, v0.156.0; for gauntlet GT-155).** A cup's knockout rounds as plain data, from the snapshot
already loaded (no request).
- `cupBracketComps(data)` — the cups there is a bracket for: `{ comp, name }[]`.
- `cupBracket(data, comp)` — `{ comp, name, season, rounds }`, or undefined for a competition without a knockout. The
  World Cup is not in the snapshot: `cupBracket(data, 'fifa.world', await loadWorldCup(2026))` (one file, the one
  footykit's own page reads; any edition from 1930).
- A round: `{ name, legs, ties }`, first round first, `legs` = games per tie (1 or 2). `ties` always has every place of
  the round; one not drawn yet is `{ legs: [] }`, and a tie can have only one team (`a`) known.
- A tie: `a`, `b` (`{ id, name, short, abbr }`), `legs` (`{ id, day, start?, home, away, score?, pens? }`, to be played
  ones without a score), `score` (the aggregate, [a, b]), `pens`, `winner` (a team id), `next`.
- `next` — the place in the next round's `ties` this tie feeds. **Missing = not known**: many cups draw each round anew,
  so don't read a pairing from two ties being side by side. Where known, tie `j` is fed by `2j` and `2j + 1`, or by `j`
  alone when both rounds have as many ties (Champions League play-offs → round of 16: the other team starts there).
- A domestic cup starts at its first round of 16 ties or fewer that halves down to the final, as on its page.

**Hover windows (FK-108, v0.119.0; for gauntlet GT-30).** The cards' hover windows (streak, season series, competition,
game links) are one at a time across every card of the page: a window opening closes the one open at once, in the same
render, whichever card it belongs to.
- **When and where (FK-165, v0.172.0; the numbers are bettracker BT-371's).** A window opens once the mouse has rested 300 ms on its
  chip, and stands beside the host's `.gs-slate` when there is free room in the browser's window, else clear of the
  card's `.gs-sport-cell` and of the cells next to it. A host that renames those two classes must tell footykit
  (`LISTS` in src/components/hoverRule.ts). `closeSlatePopups()` also stops a window that is about to open.
- `closeSlatePopups()` — closes the open hover window now (after a pan or a zoom), without waiting for its own
  close. A season series pinned by a click is not a hover window: it stays (Escape or a click outside closes it).
- `setSlatePopupLayer(el)` — draws every window in `el` (the season series too, which is otherwise drawn inside its
  card): fixed to the window, so an item over the Slate never covers them. `null`, or an element no longer on the
  page: as before (the season series inside the card, the others on the page's body). Each window carries footykit's
  colours itself (`.fk-pop`), so `el` needs no footykit class.
- `claimPopup(close)` / `releasePopup(close)` — the gate itself, calendarkit's names and use: `claimPopup(noop)` then
  `releasePopup(noop)` is the same as `closeSlatePopups()`. footykit's gate is its own: it does not close calendarkit's
  windows (or the other way round); a host with both kits claims each.

**Inputs** (`SlateDay` props; nothing else is read — no URL, no app state):
- `data` — `await loadFootyData(timeZone)`: fetches the snapshot once per page (every widget shares the promise; a
  failed load retries on the next call) and indexes it in that zone.
- `day` — the local day, `YYYY-MM-DD` in `timeZone`. A day without matches says so.
- `timeZone?` — IANA zone (default: the browser's); the same one `data` was built with.
- `notes?` — `localNotesStore()` (one store per page, localStorage `fk:notes:v1`, follows other tabs). Leave it out for
  info-only cards.
- `width?` — the CSS width the cards fill (default 1840).
- `teamLink?` — `(teamId, day) => teamCalendarUrl(teamId, day)`: team names open that club's Team Calendar around the
  day in a new tab. Leave it out: team names are plain text.
- `live?` — `true` fetches the day's live scores and 3-way odds (`/football/api/day`, CDN-cached), again every minute
  only while a match is live or about to start. Default off: no request at all.

**Notes format** — `localStorage["fk:notes:v1"]`: `{ "<ESPN match id>": { "pre", "live", "post": string, "shown":
"pre" | "live" | "post", "marks"?: string[] } }` (FK-113: the match's marks, ids from `src/slate/marks.ts`, e.g.
`["will-live", "part-2h", "stay-away", "one-bet"]`; calendarkit CK-55's ids, football has no `part-4q`; `"fmt"?: { "pre"?: Seg[], "live"?: Seg[], "post"?: Seg[] }`, FK-114: a slot's styled
words, `Seg` = a plain string or `[text, { c?: "white"|"red"|"yellow"|"green"|"blue"|"grey", b?, i?, u?, s?, h?: 1 }]`
(`src/slate/richNote.ts`, calendarkit CK-56's form), used only while its texts put together are exactly that slot's
text, so a writer that changes the text without it makes the slot plain again, never wrongly styled; a reader that
doesn't know `marks` or `fmt` must keep them when it saves the note), the same rules as calendarkit's `ck:notes:v1` (three slots, only the person switches
them; a note belongs to the match). The gauntlet's backup already saves and restores it: it exports every localStorage
key and saves on any change, footykit's tab included.

**A day's note (FK-156, v0.169.0)** — `localStorage["fk:notes:days:v1"]` (`DAY_NOTES_KEY`): `{ "2026-11-21": { "text": string,
"fmt"?: Seg[] } }`. `localNotesStore()` has it under its date (`get('2026-11-21').pre`), so `all()` has dates among the match
ids. `SlateDay` does not draw it; only footykit's own Slates do.

**Must know**
- At rest the part starts no timer and no animation frame (tested: tests/slate-part.test.tsx).
- The part imports nothing from footykit's app shell (tested).
- Copies: `copyColumns(n, cardSize)` is the largest-cards rule footykit's own Slate copy uses (page 1920 × 911;
  `COPY_GAP` −1, a shared border, and `COPY_MARGIN` 12 px around, as calendarkit's).
- Cards (FK-35) are calendarkit's size: `SLATE_CARD_WIDTH` × `SLATE_CARD_HEIGHT` (561 × 96 info-only since FK-73's stadium line, 18 px; before that 561 × 78: calendarkit's 509 plus 20 px for FK-53's bigger strip squares and 32 px for FK-50's streak track), the grid tight
  with shared 1 px borders, "SLATE · 19-11 · Football" across the top. `slateHeaderLabel(day, ['NBA', 'Football'])` gives
  a combined Slate's header.

**Differences from calendarkit's part**
- Team links are a prop (`teamLink`), not a context provider.
- Live scores and odds are one switch (`live`), not an odds store.
- Days are local days (football's days are not tied to US Eastern dates).
