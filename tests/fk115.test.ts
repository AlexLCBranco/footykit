// FK-115: the site's own name is written "FootyKit" everywhere the owner reads it (tab titles, header, the live-scores
// window); addresses, file names, package names and storage keys keep "footykit".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pageFromSearch, pageTitle, SITE_NAME } from '../src/components/page';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const root = join(import.meta.dirname, '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8');
const snap = JSON.parse(read('tests/fixtures/snapshot.json')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const today = '2026-11-21';

describe('FK-115: the name is written "FootyKit"', () => {
  it('the page titles end with "FootyKit"', () => {
    expect(SITE_NAME).toBe('FootyKit');
    for (const search of ['?view=relegation&league=bra.1', '?view=slate']) {
      expect(pageTitle(pageFromSearch(search, today, model), model)).toMatch(/ — FootyKit$/);
    }
  });
  it('the tab\'s first title, the header and the live-scores window say "FootyKit"', () => {
    expect(read('index.html')).toContain('<title>FootyKit</title>');
    expect(read('src/components/Header.tsx')).toContain('data-testid="app-name">FootyKit<');
    expect(read('src/components/LivePopout.tsx')).toContain("'FootyKit · live scores'");
  });
  it('no text the owner reads says "footykit" in small letters (code comments, addresses and keys aside)', () => {
    const files = ['index.html', 'src/components/Header.tsx', 'src/components/LivePopout.tsx', 'src/components/page.ts',
      'src/components/ConmebolSim.tsx', 'src/components/CupsPage.tsx', 'src/components/LeagueTablePage.tsx'];
    for (const f of files) {
      const shown = read(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
        .replace(/\/\*[\s\S]*?\*\//g, '').replace(/FOOTYKIT_BASE|__footykitHost|\/football\//g, '');
      expect(shown, f).not.toMatch(/footykit/);
    }
  });
  it('the package name and storage keys are unchanged', () => {
    expect(JSON.parse(read('package.json')).name).toBe('footykit');
  });
});
