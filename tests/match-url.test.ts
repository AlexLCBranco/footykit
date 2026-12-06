// Match links (backlog item 10, FK-91): a Google search for "Home vs Away Mon D YYYY -ai", full names, properly
// encoded, built in one place only.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import { matchUrl, type Match, type Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');

describe('matchUrl', () => {
  it('FK-91: Arsenal v Borussia Dortmund on 2026-11-24: the match, the date and "-ai" last, no udm', () => {
    const m: Match = { id: '1', t: '2026-11-24T20:00:00Z', c: 'uefa.champions', st: 'pre', h: '359', a: '124' };
    const url = new URL(matchUrl(m, model));
    expect(url.origin + url.pathname).toBe('https://www.google.com/search');
    expect(url.searchParams.get('q')).toBe('Arsenal vs Borussia Dortmund Nov 24 2026 -ai');
    expect(url.searchParams.has('udm')).toBe(false);
    expect(url.href).not.toContain('espn');
    expect(url.href).not.toMatch(/ /);
  });
  it('encodes names with accents, ampersands and slashes; the date is the local day', () => {
    const at = { team: (id: string) => ({ id, abbr: id, short: id, name: id === 'h' ? 'Brighton & Hove Albion' : 'Bodø/Glimt' }), dayOf: () => '2027-01-05' };
    const url = matchUrl({ id: '2', t: '2027-01-06T01:00:00Z', c: 'x', st: 'pre', h: 'h', a: 'a' }, at);
    expect(url).toBe(`https://www.google.com/search?q=${encodeURIComponent('Brighton & Hove Albion vs Bodø/Glimt Jan 5 2027 -ai')}`);
    expect(new URL(url).searchParams.get('q')).toBe('Brighton & Hove Albion vs Bodø/Glimt Jan 5 2027 -ai');
  });
});

describe('FK-91: no Google match search is built outside googleMatchUrl', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
  it('only src/data/snapshot.ts writes a google.com/search address', () => {
    const root = join(import.meta.dirname, '..');
    const hits = ['src', 'api', 'config', 'scripts'].flatMap((d) => files(join(root, d)))
      .filter((f) => readFileSync(f, 'utf8').includes('google.com/search'))
      .map((f) => f.slice(root.length + 1).split('\\').join('/'));
    expect(hits).toEqual(['src/data/snapshot.ts']);
  });
});
