// FK-86: the border colour of a Slate strip square (Bits.tsx FormGames), so cup games and league games are told apart
// without hovering. The six domestic leagues all share one neutral grey (the outline matches to come already had);
// every other competition has its own colour, here. These are footykit's own choices, not facts: no source needed.
// The square's fill means the result (green / grey / red) and the accent blue means this match, so no colour here may
// be close to those (tests/comp-colors.test.ts checks it, OKLab distance), and the cups one club can play in the same
// season (a Brazilian club: its state championship, Copa do Brasil, Libertadores or Sudamericana) are far apart.
// A first try: the owner judges the shades live.

export const COMP_COLORS: Record<string, string> = {
  'uefa.champions': '#f4f4f4',
  'uefa.champions_qual': '#c4d4e8',
  'uefa.europa': '#ff8c00',
  'uefa.europa_qual': '#ffc078',
  'uefa.europa.conf': '#b6f500',
  'uefa.europa.conf_qual': '#7a9a1e',
  'uefa.super_cup': '#d6c48a',
  'conmebol.libertadores': '#ffd500',
  'conmebol.sudamericana': '#ff6fae',
  'conmebol.recopa': '#a86b32',
  'bra.copa_do_brazil': '#00e5c0',
  'bra.copa_do_nordeste': '#c49a6c',
  'bra.supercopa_do_brazil': '#5c6bc0',
  'bra.camp.carioca': '#9b7bff',
  'bra.camp.paulista': '#7b5cff',
  'bra.camp.mineiro': '#b89cff',
  'bra.camp.gaucho': '#8a6fe0',
  'eng.fa': '#ff00aa',
  'eng.league_cup': '#00d0ff',
  'eng.charity': '#e8d9a8',
  'esp.copa_del_rey': '#ffc400',
  'esp.super_cup': '#8d6e63',
  'ita.coppa_italia': '#3d5afe',
  'ita.super_cup': '#ffb3b3',
  'ger.dfb_pokal': '#00b8d4',
  'ger.super_cup': '#ff80ab',
  'fra.coupe_de_france': '#ff9ec7',
  'fra.super_cup': '#80deea',
  'fifa.intercontinental_cup': '#d4af37',
  'fifa.cwc': '#e6c200',
};

/** A competition footykit doesn't list yet (compInfo's fallback): one shared colour until it gets its own. */
export const OTHER_COMP_COLOR = '#d7ccc8';

/** The colours the strip already uses for something else (footy.css): result fills, this match, the league border,
 * and the hover outline of a window. Kept equal to the stylesheet by the test. */
export const RESERVED_COLORS = { win: '#37c47a', draw: '#9aa3b2', loss: '#e5534b', accent: '#4ea1ff', league: '#8b93a3', hover: '#e879f9' };
