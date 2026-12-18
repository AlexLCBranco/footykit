// FK-84: football's big dates (src/data/bigDays.ts): every label's date comes from the snapshot (a match) or from
// config/transferDeadlines.ts, with its source.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TRANSFER_DEADLINES } from '../config/transferDeadlines';
import { bigDayOf, bigDays, isFinalStage } from '../src/data/bigDays';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');
const all = [...bigDays(model).values()].flat();
const byId = new Map(snap.matches.map((m) => [m.id, m]));

describe('bigDays: every date has its source', () => {
  it('a schedule day is the day of the match it names', () => {
    for (const d of all.filter((x) => x.kind !== 'deadline')) {
      expect(d.source).toMatch(/^match:/);
      const m = byId.get(d.source.slice(6));
      expect(m, d.label).toBeDefined();
      expect(model.dayOf(m!)).toBe(d.date);
    }
  });
  it('a deadline day is a config day with a source link', () => {
    const deadlines = all.filter((x) => x.kind === 'deadline');
    expect(deadlines.length).toBe(TRANSFER_DEADLINES.length);
    for (const d of deadlines) {
      const c = TRANSFER_DEADLINES.find((x) => x.date === d.date);
      expect(c).toBeDefined();
      expect(d.source).toBe(c!.source);
      expect(d.source).toMatch(/^https:\/\//);
    }
  });
  it('every reason is one plain sentence, every label short', () => {
    for (const d of all) {
      expect(d.why).toMatch(/^[^\n]+\.$/);
      expect(d.label.length).toBeLessThanOrEqual(30);
    }
  });
});

describe('bigDays: what the recorded season gives', () => {
  it('marks the finals, a super cup and a named stage\'s final', () => {
    expect(bigDays(model).get('2026-11-28')!.map((d) => d.label)).toContain('Libertadores final');
    expect(bigDays(model).get('2026-12-06')!.map((d) => d.label)).toContain('Copa do Brasil final');
    expect(all.some((d) => d.label === 'Community Shield final')).toBe(true);
    expect(all.some((d) => d.label === 'Taça Guanabara final')).toBe(true);
    // "Playoffs - Final" is the competition's final, not a "Playoffs final"
    expect(all.some((d) => d.label === 'Playoffs final')).toBe(false);
    expect(all.some((d) => d.label === 'Mineiro final')).toBe(true);
  });
  it('a final whose teams are not known yet says so', () => {
    const ci = all.find((d) => d.label === 'Coppa Italia final')!;
    expect(ci.why).toContain('the teams are not known yet');
  });
  it('marks every league\'s last round once its season is fixtured', () => {
    for (const name of ['Premier League', 'LaLiga', 'Serie A', 'Bundesliga', 'Ligue 1', 'Brasileirão'])
      expect(all.filter((d) => d.label === `${name} last round`).length, name).toBeGreaterThanOrEqual(1);
    expect(all.find((d) => d.label === 'Premier League last round')!.date).toBe('2027-05-30');
  });
  it('marks the eight Champions League matchdays, a day each side at least', () => {
    for (let k = 1; k <= 8; k++) expect(all.filter((d) => d.label === `UCL matchday ${k}`).length, `MD${k}`).toBeGreaterThanOrEqual(1);
    expect(all.some((d) => d.label === 'UCL matchday 9')).toBe(false);
  });
  it('a day with several reasons shows the first and counts the others; the hover lists every one', () => {
    const d = bigDayOf(model, '2027-05-30')!;
    expect(d.label).toBe('Premier League last round +2');
    expect(d.tip.split('\n')).toHaveLength(3);
    // a Thursday with no league-phase matchday, final or deadline
    expect(bigDayOf(model, '2026-11-27')).toBeUndefined();
  });
  // FK-136 / FK-137: the Europa League's and the Conference League's matchdays are big days like the Champions League's
  it("the Europa League's and the Conference League's matchdays, each of its own competition", () => {
    expect(bigDayOf(model, '2026-11-26')!.label).toBe('Europa League matchday 5 +1');
    expect(bigDayOf(model, '2026-11-26')!.tip).toContain('Conference League matchday');
    expect(bigDayOf(model, '2026-12-17')!.label).toBe('Conference League matchday 6');
    expect(all.filter((d) => d.label.startsWith('Conference League matchday')).every((d) => d.comps[0] === 'uefa.europa.conf')).toBe(true);
    // 6 games a team in the Conference League, 8 in the Europa League
    expect(all.find((d) => d.label.startsWith('Conference League matchday'))!.why).toContain('of 6');
    expect(all.find((d) => d.label.startsWith('Europa League matchday'))!.why).toContain('of 8');
  });
  it('a final goes before the other reasons', () => {
    for (const l of bigDays(model).values()) {
      const i = l.findIndex((d) => d.kind === 'final');
      if (i >= 0) expect(i).toBe(0);
    }
  });
});

describe('isFinalStage', () => {
  it('reads the last part of the stage', () => {
    expect(isFinalStage('Final')).toBe(true);
    expect(isFinalStage('Finals')).toBe(true);
    expect(isFinalStage('Taça Guanabara - Final')).toBe(true);
    expect(isFinalStage('Semifinals')).toBe(false);
    expect(isFinalStage('Quarterfinals')).toBe(false);
    expect(isFinalStage(undefined)).toBe(false);
  });
});
