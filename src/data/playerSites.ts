// FK-139: the sites a player's page links to (config/playerSites.ts), grouped for one player: the five-league sites only
// for players of those leagues, and a site that can't find a player known by one name left off for him.

import { PLAYER_SITES, SITE_GROUPS, type PlayerSite, type SiteGroup } from '../../config/playerSites.ts';
import type { Player } from './players.ts';

export interface SiteLink { id: string; name: string; href: string; tip: string }
export interface SiteLinkGroup { group: SiteGroup; label: string; links: SiteLink[] }

/** The hover: what you get there, then how the address reaches him. */
export function siteTip(s: PlayerSite, name: string): string {
  const how = s.reach === 'direct' ? 'Opens his page.'
    : s.reach === 'first' ? 'Opens the first search result for his name. It can be the wrong player.'
    : `Opens a search for ${name}.`;
  return `${s.name}: ${s.what}.\n${how}`;
}

/** One name only ("Andrew", "Pedro"): the sites marked `fullNameOnly` can't find him by it. */
export const oneName = (name: string) => !/\s/.test(name.trim());

export function siteLinks(p: Player, club: string, sites: PlayerSite[] = PLAYER_SITES): SiteLinkGroup[] {
  const input = { name: p.n, club, league: p.l, espnId: p.i };
  const keep = sites.filter((s) => (!s.leagues || s.leagues.includes(p.l)) && !(s.fullNameOnly && oneName(p.n)));
  return SITE_GROUPS.map(([group, label]) => ({
    group, label,
    links: keep.filter((s) => s.group === group).map((s) => ({ id: s.id, name: s.name, href: s.url(input), tip: siteTip(s, p.n) })),
  })).filter((g) => g.links.length > 0);
}
