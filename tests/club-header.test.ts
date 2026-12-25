// FK-85: the club header's league place and record (from the snapshot's league table), and the table address that
// outlines a club's row.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { leaguePosition } from '../src/data/position';
import { defaultPage, pageFromSearch, pageSearch } from '../src/components/page';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');

describe('leaguePosition: the record', () => {
  it('is the league table row\'s won / drawn / lost', () => {
    const row = snap.tables['eng.1']![0]!.rows.find((r) => model.team(r.team).abbr === 'ARS')!;
    expect(leaguePosition(model, row.team)).toMatchObject({ league: 'eng.1', rank: row.rank, w: row.w, d: row.d, l: row.l });
  });
});

describe('table address with an outlined club', () => {
  it('writes and reads the club as team=', () => {
    const p = { ...defaultPage('2026-11-21'), view: 'table' as const, league: 'eng.1' as const, lit: { league: 'eng.1' as const, teams: ['359'] } };
    const q = pageSearch(p);
    expect(q).toBe('?view=table&league=eng.1&team=359');
    expect(pageFromSearch(q, '2026-11-21', model)).toMatchObject({ view: 'table', league: 'eng.1', lit: { league: 'eng.1', teams: ['359'] } });
  });
  it('a table without a club outlines none', () => {
    expect(pageSearch({ ...defaultPage('2026-11-21'), view: 'table', league: 'eng.1' })).toBe('?view=table&league=eng.1');
    expect(pageFromSearch('?view=table&league=eng.1', '2026-11-21', model).lit).toBeUndefined();
  });
});
