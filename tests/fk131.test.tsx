// FK-131: the gauntlet's day entry (calendarkit CK-76's spelling, word for word), the day a copied table shows, and the
// four watch marks' looks (calendarkit CK-80).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildModel, isPlayed } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { GAUNTLET_DAY_TYPE, gauntletDayText, parseGauntletDay, readGauntletDay, throughDay } from '../src/data/gauntletDay';
import { Eyes, eyesState } from '../src/slate/MarksSpot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'America/Sao_Paulo');

describe('FK-131 gauntlet day entry', () => {
  it('is calendarkit\'s web custom format and JSON', () => {
    expect(GAUNTLET_DAY_TYPE).toBe('web application/x-gauntlet-day');
    expect(JSON.parse(gauntletDayText('2026-11-25', 'table'))).toEqual({ gauntlet: 'day', v: 1, day: '2026-11-25', what: 'table' });
    expect(parseGauntletDay(gauntletDayText('2026-11-25', 'cup'))).toEqual({ gauntlet: 'day', v: 1, day: '2026-11-25', what: 'cup' });
    for (const bad of ['', 'not json', 'null', '{"gauntlet":"day","v":2,"day":"2026-11-25","what":"cup"}']) expect(parseGauntletDay(bad), bad).toBeUndefined();
    expect(() => gauntletDayText('Nov 25', 'cup')).toThrow();
  });
  it('is found among clipboard items', async () => {
    const item = (types: Record<string, string>) => ({ types: Object.keys(types), getType: async (t: string) => new Blob([types[t]!]) }) as unknown as ClipboardItem;
    expect(await readGauntletDay([item({ 'image/png': 'x' })])).toBeUndefined();
    expect(await readGauntletDay([item({ 'image/png': 'x', [GAUNTLET_DAY_TYPE]: gauntletDayText('2026-11-25', 'table') })])).toMatchObject({ day: '2026-11-25' });
  });
  it('a table\'s day is its competition\'s latest played match up to today; today before any', () => {
    const today = '2026-12-01';
    const days = snap.matches.filter((m) => m.c === 'eng.1' && isPlayed(m)).map((m) => model.dayOf(m)).filter((d) => d <= today).sort();
    expect(days.length).toBeGreaterThan(0);
    expect(throughDay(model, 'eng.1', today)).toBe(days[days.length - 1]);
    // a day before the competition's first played match: today itself
    expect(throughDay(model, 'eng.1', '2000-01-01')).toBe('2000-01-01');
    expect(throughDay(model, 'no.such.comp', today)).toBe(today);
  });
});

describe('FK-131 watch marks', () => {
  it('the four states and the unset spot each draw differently', () => {
    const looks = (['will-live', 'will-rec', 'watched-live', 'watched-rec'] as const).map((s) => {
      const { container } = render(<Eyes watched={s.startsWith('watched')} recorded={s.endsWith('rec')} />);
      const svg = container.querySelector('svg')!;
      expect(svg.dataset.state).toBe(s);
      return svg.innerHTML;
    });
    expect(new Set(looks).size).toBe(4);
    expect(eyesState(false, false, true)).toBe('none');
  });
});
