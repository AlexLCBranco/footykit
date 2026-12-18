# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

### FK-138 — "Who is this guy": find any player and see who he is in one line
**In short:** A new Player page under Tools: type a few letters of a name, pick the player, and see one line about him (club, position, age, country, shirt number, height, this season's games, goals and assists) with links to his ESPN pages.
**Batch:** O

From U-5 (backlogkit's unassigned ideas, 2026-12-18), now assigned here. The owner: "im watching a game or prepping for a game or looking at a box score and im like ok i need information on this guy who is this guy"; he wants "a directional website": search a player, get links to everything; "just the directional links work", with a few facts on the page itself as a bonus, like statmuse-builder's player line (team · age · year · pay · draft · country). It must cover the Brasileirão. No pay ("salaries there are kinda private and weird"). Personal tool, not public for now: "an insane version for myself". Desktop, like the rest of footykit.

Checked in Claude chat (2026-12-18, first part of the feed only): ESPN's roster feed, `https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/teams/819/roster`, gives per player: ESPN id, full name, age, date of birth, citizenship, position, shirt number, height, weight, this season's totals (appearances, goals, assists, cards; a goalkeeper's saves and goals against) and links to his ESPN pages (overview, stats, matches, news, bio, transfers). No photo, no birth place, no pay, no list of past clubs.

What to build:
- The player list: the snapshot job (`scripts/update-snapshot.ts`) also saves one file with every player of every club in every league footykit loads that ESPN gives a roster for: id, name, club, league, and the fields above. One static file, loaded only when the Player page opens (Vercel budget). A club whose roster ESPN does not give is skipped and counted in the job's log, never guessed.
- The page: Tools → "Player", its own address, tab title "Player" then the player's name. The search box has the cursor when the page opens. From 2 letters on, a list of matches, each with club and league so two players of the same name can be told apart; accents and case do not matter ("vini" finds Vinícius); arrow keys and Enter work; Enter alone picks the first. Each player has his own address, so Back, reload and a bookmark work.
- The line about him, in this order, a missing field left out: club (its logo, opening the club in footykit) · position in a word · age · country · "#10" · height in metres · "this season: 37 games, 12 goals, 5 assists" (a goalkeeper: games, saves, goals let in). Hovering the age shows his date of birth. Under it one sentence saying where the facts come from and when they were last updated.
- ESPN links right under the line, straight to his pages: Overview, Stats, Matches, Transfers, News.
- "Recent": the last 12 players opened, one click each, kept in the browser.
- The names in the top scorers and assists lists (FK-121) open his Player page.
- Empty and not-found states in plain words: "Type a player's name." and "No player called 'xyz' in the leagues footykit follows. Only players of those leagues can be found."

Tests (automatic, saved sample rosters): the job writes the file and skips a club with no roster; search by part of a name, without accents, with two namesakes; keyboard pick; a player's address reloads to him; the line for an outfield player, a goalkeeper and a player with missing fields (nothing invented, no "undefined"); the ESPN links' addresses; Recent keeps 12; a top scorer's name opens his page; the list file is not requested on any other page.
**Estimate:** build ~50–70 min · suite ~6 min

### FK-139 — Player page: links to the best site for each thing about him
**In short:** Under a player's line, a row of labelled links grouped by what you want to see (his career and transfers, match ratings, deep stats, how he plays, highlights, news), each opening the best free site for it.
**Batch:** O

From the owner, 2026-12-18 (U-5): "get the best apps for everything man". Builds on FK-138.

Sites, chosen in Claude chat by what each is best at. None of their addresses was checked there:
- Career, transfers, contract end, market value, injuries: Transfermarkt.
- Match ratings, his games one by one, heat map: Sofascore.
- Season stats and shot map: FotMob.
- Strengths, weaknesses and style of play in words: WhoScored.
- Stat tables for every season: FBref.
- A quick picture of what kind of player he is (foot, positions, video-game ratings): SoFIFA.
- Brazilian football in depth (state championships, lower divisions): oGol.
- Highlights: a YouTube search for his name and "highlights".
- Background: Wikipedia.
- Latest news: a Google News search for his name and club.
- Only for players in the Premier League, LaLiga, Serie A, Bundesliga and Ligue 1: StatMuse (a question box: "<name> stats this season"), Understat (shots and expected goals), Capology (pay).

Checked in Claude chat, 2026-12-18, in a real browser, with Agustín Rossi (Flamengo) unless said otherwise. Addresses that worked are a starting point; the build still proves each for its three players.
- Transfermarkt: `https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=<name>` opens its search results page (his row was not confirmed).
- WhoScored: `https://www.whoscored.com/search/?t=<name>` works; his page was the result.
- Wikipedia: `https://en.wikipedia.org/w/index.php?search=<name>+footballer` works; his article was first.
- StatMuse: `https://www.statmuse.com/fc/ask?q=<question>` works (Bukayo Saka, "stats this season").
- oGol: `https://www.ogol.com.br/search.php?search_string=<name>` jumps straight to ONE player, and it was the wrong one (a namesake at another club). With `&op=all` added it lists every match (6 players, Flamengo's among them): use that form.
- Sofascore: its own search address (`/search?q=`) is a 404. A "first result" web search, `https://duckduckgo.com/?q=!ducky+site:sofascore.com+<name>+<club>`, landed on his player page; for the single-name "Andrew" + Flamengo it landed on a player page called Andrew, not confirmed to be the right one.
- FotMob: its own search address sends to the home page. The same "first result" search landed on his player page.
- Understat: the "first result" search for Bukayo Saka landed on a match page, not on him. No working address found: leave it off unless the build finds one.
- Capology: the "first result" search reached a player address for Bukayo Saka, but the page sat behind a "checking your browser" screen in the automated browser, so its content was not seen.
- FBref and SoFIFA: both search addresses (`https://fbref.com/en/search/search.fcgi?search=<name>`, `https://sofifa.com/players?keyword=<name>`) showed only a "checking your browser" screen in the automated browser. Not verified either way.
- YouTube and Google News searches: not tested.
- The "first result" search depends on a search engine's ranking: the hover text of such a link says "opens the first search result for his name, it can be the wrong player".

Check first, per site, and write the result in the report. In this order of preference: (1) straight to his page, when footykit knows his id there (today only ESPN); (2) the site's own search-by-name address; (3) a web search limited to that site with his name and club, landing on the first result if a free search engine offers that reliably. Open each address for three players: one from the Brasileirão, one from the Premier League, one known by a single name (the feed has "Andrew"). A site with no address that works for all three, or that does not cover his league, is left off for that player (or dropped, and named in the report). Never a link that lands on an error or an empty page.

What to build: the links as a row of small buttons under FK-138's ESPN links, grouped under short labels ("Career and transfers", "Ratings and games", "Stats", "How he plays", "Watch", "Read"), each button the site's name with one line on hover saying what you get there ("Transfermarkt: every club he played for, his contract, his value"). All open in a new tab. Links that only search say so on hover ("opens a search for his name"). The five-league sites show only for players of those leagues. The site list lives in one file (name, group, what you get, how its address is built, which leagues), so adding a site is one entry.

Tests (automatic): every site's address for the three sample players; five-league sites absent for a Brasileirão player; a site marked as not covering a league is absent there; the hover lines; a new entry in the site file appears on the page. A script like statmuse-builder's `scripts/check-sites.mjs` opens each address for one player and reports status, run by hand or on demand, not in CI.
**Estimate:** build ~35–50 min · suite ~6 min
