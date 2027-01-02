# Feature backlog — footykit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are FK-1 and up: a new item takes the highest FK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; FK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Dropped: FK-41 (moved to IDEAS.md as I-12 on 2026-11-19), FK-63 (moved to IDEAS.md as I-16 on 2026-11-21)

## Ready

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

From CalendarKit (note 8): "we made a lot of changes to calendarkit so lets go through stuff that should be translated to footykit". Claude chat listed what CalendarKit shipped since 2026-12-15 that footykit does not have; he took all of it ("fine with everything except 6", then, after a drawing of 6, "build it if it sucks we change it back imma save a few screenshots to compare"). For FK-152 to FK-161: the model is the CalendarKit item named in each (read its code on that repo's `main`, private build), with football's own data and words. Whatever footykit already has is skipped and named in the report.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

A batch from Claude chat (2027-01-02, a deep dive on FotMob, https://www.fotmob.com, read in the owner's Chrome, logged out). The owner's words are in quotes. No part of footykit knows a FotMob id today (it holds ESPN's ids only), so each item says where its ids come from.

### FK-166 — Player page: a FotMob button under "Ratings and games"
**In short:** A player's page gains a "FotMob" button that opens his FotMob page: a rating for every game he played, his season shot map, his transfer value and his career, for Brasileirão players too.
**Batch:** A
**Why (owner, 2027-01-02, Claude chat, the deep dive on FotMob; to the three links Claude chat said it would build: "whatever u suggest"):** FotMob (FotMob AS, Bergen, Norway; free, no account) has a page for every player with nothing locked, and it covers the Brasileirão, the Libertadores and the state leagues as deeply as Europe. FK-139 left it out on 2026-12-18 only because its automated check was refused by DuckDuckGo (REPORTS.md, Batch O: "Dropped, not proven"); the "Ratings and games" group has had no site since.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://www.fotmob.com/players/616528` opened Agustín Rossi's page (the name part of the address is optional): height, age, foot, country, transfer value and its chart, contract end, career, a line per match with his rating, season shot map, heatmap and traits. A player's address needs FotMob's own number: `/players/agustin-rossi` and `/players/0/agustin-rossi` opened nothing. FotMob's search cannot be linked: the header box found "Agustin Rossi" but the address does not change, "Rossi Flamengo" gave "No results", and `/search?q=Andrew` landed on the home page with the word in the match filter. The first-result search does reach him: `https://duckduckgo.com/?q=!ducky+site%3Afotmob.com+Agust%C3%ADn+Rossi+Flamengo` landed on `/players/616528/agustin-rossi`, and the same with "Andrew Flamengo" landed on `/pt-BR/players/958283/andrew`, who is the Andrew in Flamengo's squad on FotMob (958283). Bukayo Saka was not tried.
**What:**
1. One entry in `config/playerSites.ts`: id `fotmob`, name "FotMob", group `ratings`, reach `first`, address `firstResult('fotmob.com', p)` (name and club), every league, also for a player known by one name (no `fullNameOnly`).
2. Its hover's first line: "a rating for every game he played, his shots and his value". The rest of the hover as the other `first` sites would say it: it opens the first result of a search, which can be another player.
3. Its `checked` line is the hand check above, with its date, because `npm run check-sites` cannot prove it: DuckDuckGo refuses the automated browser. The check script must not fail or drop the entry for that reason; it says "checked by hand" for it.
4. A link only: nothing of FotMob is read or drawn by the app (idea I-25).
**Chosen in Claude chat, not yet confirmed by the owner:** the button goes in "Ratings and games" and not in "Stats". It is shown for one-name players too, on the strength of the one check on Andrew.
**Tests:** unit: the entry's address for Rossi, Saka and Andrew is the first-result address with name and club; the group "Ratings and games" is drawn once it has a site. e2e: the button is on a player's page with that address.
**Estimate:** build ~20 min · suite ~10 min

### FK-167 — A competition's page: a link to its FotMob stats
**In short:** Every league and cup page gains a "FotMob" link that opens that competition's stats on FotMob: its leaders in goals, expected goals, ratings and about 70 other lists.
**Batch:** A
**Why (owner, 2027-01-02, Claude chat, the deep dive on FotMob: "whatever u suggest"):** footykit shows top scorers and assists (FK-121); FotMob has the rest for free, and for the Brazilian and South American competitions too, which StatMuse and Understat do not cover.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://www.fotmob.com/leagues/268` opened the Brasileirão and `https://www.fotmob.com/leagues/45/stats` opened the Libertadores' stats page (the name part of the address is optional). All 36 competitions of `config/competitions.ts` exist there; their numbers were read from the site's "All leagues" menu, each page opened once: eng.1 47, esp.1 87, ita.1 55, ger.1 54, fra.1 53, bra.1 268, eng.fa 132, eng.league_cup 133, esp.copa_del_rey 138, ita.coppa_italia 141, ger.dfb_pokal 209, fra.coupe_de_france 134, bra.copa_do_brazil 9067, bra.copa_do_nordeste 9429, uefa.champions 42, uefa.champions_qual 10611, uefa.europa 73, uefa.europa_qual 10613, uefa.europa.conf 10216, uefa.europa.conf_qual 10615, conmebol.libertadores 45, conmebol.sudamericana 299, bra.camp.carioca 10272, bra.camp.paulista 10244, bra.camp.mineiro 10273, bra.camp.gaucho 10274, eng.charity 247, esp.super_cup 139, ita.super_cup 222, ger.super_cup 8924, fra.super_cup 207, bra.supercopa_do_brazil 10077, uefa.super_cup 74, conmebol.recopa 491, fifa.intercontinental_cup 10703, fifa.cwc 78. How deep each goes, by its newest season's stat lists: expected goals, expected assists and ratings for the six leagues, the six European national cups, the Champions League and its qualifying, the Europa and Conference Leagues, the Libertadores, the Paulista, the Club World Cup, the DFL-Supercup and the Supercopa do Brasil; ratings without expected goals for the Copa do Brasil, the Sudamericana, the Carioca, Mineiro, Gaúcho, the Intercontinental Cup and the UEFA Super Cup; only 6 to 10 lists for the Copa do Nordeste, the Europa and Conference qualifying and the Recopa; no stats tab for the Community Shield and the Supercopa de España; the Supercoppa's and the Trophée des Champions' stats could not be read.
**What:**
1. A new table of FotMob's competition numbers by footykit's competition slug, the 36 above, in `config/` (one place; the source and date written on it as `config/injuryLinks.ts` does).
2. On a competition's page, a link "FotMob ↗" to `https://www.fotmob.com/leagues/<number>/stats`, in a new tab. Hover: "FotMob: this competition's leaders in goals, expected goals, ratings and more."
3. For the Community Shield and the Supercopa de España the link goes to `https://www.fotmob.com/leagues/<number>` (no stats page there) and the hover says "FotMob: this competition's matches."
4. A competition with no number in the table (a new slug in the feeds) gets no link.
5. A link only: nothing of FotMob is read or drawn by the app (idea I-25).
**Chosen in Claude chat, not yet confirmed by the owner:** the link opens the Stats tab and not the competition's overview. Where it stands on the page is the builder's choice among the page's existing outside links (the "Source:" line of a league's table is one), the same place on every kind of competition page.
**Tests:** unit: every slug of `COMPETITIONS` has a number; the address for bra.1 and for eng.charity. e2e: the link is on a league page and on a cup page with its address.
**Estimate:** build ~30 min · suite ~10 min

### FK-168 — A club: a link to its FotMob page
**In short:** A club's page and the Slate's "⋯" links gain "FotMob", which opens that club on FotMob: its squad, form, next and last match and its players' numbers.
**Batch:** A
**Why (owner, 2027-01-02, Claude chat, the deep dive on FotMob: "whatever u suggest"):** from a club's FotMob page the next match is one click away, and that match page has what no free link of footykit's gives before a game: the predicted lineups and the injured and suspended players with the date each is expected back (read on Brighton v Manchester United of 2027-01-02). A straight link to the match itself is not possible (idea I-24).
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://www.fotmob.com/teams/9770` opened Flamengo and `/teams/10204` opened Brighton (the name part of the address is optional); tabs Overview, Table, Fixtures, Squad, Stats, Transfers, History. Clubs' numbers, read from each league's table on the site (Brasileirão: the 2027 table; the others: 2026/2027):
- bra.1: 10273 Athletico Paranaense, 10272 Atlético-MG, 7877 Bahia, 9808 Corinthians, 9767 Coritiba, 9781 Cruzeiro, 9770 Flamengo, 9863 Fluminense, 8287 Fortaleza, 9769 Grêmio, 10274 Juventude, 163782 Mirassol, 581838 Novorizontino, 10283 Palmeiras, 109705 RB Bragantino, 8514 Santos, 10277 São Paulo, 10276 Vasco da Gama, 109706 Vila Nova, 7733 Vitória
- eng.1: 8678 AFC Bournemouth, 9825 Arsenal, 10252 Aston Villa, 9937 Brentford, 10204 Brighton & Hove Albion, 8455 Chelsea, 8669 Coventry City, 9826 Crystal Palace, 8668 Everton, 9879 Fulham, 8667 Hull City, 9902 Ipswich Town, 8463 Leeds United, 8650 Liverpool, 8456 Manchester City, 10260 Manchester United, 10261 Newcastle United, 10203 Nottingham Forest, 8472 Sunderland, 8586 Tottenham Hotspur
- esp.1: 8315 Athletic Club, 9906 Atlético Madrid, 8634 Barcelona, 9910 Celta Vigo, 9783 Deportivo A Coruña, 9866 Deportivo Alavés, 10268 Elche, 8558 Espanyol, 8305 Getafe, 8581 Levante, 9864 Málaga, 8371 Osasuna, 8696 Racing Santander, 8370 Rayo Vallecano, 8603 Real Betis, 8633 Real Madrid, 8560 Real Sociedad, 8302 Sevilla, 10267 Valencia, 10205 Villarreal
- ita.1: 8524 Atalanta, 9857 Bologna, 8529 Cagliari, 10171 Como, 8535 Fiorentina, 9891 Frosinone, 10233 Genoa, 8636 Inter, 9885 Juventus, 8543 Lazio, 9888 Lecce, 8564 Milan, 6504 Monza, 9875 Napoli, 10167 Parma, 8686 Roma, 7943 Sassuolo, 9804 Torino, 8600 Udinese, 7881 Venezia
- ger.1: 8722 1. FC Köln, 8406 Augsburg, 8178 Bayer Leverkusen, 9823 Bayern München, 9789 Borussia Dortmund, 9788 Borussia Mönchengladbach, 9810 Eintracht Frankfurt, 8232 Elversberg, 8358 Freiburg, 9790 Hamburger SV, 8226 Hoffenheim, 9905 Mainz 05, 8460 Paderborn, 178475 RB Leipzig, 10189 Schalke 04, 8149 Union Berlin, 10269 VfB Stuttgart, 8697 Werder Bremen
- fra.1: 8121 Angers, 8583 Auxerre, 8521 Brest, 9746 Le Havre, 8682 Le Mans, 8588 Lens, 8639 Lille, 8689 Lorient, 9748 Lyon, 8592 Marseille, 9829 Monaco, 9831 Nice, 6379 Paris FC, 9847 Paris Saint-Germain, 9851 Rennes, 9848 Strasbourg, 9941 Toulouse, 10242 Troyes

FotMob's numbers for clubs and for competitions are separate lists that overlap (10272 is Atlético-MG as a club and the Carioca as a competition), so the two tables must never be mixed.
**What:**
1. A new table in `config/`, ESPN team id → FotMob club number, made from the lists above by matching each name to the club of that league in footykit's data (source and date written on it, as `config/injuryLinks.ts` does). A name that matches no club of that league, or two, is left out and named in the report: never guessed.
2. A club's page: a link "FotMob ↗" to `https://www.fotmob.com/teams/<number>`, in a new tab. Hover: "FotMob: this club's squad, form and next match, with the predicted lineup."
3. The Slate card's "⋯" (`src/components/GameLinks.tsx`): after each club's Transfermarkt line, "FotMob" to `https://www.fotmob.com/teams/<number>/fixtures`, whose list leads to the match itself.
4. A club with no number (a cup opponent footykit does not follow, a club relegated before the lists above were read) gets no FotMob link: unlike Transfermarkt there is no search address to fall back on (FK-166's "Read in a browser").
5. The Brasileirão's list is the 2027 table, read before that season began: the clubs of the 2026 season that went down are not in it and get no link until they are added.
6. A link only: nothing of FotMob is read or drawn by the app (idea I-25).
**Chosen in Claude chat, not yet confirmed by the owner:** the Slate's link opens the club's Fixtures tab and the club page's link its Overview. Clubs are matched by name at build time rather than by a hand-written ESPN id list in this spec, because Claude chat did not read ESPN's ids beside FotMob's.
**Tests:** unit: every club of the six leagues' current tables in footykit's data has a number or is named in the table's own "no match" list; no number appears twice; the address for Flamengo. e2e: the link is on a club's page and in a Slate card's "⋯" with its address; a club without a number shows none.
**Estimate:** build ~45 min · suite ~10 min

A batch from Claude chat (2027-01-02, a deep dive on ClubElo, https://clubelo.com, read in the owner's Chrome, logged out). The owner's words are in quotes. ClubElo rates every club's strength with one number (Elo) and works out from it each club's chance to win its coming games; it is free, has no account and no paid part, no player pages, no match pages and no search. No part of footykit knows a ClubElo address today (it holds ESPN's ids only), so each item says where its addresses come from.

### FK-169 — A club: a link to its ClubElo page
**In short:** A club's page and the Slate's "⋯" links gain "ClubElo", which opens that club on ClubElo: how strong it is rated, its chance to win each coming league game and what that game does to its chance of the title or of going down.
**Batch:** B
**Why (owner, 2027-01-02, Claude chat, the deep dive on ClubElo; to the two links Claude chat said it would build: "whatever u suggest"):** before a game, none of footykit's free links gives a win chance. ClubElo's club page does, for the Brasileirão as for Europe: on `https://clubelo.com/Brighton` the top row was Brighton v Man United of 2027-01-02 with 52.2% / 27.1% / 20.7% (win, draw, loss) and Brighton's chance of a top-5 finish, 70.7% (78.3% with a win, 56.6% with a loss). ClubElo has no page for a match, so the home club's page is the nearest thing to a match link.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://clubelo.com/Flamengo` and `https://clubelo.com/Brighton` opened straight on the club: Elo now and its best ever, a chart, the coming fixtures, the past games with the chance before each and the score, and "Matchups". The site has no robots.txt (that address goes to the home page) and no terms page. A club's address is a name the site chose, in mixed styles, so it cannot be worked out from the club's name; an address the site does not know opens the home page or an empty page, never an error, so a wrong name cannot be caught by its answer. Names read from the site's own Clubs list (Europe: the list of 2027-01-01; Brazil: the Série A list of 2026-11-30, and the four clubs that came up, each page opened):
- eng.1: Arsenal `Arsenal`, Aston Villa `AstonVilla`, Bournemouth `Bournemouth`, Brentford `Brentford`, Brighton `Brighton`, Chelsea `Chelsea`, Coventry `Coventry`, Crystal Palace `CrystalPalace`, Everton `Everton`, Forest `Forest`, Fulham `Fulham`, Hull `Hull`, Ipswich `Ipswich`, Leeds `Leeds`, Liverpool `Liverpool`, Man City `ManCity`, Man United `ManUnited`, Newcastle `Newcastle`, Sunderland `Sunderland`, Tottenham `Tottenham`
- esp.1: Alaves `Alaves`, Athletic Club `Bilbao`, Atlético `Atletico`, Barcelona `Barcelona`, Betis `Betis`, Celta `rc-celta`, Depor `Depor`, Elche `Elche`, Espanyol `Espanyol`, Getafe `Getafe`, Levante `Levante`, Malaga `Malaga`, Osasuna `Osasuna`, Rayo Vallecano `RayoVallecano`, Real Madrid `RealMadrid`, Real Sociedad `Sociedad`, Santander `Santander`, Sevilla `Sevilla`, Valencia `Valencia`, Villarreal `Villarreal`
- ita.1: Atalanta `atalanta`, Bologna `Bologna`, Cagliari `Cagliari`, Como `Como`, Fiorentina `Fiorentina`, Frosinone `Frosinone`, Genoa `Genoa`, Internazionale `Inter`, Juventus `Juventus`, Lazio `Lazio`, Lecce `Lecce`, Milan `Milan`, Monza `Monza`, Napoli `Napoli`, Parma `parma-calcio-1913`, Roma `Roma`, Sassuolo `Sassuolo`, Torino `Torino`, Udinese `Udinese`, Venezia `venezia-fc`
- ger.1: Augsburg `Augsburg`, Bayern München `Bayern`, Dortmund `Dortmund`, Elversberg `Elversberg`, Frankfurt `Frankfurt`, Freiburg `Freiburg`, Gladbach `Gladbach`, Hamburg `Hamburg`, Hoffenheim `Hoffenheim`, Köln `Koeln`, Leverkusen `Leverkusen`, Mainz `Mainz`, Paderborn `Paderborn`, RB Leipzig `RBLeipzig`, Schalke `Schalke`, Stuttgart `Stuttgart`, Union Berlin `UnionBerlin`, Werder `Werder`
- fra.1: Angers `Angers`, Auxerre `Auxerre`, Brest `Brest`, Le Havre `LeHavre`, Le Mans `LeMans`, Lens `Lens`, Lille `Lille`, Lorient `Lorient`, Lyon `Lyon`, Marseille `Marseille`, Monaco `Monaco`, Nice `Nice`, Paris FC `ParisFC`, Paris SG `ParisSG`, Rennes `Rennes`, Strasbourg `Strasbourg`, Toulouse `Toulouse`, Troyes `Troyes`
- bra.1 (the 20 clubs of footykit's 2027 table): Ath Paranaense `AthleticoParanaense`, Atlético Mineiro `AtleticoMineiro`, Bahia `Bahia`, Bragantino `Bragantino`, Corinthians `Corinthians`, Coritiba `Coritiba`, Cruzeiro `Cruzeiro`, Flamengo `Flamengo`, Fluminense `Fluminense`, Fortaleza `Fortaleza`, Grêmio `Gremio`, Juventude `Juventude`, Mirassol `Mirassol`, Novorizontino `Novorizontino`, Palmeiras `Palmeiras`, Santos `Santos`, São Paulo `SaoPaulo`, Vasco da Gama `Vasco`, Vila Nova GO `VilaNovaGO`, Vitória `Vitoria`
- bra.1, the four of the 2026 list that went down: Botafogo `Botafogo`, Chapecoense `Chapecoense`, Internacional `Internacional`, Remo `remo-pa`

`FortalezaFC` is another club of the same name (its page has no Série A fixtures): the Brazilian one is `Fortaleza`.
**What:**
1. A new table in `config/`, ESPN team id → ClubElo name, made from the lists above by matching each name to the club of that league in footykit's data (source and date written on it, as `config/injuryLinks.ts` does). A name that matches no club of that league, or two, is left out and named in the report: never guessed.
2. A club's page: a link "ClubElo ↗" to `https://clubelo.com/<name>`, in a new tab. Hover: "ClubElo: how strong this club is rated and its chance to win its next games."
3. The Slate card's "⋯" (`src/components/GameLinks.tsx`): after each club's other lines (Transfermarkt, and FotMob once FK-168 is built), "ClubElo" to the same address. The match itself is on that page, in the club's Fixtures list.
4. A club with no name in the table (a cup opponent footykit does not follow, a club that comes up later) gets no ClubElo link: the site has no search address to fall back on.
5. A link only: nothing of ClubElo is read or drawn by the app (idea I-28).
**Chosen in Claude chat, not yet confirmed by the owner:** both clubs of a Slate card get the link, not only the home club. Clubs are matched by name at build time rather than by a hand-written ESPN id list in this spec, because Claude chat did not read ESPN's ids beside ClubElo's names (the same choice as FK-168). The link opens the club's main page, not its `/Results` or `/Matchups` pages.
**Tests:** unit: every club of the six leagues' current tables in footykit's data has a name or is named in the table's own "no match" list; no name appears twice; the address for Flamengo and for Parma. e2e: the link is on a club's page and in a Slate card's "⋯" with its address; a club without a name shows none.
**Estimate:** build ~40 min · suite ~10 min

### FK-170 — A league's page: a link to its country on ClubElo
**In short:** The six leagues' pages gain a "ClubElo" link that opens that country on ClubElo: the coming games with each side's chance to win and what is at stake, and the country's clubs ranked by strength.
**Batch:** B
**Why (owner, 2027-01-02, Claude chat, the deep dive on ClubElo: "whatever u suggest"):** one page shows a whole round's win chances, which footykit has nowhere, and for each game what it does to the title race and to relegation, in percent.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://clubelo.com/ENG` and `https://clubelo.com/BRA` opened straight on the country: Fixtures (each game with the three chances and an "At stake" line), Ranking, the last results with the rating change of each, and "Matchups". ClubElo has no page and no id for a competition, only for a country (three letters) and a continent (`UEFA`, `CONMEBOL`, `FIFA`, `AFC`, `CAF`, `CONCACAF`, `OFC`). Codes read from the site's menu: eng.1 `ENG`, esp.1 `ESP`, ita.1 `ITA`, ger.1 `GER`, fra.1 `FRA`, bra.1 `BRA`. A country's page lists whatever its clubs play next: on 2027-01-02 `/ENG` had the Premier League and League Two, and `/BRA` had São Paulo clubs' January games under "League stage", the Série A of 2027 being there only as games dated 2027-11-30.
**What:**
1. The six codes above, by footykit's competition slug, in `config/` (beside FK-169's table; source and date written on it).
2. On each of the six leagues' pages (`src/components/LeagueTablePage.tsx`), a link "ClubElo ↗" to `https://clubelo.com/<code>`, in a new tab, beside FK-167's FotMob link once that is built. Hover: "ClubElo: each side's chance to win the coming games, and this country's clubs ranked by strength."
3. No other competition gets the link (idea I-27).
4. A link only: nothing of ClubElo is read or drawn by the app (idea I-28).
**Chosen in Claude chat, not yet confirmed by the owner:** six leagues only. Where the link stands on the page is the builder's choice among the page's existing outside links, the same place as FK-167's.
**Tests:** unit: each of the six league slugs has a code and no other slug has one; the address for bra.1. e2e: the link is on a league's page with its address and is not on a cup's page.
**Estimate:** build ~20 min · suite ~10 min

A batch from Claude chat (2027-01-02, a deep dive on FBref, https://fbref.com, read in the owner's Chrome, logged out). The owner's words are in quotes. FBref (Sports Reference LLC) is free with ads; in its 2026-27 pages it has the basic numbers only (goals, shots, cards, minutes), no expected goals. Its data-use page quotes its terms: no content of the site may be used to prompt an AI model, and no automated reading that slows the site. So the owner said: "drop whatever needs u inflicting or fucking with the terms clause". This item is a plain link and needs nothing more read from the site; everything else about FBref is in IDEAS.md (I-30 to I-35).

### FK-171 — Player page: an FBref button under "Stats"
**In short:** A player's page gains an "FBref" button that opens his FBref page: his numbers season by season for every club he played for, Brasileirão and Série B seasons too.
**Batch:** C
**Why (owner, 2027-01-02, Claude chat, the deep dive on FBref; to what Claude chat said it would build: "drop whatever needs u inflicting or fucking with the terms clause that may fuck me in the ass"):** the "Stats" group has StatMuse only, and StatMuse covers the five big European leagues. FBref has a career table for Brasileirão players as well. FK-139 left it out on 2026-12-18 only because Cloudflare blocked the automated check (REPORTS.md, Batch O: "Dropped, not proven").
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** FBref's own search takes the name in the address and, when the name is one player's, lands on his page: `https://fbref.com/en/search/search.fcgi?search=Bukayo+Saka` landed on `/en/players/bc7dc64d/Bukayo-Saka` and `?search=Agust%C3%ADn+Rossi` on `/en/players/ef223e5f/Agustin-Rossi` (career tables by season, match logs, and for Saka his last 5 matches and wages). `?search=Andrew` gave a list of more than 100 players, and `?search=Andrew+Flamengo` gave "Found 0 hits": the club must not be added to the name. Its robots.txt shuts only `GPTBot` and `AhrefsBot` out by name and leaves `/search/` open to everyone.
**What:**
1. One entry in `config/playerSites.ts`: id `fbref`, name "FBref", group `stats`, reach `search`, `fullNameOnly: true`, every league, address `https://fbref.com/en/search/search.fcgi?search=<name>` built with the file's own `q()` (the name only, never the club).
2. Its hover's first line: "his numbers season by season, for every club he played for". The rest of the hover as the other `search` sites say it.
3. Its `checked` line is the hand check above, with its date. `npm run check-sites` must never open FBref: its terms forbid automated reading and Cloudflare blocked it on 2026-12-18. The script says "checked by hand" for this entry and neither fails nor drops it.
4. A link only: nothing of FBref is read, stored or drawn by the app (idea I-35), and no FBref id is kept anywhere.
**Chosen in Claude chat, not yet confirmed by the owner:** the button goes in "Stats", after StatMuse. It is hidden for a player known by one name, on the strength of the one check on Andrew.
**Tests:** unit: the entry's address for Saka and Rossi is the search address with the name only; the entry is left off for Andrew; `check-sites` skips it with "checked by hand". e2e: the button is on a full-name player's page with that address. No test opens fbref.com.
**Estimate:** build ~20 min · suite ~10 min

### FK-172 — Player page: a WhoScored button under "Ratings and games"
**In short:** A player's page gains a "WhoScored" button that opens WhoScored's search on his name: one more click there opens his page, with WhoScored's own rating for each competition and each game.
**Batch:** D
**Why (owner, 2027-01-02, Claude chat, the deep dive on WhoScored; to the one link Claude chat said it would build: "ok"):** WhoScored's rating is its own number, not Sofascore's or FotMob's, and its player page has it for the Brasileirão as for Europe's big leagues. FK-139 left the site out on 2026-12-18 only because Cloudflare blocked the automated browser (REPORTS.md, Batch O: "Dropped, not proven").
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** WhoScored's own search takes the name in the address and shows a list, never the player's page itself: `https://www.whoscored.com/search/?t=Bukayo+Saka` listed one player, Bukayo Saka of Arsenal (`/players/367185`), and `?t=Agust%C3%ADn+Rossi` (and `?t=Agustin+Rossi`) one player, Agustín Rossi of Flamengo (`/players/303902`). `?t=Andrew` listed 102 results with Andrew of Flamengo first. With the club added the search found nothing, for all three ("Bukayo Saka Arsenal", "Andrew Flamengo", "Agustín Rossi Flamengo"): the club must not be added to the name. The first-result search does not work for this site: DuckDuckGo's `!ducky site:whoscored.com` landed on WhoScored's home page for Rossi and for Andrew, and on a match page for Saka. A player's page (`/players/367185`) has a table per competition ending in Rating, with Defensive, Offensive, Passing, xG and Detailed tabs, and Match Statistics, Fixtures and History. The depth differs by competition: on Rossi's page the Brasileirão (37 games, 6.77) and the Club World Cup had the rating and the numbers, while the Copa do Brasil, the Libertadores and the Recopa had appearances only. The site's robots.txt (4 lines, one block for every agent) shuts only `/accounts/`, `/predictions/` and `/users/`, so `/search/` is open. Its terms (last changed 2018-11-05) say nothing about AI or automated reading; copying or downloading its content, statistics and data included, is "prohibited without an official licence".
**What:**
1. One entry in `config/playerSites.ts`: id `whoscored`, name "WhoScored", group `ratings`, reach `search`, every league, also for a player known by one name (no `fullNameOnly`), address `https://www.whoscored.com/search/?t=<name>` built with the file's own `q()` (the name only, never the club).
2. Its hover's first line: "WhoScored's own rating for each competition and each game". The rest of the hover as the other `search` sites say it, and for this one it must be clear that the site shows a list to pick him from.
3. Its `checked` line is the hand check above, with its date. `npm run check-sites` must not open WhoScored: Cloudflare blocked the automated browser on 2026-12-18. The script says "checked by hand" for this entry and neither fails nor drops it.
4. A link only: nothing of WhoScored is read, stored or drawn by the app (idea I-39), and no WhoScored id is kept anywhere.
**Chosen in Claude chat, not yet confirmed by the owner:** the button goes in "Ratings and games", after FotMob once FK-166 is built. It is shown for one-name players too, because the search for "Andrew" put the Flamengo one first in its list. The owner's "ok" was taken as "whatever you suggest".
**Tests:** unit: the entry's address for Saka, Rossi and Andrew is the search address with the name only; `check-sites` skips it with "checked by hand". e2e: the button is on a player's page with that address. No test opens whoscored.com.
**Estimate:** build ~20 min · suite ~10 min

A batch from the owner (2027-01-02, Claude chat, 31 numbered notes with pictures of his live apps; the footykit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### FK-173 — Meetings pop-up: smaller squares, crest at the left
**In short:** Each meeting in the "3 meetings" pop-up is a square less than half as tall: the crest at the left, two lines at the right.
**Batch:** E
**Why (owner, 2027-01-02, note 3, "why is every square here this big with 3 lines it can be smaller gimme new options with visuals"; shown three drawings he answered "3. c"):** the picture showed "HUL – SUN · 3 meetings": three squares about 112 px tall, each with a crest on top and "SUN × HUL", "SUN", "1–0", "Sep 8" stacked under it, and the competition's small coloured square in the corner.
**What:**
1. A square is about 112 × 50 px: the crest (20 px) at the left; at the right, line 1 the match ("SUN 1–0" with the winner in bold for a played one, "SUN × HUL" for one to come), line 2 the date.
2. The competition's coloured square moves to the bottom-right corner. Today's match keeps its blue outline.
3. Everything else in the pop-up is as it is: the title, the season arrows, "SUN leads 1–0", the click on a square.
4. It reaches the gauntlet's football Slate through the package.
**Tests:** e2e: a square's height is under 60 px and it says the score and the date. No text is cut.
**Estimate:** build ~25 min · suite ~10 min

### FK-174 — Grid: every match says its day
**In short:** In Leagues › Grid each match box starts with its day ("Wed Itabirito"), and a thin line separates one day from the next.
**Batch:** E
**Why (owner, 2027-01-02, note 11, "i think the days here gotta be separated slightly i shouldnt have to be counting and guessing spaces for the weekend stretch gimme some options with visuals"; of the first drawings, which separated weekends from midweeks: "i can diferenciate midweek and weekend windows what i cant do is say with confidence what day of the week a cell is im having to guess by the space inside of the thing"; of the second round: "11 d"):** the picture showed the Grid of Jan 1 to Jan 14 for the 20 Brasileirão clubs: day names only in the header, and match boxes far down the page with nothing to say which day they are on.
**What:**
1. Every match box starts with its day in three letters, bold and a little lighter than the name: "Wed Itabirito", "Sat Capivariano". A played match keeps its result after the name.
2. A thin vertical line between every two days, the whole height of the grid.
3. The weekend and midweek tints stay as they are.
4. A name that no longer fits is cut at the end as today; the day is never cut.
**Tests:** e2e: a match box's text starts with its column's day; the lines are there. Dragging the days still works.
**Estimate:** build ~25 min · suite ~10 min

### FK-175 — A competition's page says how far the next and the last game are
**In short:** A league's or cup's page says "Starts in 25 days", "Next game in 3 days" and "Last game 2 days ago" next to its round.
**Batch:** F
**Why (owner, 2027-01-02, note 10, "i need a label here saying " competition starts in whatever days" and or "next game in whatever days" and or "last game in whatever days""):** the picture showed the Brasileirão 2027 table with every number at 0 and only "No games played yet. Round 1 is on Jan 27" beside the round arrows.
**What:**
1. Where: the line with the round arrows, on every league's and cup's page.
2. Before the first game: "Starts in 25 days · Jan 27". On a day with a game: "Games today". Between games: "Next game in 3 days · Sat Jan 9" and "Last game 2 days ago · Mon Jan 4", both. After the last game: "Ended 12 days ago · Dec 6".
3. Days are counted in the app's own day and time zone. "in 1 day" reads "tomorrow", "1 day ago" reads "yesterday".
4. The sentence that is there today ("No games played yet. Round 1 is on Jan 27") gives way to these.
**Chosen in Claude chat, not yet confirmed by the owner:** between games both "next" and "last" show together; his words allowed either.
**Tests:** unit: the words for before, today, between and after, with the day counts. e2e: the Brasileirão 2027 page before its first game.
**Estimate:** build ~30 min · suite ~10 min

### FK-176 — Top scorers and assists follow the clubs picked in the table
**In short:** Pick a club in a league's table and the goals and assists lists at the right become that club's players; pick none and they are the league's again.
**Batch:** F
**Why (owner, 2027-01-02, note 5, "if i have a team or teams selected i should get that teams goal and assist leaders so it that side should be dynamic"):** the picture showed the Premier League table with Man City picked ("1 picked", its next league games at the right) and, under them, the league's ten top scorers and ten assist makers, not Man City's.
**What:**
1. First read where FK-121's lists come from (the snapshot) and say in the report whether it holds each club's own players or only the league's top ten.
2. One club picked: "Man City: goals" and "Man City: assists", its players in league games only, up to ten each.
3. Two or more picked: one goals list and one assists list of those clubs' players together, each with his club's crest.
4. None picked: the league's lists, as today.
5. If the snapshot has only the league's top ten, the snapshot job asks the same source for each club's players. Where the source has none for a competition, the box says "No player numbers for this club" and the league's lists stay under it. Never a number that was not read.
**Chosen in Claude chat, not yet confirmed by the owner:** with two or more clubs, one mixed list and not a list per club.
**Tests:** unit: the lists for no pick, one club, two clubs. e2e: picking a club changes the two titles and the names.
**Estimate:** build ~60 min · suite ~10 min

### FK-178 — "Copy picture" for a table with its leaders, and for the Grid
**In short:** Share can copy a league's table together with its scorers and assists, and the Grid as you see it.
**Batch:** F
**Why (owner, 2027-01-02, note 28, "actually a share option for most places makes sense make me a list with places where u think it makes sense"; Claude chat's list for footykit was a table with its leaders and the Grid, and he took nothing off it):** the header already has a Share button (`src/components/ShareMenu.tsx`, "Copy picture").
**What:**
1. First read what Share copies on a Tables page and on Leagues › Grid today, and say so in the report. Build only what is missing.
2. A table's picture has the table and the goals and assists lists beside it, with the league's name and the round.
3. The Grid's picture is the days on screen, with the key.
**Confirmed (owner, 2027-01-02, read the list back):** "keep all".
**Tests:** e2e: Share on a table and on the Grid ends with "Copied".
**Estimate:** build ~40 min · suite ~10 min

### FK-177 — Rules of the four state leagues
**In short:** Carioca, Paulista, Mineiro and Gaúcho get their "Rules" box, written from each federation's own rule book.
**Batch:** G
**Why (owner, 2027-01-02, note 6, "do we have the actual rules for all these bullshit estadual leagues on footikit for br"):** read on 2027-01-02: `config/rules.ts` has the five European leagues, the Brasileirão (2026 and 2027), the Champions, Europa and Conference League, the Libertadores and the Sudamericana (2026 and 2027), the 2026 World Cup and the FA Cup. It has nothing for `bra.camp.carioca`, `bra.camp.paulista`, `bra.camp.mineiro` and `bra.camp.gaucho`, so their Rules box says the season is not written.
**What:**
1. For each of the four, find the 2027 rule book on its federation's own site (FERJ, FPF, FMF, FGF) and write its entry in `config/rules.ts` in the usual order, with the source's address and the day it was read.
2. Only what the rule book says. A line that could not be confirmed is marked unsure (`maybe`), and a rule book that cannot be found means no entry: the box goes on saying so. Never from memory or from a news article alone.
3. These leagues change format almost every year: the entry says in its first line how this year's works (groups, who plays whom, who goes through, who goes down).
4. The report lists every other competition of `config/competitions.ts` that still has no rules, so the owner can ask for them.
**Tests:** unit: the four entries pass the checks every entry passes (order, sources, a checked day).
**Estimate:** build ~90 min · suite ~10 min

### FK-179 — One page per league: its matches and its table together
**In short:** Leagues and Tables become one page per league: the round's matches at the left, the table with its scorers and assists at the right.
**Answered (2027-01-02):** merge Leagues and Tables into one page per league, and do you want it drawn first? → "b" (draw it first); shown the drawing on LaLiga, Round 18, he said "yes"
**Why (owner, 2027-01-02, note 12, "the list pages are looking a little empty here we gotta figure out the leagues tab dynamic with the leagues tab lets talk it through it cant be too similar like maybe its better if we just combined them somehow theres a lot that goes in here"):** the picture showed Leagues › LaLiga › List, Round 18: ten match rows about 1250 px wide, the right third of the window and the whole bottom half empty, with Tables as its own section in the menu.
**What (the drawing he said yes to):**
1. A league's page has three parts side by side. Left (about 640 px): the round's matches, the List of today without its "LaLiga" and "R18" columns, since the page's title says both; time, both clubs with streak, last 5 and place, the "1/2" mark and the link stay. Middle (about 500 px): the table in a short form: place, team, points, played, won, drawn, lost, goal difference, last 5. Right: the goals and the assists lists (FK-121), one over the other.
2. Over the table, a switch "Short | Full table". "Full table" is today's Tables page for that league (the last 5 and next 3 squares, Main / Home-Away / vs top-bottom half) across the whole page in place of the three parts; "Short" comes back. The switch is remembered per league.
3. Pointing at a match lights its two clubs' rows in the table. A click on a club's row does what it does on the Tables page today (picks it; FK-176's lists follow).
4. Calendar and Grid stay as views of the page's left side; with one of them open the table and lists give way to it, as the Grid needs the width.
5. The menu's top row loses Tables: Slate, Matches, Leagues, Tools. Every link and address that went to a league's Tables page opens the league's page on "Full table". What else lives under Tables today (the cups' tables, Relegation race, Trailing and the like): say in the report where each one is reached from after the change; none may become unreachable.
6. A cup's page: its matches at the left, its table or bracket at the right, by the same rule.
7. On a window too narrow for the three parts (`FK-164`'s sizes), the lists go under the table first, then the table under the matches.
**Chosen in Claude chat, not yet confirmed by the owner:** the widths; the switch remembered per league; steps 4 and 7 (the drawing showed the List on a wide window only).
**Tests:** e2e: a league's page shows the matches, the short table and the two lists without a sideways scroll at 1920; "Full table" shows the squares and comes back; an old Tables address lands on the league's page; no page of the old Tables section is unreachable. @size where the project has it.
**Estimate:** build ~3 h · suite ~10 min
