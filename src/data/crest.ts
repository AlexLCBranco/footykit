// FK-109: where a team's badge comes from. footykit keeps its own copy of the logos of the teams it follows and meets
// (public/logos, `npm run fetch-logos`); every other team (an opponent of Toluca, a club that is not followed) has none
// there, so its badge is read from the same place its results come from (FK-102): ESPN's image server, the same 80 px
// picture fetch-logos would save. The list of local files is read at build time (vite.config.ts), so a team without
// one goes straight to ESPN and never costs a request to footykit's own site.
// Owner's rule: never invent a badge. No picture anywhere → the club's short name, drawn to fit its box.

import { teamLogoUrl } from '../address';

declare const __FK_LOGOS__: string[] | undefined;
declare const __FK_LOGO_CDN__: string | undefined;

const LOCAL: ReadonlySet<string> = new Set(typeof __FK_LOGOS__ === 'undefined' ? [] : __FK_LOGOS__);
/** ESPN's image server; the e2e build points it at the local preview server, so no test ever calls ESPN. */
const CDN = typeof __FK_LOGO_CDN__ === 'undefined' ? 'https://a.espncdn.com' : __FK_LOGO_CDN__;

/** ESPN's 80 px picture of a team's logo (the same address `npm run fetch-logos` saves from). */
export const espnLogoUrl = (id: string, cdn = CDN) =>
  `${cdn}/combiner/i?img=${encodeURIComponent(`/i/teamlogos/soccer/500/${id}.png`)}&w=80&h=80&scale=crop&cquality=80&location=origin`;

/** The pictures to try for a team, in order: footykit's own file when it has one, then ESPN's. */
export function logoSources(id: string, local: ReadonlySet<string> = LOCAL, cdn = CDN): string[] {
  return local.has(id) ? [teamLogoUrl(id), espnLogoUrl(id, cdn)] : [espnLogoUrl(id, cdn)];
}

/** The words drawn when no picture exists: the club's short code as the source gives it, else its short name. */
export function crestText(t: { abbr?: string; short?: string; name?: string }): string {
  return (t.abbr?.trim() || t.short?.trim() || t.name?.trim() || '?');
}

/** How wide the words are drawn, in the box's own units (`CREST_TEXT_BOX` wide): about their natural width, never wider
 * than the box minus a margin, so a long name is squeezed and never cut. */
export const CREST_TEXT_BOX = { w: 24, h: 12 };
export function crestTextLength(text: string): number {
  return Math.min(CREST_TEXT_BOX.w - 2, text.length * 6.4);
}
