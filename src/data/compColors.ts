// FK-86: a strip square's border colour by competition (config/compColors.ts): undefined for the six leagues (they
// share the neutral grey in the stylesheet), a cup's own colour otherwise.

import { COMPETITIONS, compInfo } from '../../config/competitions.ts';
import { COMP_COLORS, OTHER_COMP_COLOR } from '../../config/compColors.ts';

export const isLeagueComp = (slug: string) => compInfo(slug).kind === 'league';

export function compColor(slug: string): string | undefined {
  if (isLeagueComp(slug)) return undefined;
  return COMP_COLORS[slug] ?? OTHER_COMP_COLOR;
}

/** The ⓘ key's list: every competition with a colour, by name. */
export function compColorKey(): { slug: string; name: string; color: string }[] {
  return Object.entries(COMP_COLORS).map(([slug, color]) => ({ slug, name: COMPETITIONS[slug]?.name ?? slug, color }));
}

const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function oklab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = lin(n >> 16), g = lin((n >> 8) & 255), b = lin(n & 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** How different two colours look (OKLab distance: 0 = the same, about 0.1 = clearly different). */
export function colorDistance(a: string, b: string): number {
  const x = oklab(a), y = oklab(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
