// FK-139: the links to the best site for each thing about a player (config/playerSites.ts, src/data/playerSites.ts),
// for the three sample players the sites were checked with (Rossi and Andrew of Flamengo, Saka of Arsenal).

import { describe, expect, it } from 'vitest';
import { FIVE_LEAGUES, firstResult, PLAYER_SITES, SITE_GROUPS, type PlayerSite } from '../config/playerSites';
import { oneName, siteLinks, siteTip } from '../src/data/playerSites';
import type { Player } from '../src/data/players';

const rossi: Player = { i: '215388', n: 'Agustín Rossi', t: '819', l: 'bra.1' };
const saka: Player = { i: '280555', n: 'Bukayo Saka', t: '359', l: 'eng.1' };
const andrew: Player = { i: '278802', n: 'Andrew', t: '819', l: 'bra.1' };
const flat = (p: Player, club: string, sites?: PlayerSite[]) => Object.fromEntries(siteLinks(p, club, sites).flatMap((g) => g.links.map((l) => [l.id, l.href])));

describe('FK-139 the addresses, for the three sample players', () => {
  it('Agustín Rossi (Brasileirão)', () => {
    expect(flat(rossi, 'Flamengo')).toEqual({
      transfermarkt: 'https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=Agust%C3%ADn+Rossi',
      fotmob: 'https://duckduckgo.com/?q=!ducky+site%3Afotmob.com+Agust%C3%ADn+Rossi+Flamengo',
      youtube: 'https://www.youtube.com/results?search_query=Agust%C3%ADn+Rossi+Flamengo+highlights',
      wikipedia: 'https://en.wikipedia.org/w/index.php?search=Agust%C3%ADn+Rossi+Flamengo+footballer',
    });
  });
  it('Bukayo Saka (Premier League): the five-league site too', () => {
    expect(flat(saka, 'Arsenal')).toEqual({
      transfermarkt: 'https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=Bukayo+Saka',
      fotmob: 'https://duckduckgo.com/?q=!ducky+site%3Afotmob.com+Bukayo+Saka+Arsenal',
      statmuse: 'https://www.statmuse.com/fc/ask?q=Bukayo+Saka+stats+this+season',
      youtube: 'https://www.youtube.com/results?search_query=Bukayo+Saka+Arsenal+highlights',
      wikipedia: 'https://en.wikipedia.org/w/index.php?search=Bukayo+Saka+Arsenal+footballer',
    });
  });
  it('Andrew (one name): only the sites that find him by it', () => {
    expect(oneName('Andrew')).toBe(true);
    expect(oneName('Agustín Rossi')).toBe(false);
    expect(flat(andrew, 'Flamengo')).toEqual({
      fotmob: 'https://duckduckgo.com/?q=!ducky+site%3Afotmob.com+Andrew+Flamengo',
      youtube: 'https://www.youtube.com/results?search_query=Andrew+Flamengo+highlights',
    });
  });
});

describe('FK-139 which sites show', () => {
  it('the five-league sites are absent for a Brasileirão player, present for each of the five leagues', () => {
    const five = PLAYER_SITES.filter((s) => s.leagues?.join() === FIVE_LEAGUES.join()).map((s) => s.id);
    expect(five).toContain('statmuse');
    for (const id of five) expect(flat(rossi, 'Flamengo')[id]).toBeUndefined();
    for (const l of FIVE_LEAGUES) for (const id of five) expect(flat({ ...saka, l }, 'Arsenal')[id]).toBeDefined();
  });
  it('a site marked as not covering a league is absent there', () => {
    const braOnly: PlayerSite = { id: 'x', name: 'X', group: 'career', what: 'x', reach: 'search', url: () => 'https://x.test/', leagues: ['bra.1'], checked: '' };
    expect(flat(saka, 'Arsenal', [...PLAYER_SITES, braOnly]).x).toBeUndefined();
    expect(flat(rossi, 'Flamengo', [...PLAYER_SITES, braOnly]).x).toBe('https://x.test/');
  });
  it('a new entry in the site file appears, in its group, in the groups\' order; empty groups are not shown', () => {
    const added: PlayerSite = { id: 'sofascore', name: 'Sofascore', group: 'ratings', what: 'his rating in every game', reach: 'first', url: (p) => firstResult('sofascore.com', p), checked: '' };
    const groups = siteLinks(saka, 'Arsenal', [...PLAYER_SITES, added]);
    expect(groups.map((g) => g.label)).toEqual(['Career and transfers', 'Ratings and games', 'Stats', 'Watch', 'Read']);
    expect(groups[1]!.links[1]).toMatchObject({ name: 'Sofascore', href: 'https://duckduckgo.com/?q=!ducky+site%3Asofascore.com+Bukayo+Saka+Arsenal' });
    expect(siteLinks(saka, 'Arsenal').map((g) => g.group)).toEqual(['career', 'ratings', 'stats', 'watch', 'read']);
    // FK-166: the group shows because it has a site, and not without one
    expect(siteLinks(saka, 'Arsenal', PLAYER_SITES.filter((s) => s.group !== 'ratings')).map((g) => g.group)).toEqual(['career', 'stats', 'watch', 'read']);
    expect(SITE_GROUPS.map((g) => g[1])).toEqual(['Career and transfers', 'Ratings and games', 'Stats', 'How he plays', 'Watch', 'Read']);
  });
  it('every site in the file says what you get, how it reaches him and what its check found', () => {
    for (const s of PLAYER_SITES) {
      expect(s.what.length).toBeGreaterThan(5);
      expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}: /);
      expect(s.url({ name: 'A B', club: 'C', league: 'eng.1', espnId: '1' })).toMatch(/^https:\/\//);
    }
  });
});

describe('FK-139 the hover lines', () => {
  it('FK-166: FotMob says what you get and that it can be another player', () => {
    const fm = PLAYER_SITES.find((s) => s.id === 'fotmob')!;
    expect(siteTip(fm, 'Andrew')).toBe('FotMob: a rating for every game he played, his shots and his value.\nOpens the first search result for his name. It can be the wrong player.');
    expect(fm.checkedByHand).toBe(true);
  });
  it('what you get, then how the address reaches him', () => {
    const tm = PLAYER_SITES.find((s) => s.id === 'transfermarkt')!;
    expect(siteTip(tm, 'Bukayo Saka')).toBe('Transfermarkt: every club he played for, his contract, his value.\nOpens a search for Bukayo Saka.');
    expect(siteTip({ ...tm, reach: 'first' }, 'Bukayo Saka')).toBe('Transfermarkt: every club he played for, his contract, his value.\nOpens the first search result for his name. It can be the wrong player.');
    expect(siteTip({ ...tm, reach: 'direct' }, 'Bukayo Saka')).toBe('Transfermarkt: every club he played for, his contract, his value.\nOpens his page.');
  });
});
