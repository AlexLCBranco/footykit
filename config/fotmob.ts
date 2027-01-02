// FotMob's numbers for what footykit shows (links only: nothing of FotMob is read or drawn by the app).
// FotMob numbers its competitions and its clubs in two separate lists that overlap (10272 is the Carioca as a competition
// and Atlético-MG as a club), so the two tables below must never be mixed: use the functions here, never a bare number.

// FK-167: each competition's FotMob number, by footykit's slug (config/competitions.ts).
// Source: the "All leagues" menu of https://www.fotmob.com, each page opened once in a browser, logged out (read
// 2027-01-02). The name part of FotMob's addresses is optional, so the number is enough.
export const FOTMOB_COMPETITIONS: Readonly<Record<string, number>> = {
  'eng.1': 47,
  'esp.1': 87,
  'ita.1': 55,
  'ger.1': 54,
  'fra.1': 53,
  'bra.1': 268,
  'eng.fa': 132,
  'eng.league_cup': 133,
  'esp.copa_del_rey': 138,
  'ita.coppa_italia': 141,
  'ger.dfb_pokal': 209,
  'fra.coupe_de_france': 134,
  'bra.copa_do_brazil': 9067,
  'bra.copa_do_nordeste': 9429,
  'uefa.champions': 42,
  'uefa.champions_qual': 10611,
  'uefa.europa': 73,
  'uefa.europa_qual': 10613,
  'uefa.europa.conf': 10216,
  'uefa.europa.conf_qual': 10615,
  'conmebol.libertadores': 45,
  'conmebol.sudamericana': 299,
  'bra.camp.carioca': 10272,
  'bra.camp.paulista': 10244,
  'bra.camp.mineiro': 10273,
  'bra.camp.gaucho': 10274,
  'eng.charity': 247,
  'esp.super_cup': 139,
  'ita.super_cup': 222,
  'ger.super_cup': 8924,
  'fra.super_cup': 207,
  'bra.supercopa_do_brazil': 10077,
  'uefa.super_cup': 74,
  'conmebol.recopa': 491,
  'fifa.intercontinental_cup': 10703,
  'fifa.cwc': 78,
};

/** FotMob has no stats page for these two (same reading): their link opens the competition itself. */
export const FOTMOB_NO_STATS: readonly string[] = ['eng.charity', 'esp.super_cup'];

/** A competition's page on FotMob and the link's hover; undefined for a competition with no number (a new slug in the feeds). */
export function fotmobComp(slug: string): { url: string; tip: string } | undefined {
  const n = FOTMOB_COMPETITIONS[slug];
  if (!n) return undefined;
  const url = `https://www.fotmob.com/leagues/${n}`;
  return FOTMOB_NO_STATS.includes(slug)
    ? { url, tip: "FotMob: this competition's matches." }
    : { url: `${url}/stats`, tip: "FotMob: this competition's leaders in goals, expected goals, ratings and more." };
}

// FK-168: each club's FotMob number, by ESPN team id. Source: each league's table on https://www.fotmob.com, read in a
// browser, logged out, 2027-01-02 (Brasileirão: the 2027 table; the others: 2026/27). Each name was matched to the club of
// that league in footykit's own data: all 116 matched one club each. A club not here gets no link: FotMob has no search
// address to fall back on. A new season's clubs are added here (tests/fotmob.test.ts fails for one that is missing).
export const FOTMOB_CLUBS: Readonly<Record<string, number>> = {
  // Premier League
  349: 8678, // AFC Bournemouth
  359: 9825, // Arsenal
  362: 10252, // Aston Villa
  337: 9937, // Brentford
  331: 10204, // Brighton & Hove Albion
  363: 8455, // Chelsea
  388: 8669, // Coventry City
  384: 9826, // Crystal Palace
  368: 8668, // Everton
  370: 9879, // Fulham
  306: 8667, // Hull City
  373: 9902, // Ipswich Town
  357: 8463, // Leeds United
  364: 8650, // Liverpool
  382: 8456, // Manchester City
  360: 10260, // Manchester United
  361: 10261, // Newcastle United
  393: 10203, // Nottingham Forest
  366: 8472, // Sunderland
  367: 8586, // Tottenham Hotspur
  // Brasileirão (the 2027 table)
  3458: 10273, // Athletico-PR (FotMob: Athletico Paranaense)
  7632: 10272, // Atlético-MG
  9967: 7877, // Bahia
  874: 9808, // Corinthians
  3456: 9767, // Coritiba
  2022: 9781, // Cruzeiro
  819: 9770, // Flamengo
  3445: 9863, // Fluminense
  6272: 8287, // Fortaleza
  6273: 9769, // Grêmio
  6270: 10274, // Juventude
  9169: 163782, // Mirassol
  18127: 581838, // Novorizontino
  2029: 10283, // Palmeiras
  6079: 109705, // Red Bull Bragantino (FotMob: RB Bragantino)
  2674: 8514, // Santos
  2026: 10277, // São Paulo
  3454: 10276, // Vasco da Gama
  9973: 109706, // Vila Nova
  3457: 7733, // Vitória
  // LaLiga
  93: 8315, // Athletic Club
  1068: 9906, // Atlético Madrid
  83: 8634, // Barcelona
  85: 9910, // Celta Vigo
  90: 9783, // Deportivo (FotMob: Deportivo A Coruña)
  96: 9866, // Alavés (FotMob: Deportivo Alavés)
  3751: 10268, // Elche
  88: 8558, // Espanyol
  2922: 8305, // Getafe
  1538: 8581, // Levante
  99: 9864, // Málaga
  97: 8371, // Osasuna
  87: 8696, // Racing Santander
  101: 8370, // Rayo Vallecano
  244: 8603, // Real Betis
  86: 8633, // Real Madrid
  89: 8560, // Real Sociedad
  243: 8302, // Sevilla
  94: 10267, // Valencia
  102: 10205, // Villarreal
  // Serie A
  105: 8524, // Atalanta
  107: 9857, // Bologna
  2925: 8529, // Cagliari
  2572: 10171, // Como
  109: 8535, // Fiorentina
  4057: 9891, // Frosinone
  3263: 10233, // Genoa
  110: 8636, // Internazionale (FotMob: Inter)
  111: 9885, // Juventus
  112: 8543, // Lazio
  113: 9888, // Lecce
  103: 8564, // AC Milan
  4007: 6504, // Monza
  114: 9875, // Napoli
  115: 10167, // Parma
  104: 8686, // AS Roma
  3997: 7943, // Sassuolo
  239: 9804, // Torino
  118: 8600, // Udinese
  17530: 7881, // Venezia
  // Bundesliga
  122: 8722, // FC Cologne (FotMob: 1. FC Köln)
  3841: 8406, // FC Augsburg
  131: 8178, // Bayer Leverkusen
  132: 9823, // Bayern Munich (FotMob: Bayern München)
  124: 9789, // Borussia Dortmund
  268: 9788, // Borussia Mönchengladbach
  125: 9810, // Eintracht Frankfurt
  10388: 8232, // SV Elversberg
  126: 8358, // SC Freiburg
  127: 9790, // Hamburg SV (FotMob: Hamburger SV)
  7911: 8226, // TSG Hoffenheim
  2950: 9905, // Mainz
  3307: 8460, // SC Paderborn 07
  11420: 178475, // RB Leipzig
  133: 10189, // Schalke 04
  598: 8149, // 1. FC Union Berlin
  134: 10269, // VfB Stuttgart
  137: 8697, // Werder Bremen
  // Ligue 1
  7868: 8121, // Angers
  172: 8583, // AJ Auxerre
  6997: 8521, // Brest
  3236: 9746, // Le Havre AC
  2697: 8682, // Le Mans
  175: 8588, // Lens
  166: 8639, // Lille
  273: 8689, // Lorient
  167: 9748, // Lyon
  176: 8592, // Marseille
  174: 9829, // AS Monaco
  2502: 9831, // Nice
  6851: 6379, // Paris FC
  160: 9847, // Paris Saint-Germain
  169: 9851, // Stade Rennais (FotMob: Rennes)
  180: 9848, // Strasbourg
  179: 9941, // Toulouse
  170: 10242, // Troyes
};

/** Clubs of a followed league with no number: they went down from the 2026 Brasileirão, so the 2027 table read for the
 * list above does not have them. They get no FotMob link until their number is read. */
export const FOTMOB_NO_CLUB: Readonly<Record<string, string>> = {
  1936: 'Internacional',
  4936: 'Remo',
  6086: 'Botafogo',
  9318: 'Chapecoense',
};

/** A club's page on FotMob (or its list of matches); undefined for a club with no number. */
export function fotmobClub(teamId: string, tab?: 'fixtures'): string | undefined {
  const n = FOTMOB_CLUBS[teamId];
  return n ? `https://www.fotmob.com/teams/${n}${tab ? `/${tab}` : ''}` : undefined;
}
