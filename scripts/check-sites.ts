// FK-139: opens every site address of config/playerSites.ts for one player (or the three sample players) in Chromium
// and reports where each landed: the answer's status, the address it ended on, the page title and whether his name is
// on the page. Run by hand or on demand, never in CI (it calls the sites themselves).
// Usage: npm run check-sites [-- --player "Bukayo Saka|Arsenal|eng.1"] [--samples] [--headed]
// Some sites refuse automated browsers ("Just a moment…", "Attention Required", a 403 or 429): the report says so, and
// such a site is not proven either way. A site marked `checkedByHand` is not opened: the report repeats what was found by hand.

import { chromium } from '@playwright/test';
import { PLAYER_SITES } from '../config/playerSites.ts';
import { fold } from '../src/data/fold.ts';
import { siteLinks } from '../src/data/playerSites.ts';
import type { Player } from '../src/data/players.ts';

const SAMPLES = ['Agustín Rossi|Flamengo|bra.1', 'Bukayo Saka|Arsenal|eng.1', 'Andrew|Flamengo|bra.1'];
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const players = process.argv.includes('--samples') ? SAMPLES : [arg('--player') ?? SAMPLES[1]!];
const WALL = /just a moment|attention required|access denied|are you a robot|captcha|unusual traffic/i;

const browser = await chromium.launch({ headless: !process.argv.includes('--headed') });
const page = await (await browser.newContext({ locale: 'en-US' })).newPage();
for (const spec of players) {
  const [name = '', club = '', league = ''] = spec.split('|');
  const p: Player = { i: '0', n: name, t: '0', l: league };
  const shown = new Set(siteLinks(p, club).flatMap((g) => g.links.map((l) => l.id)));
  console.log(`\n${name} (${club}, ${league})`);
  for (const s of PLAYER_SITES) {
    if (!shown.has(s.id)) { console.log(`  ${s.name.padEnd(14)} not shown for him (league or one-name rule)`); continue; }
    if (s.checkedByHand) { console.log(`  ${s.name.padEnd(14)} checked by hand\n${' '.repeat(17)}${s.checked}`); continue; }
    const href = s.url({ name, club, league, espnId: '0' });
    try {
      const r = await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 25_000 });
      await page.waitForTimeout(3000);
      const title = await page.title();
      const text = fold(await page.locator('body').innerText().catch(() => ''));
      const found = fold(name).split(' ').every((w) => text.includes(w));
      const status = r?.status() ?? 0;
      const verdict = WALL.test(title) || status === 403 || status === 429 ? 'BLOCKED (refuses automated browsers: not proven)' : status >= 400 ? 'ERROR' : found ? 'ok, his name is on the page' : 'NO: his name is not on the page';
      console.log(`  ${s.name.padEnd(14)} ${status} ${verdict}\n${' '.repeat(17)}${page.url()}\n${' '.repeat(17)}"${title}"`);
    } catch (e) {
      console.log(`  ${s.name.padEnd(14)} FAILED ${String(e).split('\n')[0]}`);
    }
  }
}
await browser.close();
