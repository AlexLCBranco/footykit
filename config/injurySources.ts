// FK-162: where injury news comes from, per league. Looked for on 2026-12-30, free and without a key:
// - Premier League: the official Fantasy Premier League game's public data
//   (https://fantasy.premierleague.com/api/bootstrap-static/): every player's status, the reason, the expected return
//   and the chance of playing.
// - LaLiga, Serie A, Bundesliga, Ligue 1, Brasileirão: none. ESPN has an injuries address for each of the six leagues
//   (…/soccer/<league>/injuries, and one per team), and all of them answer an empty list; its rosters call every player
//   "active", and its match pages carry no injuries. A league without a source is not in this file and shows nothing.

import type { LeagueSlug } from './season.ts';

export const FPL_URL = 'https://fantasy.premierleague.com/api/bootstrap-static/';

/** The leagues with a source, and the name the app shows for it. */
export const INJURY_SOURCES: Partial<Record<LeagueSlug, { name: string; url: string }>> = {
  'eng.1': { name: 'Fantasy Premier League', url: 'https://fantasy.premierleague.com/' },
};

/** The Fantasy game's club `code` (the Premier League's own number of a club, the same every season; its `id` is not) →
 * ESPN's team id. A club missing here (promoted next season) shows no injury news, and the job's log names it. */
export const FPL_CLUBS: Readonly<Record<number, string>> = {
  1: '360', // Manchester United
  2: '357', // Leeds United
  3: '359', // Arsenal
  4: '361', // Newcastle United
  6: '367', // Tottenham Hotspur
  7: '362', // Aston Villa
  8: '363', // Chelsea
  9: '388', // Coventry City
  11: '368', // Everton
  14: '364', // Liverpool
  17: '393', // Nottingham Forest
  31: '384', // Crystal Palace
  36: '331', // Brighton & Hove Albion
  40: '373', // Ipswich Town
  43: '382', // Manchester City
  54: '370', // Fulham
  56: '366', // Sunderland
  88: '306', // Hull City
  91: '349', // AFC Bournemouth
  94: '337', // Brentford
};
