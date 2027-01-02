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
