// FK-121: a league's top scorers and assist makers, parsed from ESPN's statistics answers saved on 2026-12-13
// (tests/fixtures/leaders.json: the real answers for eng.1 and bra.1, cut to 12 entries a list, links left out).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { buildSnapshot, leadersOf, type RawInput, type StatsJson } from '../scripts/snapshot/build.ts';

const saved = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/leaders.json'), 'utf8')) as Record<string, StatsJson>;

describe('FK-121 leadersOf', () => {
  it('takes the top 10 goals and assists, in ESPN order, with the player, the club and the number', () => {
    const { leaders, teams } = leadersOf(saved['eng.1']!, 2026);
    expect(leaders.g).toHaveLength(10);
    expect(leaders.a).toHaveLength(10);
    expect(leaders.g[0]).toEqual({ p: 'Erling Haaland', t: '382', v: 13, i: '253989' });
    expect(leaders.a[0]).toEqual({ p: 'Declan Rice', t: '359', v: 6, i: '238262' });
    for (const l of [leaders.g, leaders.a]) for (let i = 1; i < l.length; i++) expect(l[i]!.v).toBeLessThanOrEqual(l[i - 1]!.v);
    expect(teams.find((t) => t.id === '382')).toMatchObject({ abbr: 'MNC', name: 'Manchester City' });
    const bra = leadersOf(saved['bra.1']!, 2026).leaders;
    expect(bra.g[0]).toEqual({ p: 'Pedro', t: '819', v: 21, i: '235017' });
    expect(bra.a[0]).toEqual({ p: 'Josué Pesqueira', t: '3456', v: 12, i: '150215' });
  });

  it('gives nothing for another season, so last season never shows as this one', () => {
    expect(leadersOf(saved['eng.1']!, 2027).leaders).toEqual({ g: [], a: [] });
  });

  it('never invents a number: an entry without a player, a club or a value is skipped; a league with goals only has no assists', () => {
    const json: StatsJson = { season: { year: 2026 }, stats: [{ name: 'goalsLeaders', leaders: [
      { value: 5, athlete: { displayName: 'A', team: { id: '1', abbreviation: 'AAA', displayName: 'Aaa' } } },
      { athlete: { displayName: 'B', team: { id: '2' } } },
      { value: 4, athlete: { displayName: 'C' } },
      { value: 3, athlete: { team: { id: '3' } } },
    ] }] };
    expect(leadersOf(json, 2026).leaders).toEqual({ g: [{ p: 'A', t: '1', v: 5 }], a: [] });
  });

  it('the snapshot carries each league that has leaders, and none for a league without', () => {
    const raw = JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, 'fixtures/raw-subset.json.gz'))).toString()) as RawInput;
    const { snapshot } = buildSnapshot({ ...raw, leaders: [{ slug: 'eng.1', json: saved['eng.1']! }, { slug: 'esp.1', json: { season: { year: 2026 }, stats: [] } }] });
    expect(Object.keys(snapshot.leaders ?? {})).toEqual(['eng.1']);
    expect(snapshot.leaders!['eng.1']!.g[0]!.p).toBe('Erling Haaland');
    expect(buildSnapshot(raw).snapshot.leaders).toBeUndefined();
  });
});
