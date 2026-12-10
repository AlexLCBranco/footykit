// FK-109: build-time values for src/data/crest.ts, shared by the app's and the Slate kit's builds (and Vitest).
// __FK_LOGOS__: the team ids footykit has its own logo file for (public/logos/<id>.png).
// __FK_LOGO_CDN__: ESPN's image server, or FK_LOGO_CDN when set (the e2e build: playwright.config.ts points it at the
// preview server, which answers it from vite.config.ts, so tests never call ESPN).
import { existsSync, readdirSync } from 'node:fs';

export function logoDefines(): Record<string, string> {
  const dir = 'public/logos';
  const ids = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('c-')).map((f) => f.slice(0, -4)).sort() : [];
  return {
    __FK_LOGOS__: JSON.stringify(ids),
    __FK_LOGO_CDN__: JSON.stringify(process.env.FK_LOGO_CDN || 'https://a.espncdn.com'),
  };
}
