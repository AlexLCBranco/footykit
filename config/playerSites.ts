// FK-139: the sites a player's page links to, one entry each, chosen in Claude chat by what each is best at
// (FEATURE_BACKLOG FK-139, 2026-12-18). Adding a site is one entry here. Each address was opened in a browser for three
// players (Agustín Rossi of Flamengo, Bukayo Saka of Arsenal, Andrew of Flamengo; `npm run check-sites` repeats it); what
// it found is written on each entry (`checked`). A site with no address that works is not in this list; the sites
// left out on 2026-12-18, and why, are in REPORTS.md (Batch O).

export type SiteGroup = 'career' | 'ratings' | 'stats' | 'style' | 'watch' | 'read';

/** The groups, in the order the page shows them, with their short labels. */
export const SITE_GROUPS: [SiteGroup, string][] = [
  ['career', 'Career and transfers'],
  ['ratings', 'Ratings and games'],
  ['stats', 'Stats'],
  ['style', 'How he plays'],
  ['watch', 'Watch'],
  ['read', 'Read'],
];

/** What an address is built from. */
export interface SiteInput { name: string; club: string; league: string; espnId: string }

/** How the address reaches him: straight to his page, the site's own search, or a web search's first result. */
export type SiteReach = 'direct' | 'search' | 'first';

export interface PlayerSite {
  id: string;
  name: string;
  group: SiteGroup;
  /** what you get there, in plain words (the hover's first line) */
  what: string;
  reach: SiteReach;
  url: (p: SiteInput) => string;
  /** only for players of these leagues (unset: every league) */
  leagues?: string[];
  /** left off for a player known by one name ("Andrew"): the check found the address does not reach him */
  fullNameOnly?: boolean;
  /** `npm run check-sites` can't prove it (its automated browser is refused on the way): a person opened it, see `checked` */
  checkedByHand?: true;
  /** what `npm run check-sites` found (date, and for each sample player where the address landed) */
  checked: string;
}

/** The five big European leagues (StatMuse, Understat and Capology cover only these). */
export const FIVE_LEAGUES = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'];

const q = (s: string) => encodeURIComponent(s).replace(/%20/g, '+');
/** DuckDuckGo's "first result" (!ducky): a web search limited to one site that opens its first result. */
export const firstResult = (site: string, p: SiteInput) => `https://duckduckgo.com/?q=${q(`!ducky site:${site} ${p.name} ${p.club}`)}`;

export const PLAYER_SITES: PlayerSite[] = [
  {
    id: 'transfermarkt', name: 'Transfermarkt', group: 'career', reach: 'search', fullNameOnly: true,
    what: 'every club he played for, his contract, his value',
    url: (p) => `https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=${q(p.name)}`,
    checked: '2026-12-18: Rossi and Saka are in the results with their clubs; "Andrew" gives a long list without Flamengo\'s Andrew on it (with the club added, no result at all)',
  },
  {
    id: 'fotmob', name: 'FotMob', group: 'ratings', reach: 'first', checkedByHand: true,
    what: 'a rating for every game he played, his shots and his value',
    url: (p) => firstResult('fotmob.com', p),
    checked: '2027-01-02: by hand in Chrome, logged out: Rossi → /players/616528/agustin-rossi; Andrew → /pt-BR/players/958283/andrew (Flamengo\'s Andrew); Saka not tried. DuckDuckGo refuses the automated browser, and FotMob\'s own search has no address to link to',
  },
  {
    id: 'statmuse', name: 'StatMuse', group: 'stats', reach: 'search', leagues: FIVE_LEAGUES,
    what: 'his numbers this season, as an answer to a question',
    url: (p) => `https://www.statmuse.com/fc/ask?q=${q(`${p.name} stats this season`)}`,
    checked: '2026-12-18: Saka → his answer page ("Bukayo Saka Stats This Season"); Rossi and Andrew (Brasileirão) → an error page: StatMuse only covers the five big European leagues',
  },
  {
    id: 'youtube', name: 'YouTube', group: 'watch', reach: 'search',
    what: 'videos of his best moments',
    url: (p) => `https://www.youtube.com/results?search_query=${q(`${p.name} ${p.club} highlights`)}`,
    checked: '2026-12-18: Rossi, Saka and Andrew → a list of videos with his name and club',
  },
  {
    id: 'wikipedia', name: 'Wikipedia', group: 'read', reach: 'search', fullNameOnly: true,
    what: 'his story: where he grew up, his clubs, his country',
    url: (p) => `https://en.wikipedia.org/w/index.php?search=${q(`${p.name} ${p.club} footballer`)}`,
    checked: '2026-12-18: Rossi and Saka → their article is the first result; Andrew → the first result is CR Flamengo (he has no article)',
  },
];
