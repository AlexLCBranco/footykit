// FK-78: the season series popup's earlier seasons, on the real history files (public/history/) and the recorded
// snapshot (the 2026 Brasileirão, the 2026-27 European season).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { HistIndex, HistSeason } from '../src/data/history';
import { buildModel } from '../src/data/model';
import { pastSeason, pastTies, tieKey, tieLine } from '../src/data/pastSeries';
import { noPastData, pastComps, pastMeetings } from '../src/data/pastSeriesLoad';
import type { Snapshot } from '../src/data/snapshot';

const dir = join(import.meta.dirname, '..', 'public', 'history');
const season = (c: string, y: number) => JSON.parse(readFileSync(join(dir, c, `${y}.json`), 'utf8')) as HistSeason;
const idx = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as HistIndex;
const model = buildModel(JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', 'snapshot.json'), 'utf8')) as Snapshot, 'America/Sao_Paulo');
const COR = '874', VAS = '3454', CHA = '9318', ARS = '359', CHE = '363';
const meetingsIn = (a: string, b: string, year: number) =>
  pastMeetings(pastComps(idx, a, b).filter((c) => idx[c]!.seasons.some((s) => s.year === year)).map((c) => season(c, year)), idx, a, b);

describe('pastSeason', () => {
  it('Brazilian clubs: calendar years; European clubs: two-year seasons', () => {
    expect(pastSeason(model, COR, VAS, 0).label).toBe('2026');
    expect(pastSeason(model, COR, VAS, 1)).toEqual({ year: 2025, label: '2025' });
    expect(pastSeason(model, ARS, CHE, 2)).toEqual({ year: 2024, label: '2024-25' });
  });
});

describe('pastMeetings', () => {
  it('Corinthians – Vasco 2025: two league games and the Copa do Brasil final, its legs carrying the tie', () => {
    const ms = meetingsIn(COR, VAS, 2025);
    expect(ms.map((p) => p.comp)).toEqual(['bra.1', 'bra.1', 'bra.copa_do_brazil', 'bra.copa_do_brazil']);
    expect(ms.every((p, i) => i === 0 || ms[i - 1]!.m.t <= p.m.t)).toBe(true);
    const ties = pastTies(ms);
    expect(ties).toHaveLength(1);
    const { tie } = ties[0]!;
    expect(tie.winner).toBe(COR);
    expect(tieKey(tie.a, tie.b)).toBe(tieKey(VAS, COR));
    expect(ms.filter((p) => p.tie).map((p) => p.m.leg)).toEqual([1, 2]);
    expect(ms.filter((p) => p.comp === 'bra.1').every((p) => !p.tie)).toBe(true);
    expect(tieLine(tie, 'Copa do Brasil', (id) => model.team(id).abbr)).toBe('Copa do Brasil · Finals · COR went through: 2-1 over the two games');
  });
  it('a pair that did not meet that season has no meetings', () => {
    expect(meetingsIn(VAS, CHA, 2025)).toEqual([]);
  });
});

describe('noPastData', () => {
  it('names competitions both clubs play this season that have no history (Corinthians – Palmeiras: the Paulista)', () => {
    const missing = noPastData(model, COR, '2029');
    expect(missing).toContain('bra.camp.paulista');
    expect(missing).not.toContain('bra.1');
  });
  it('Corinthians – Vasco: no state championship in common', () => {
    expect(noPastData(model, COR, VAS).some((c) => c.startsWith('bra.camp.'))).toBe(false);
  });
});
