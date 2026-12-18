// FK-110: which competitions have a page of their own in footykit, and its address for a host outside footykit (the
// Slate kit in the gauntlet opens it in a new tab). The same set as the League view's (FK-46): the six leagues' tables,
// the Champions League's, the Europa League's and the Conference League's pages (FK-136 / FK-137), the cups' pages.
// Others (the Intercontinental Cup, state championships, super cups) have none: their marks stay plain.

import { isLeague, isLeagueViewComp } from '../components/page';

export const hasCompPage = isLeagueViewComp;

export function compPageUrl(comp: string, base = '/football/'): string | undefined {
  if (!hasCompPage(comp)) return undefined;
  const q: Record<string, string> = isLeague(comp) ? { view: 'table', league: comp } : { view: 'cups', cup: comp };
  return `${base}?${new URLSearchParams(q)}`;
}
