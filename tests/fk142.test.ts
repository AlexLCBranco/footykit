// FK-142: a first visit to an address with a day and no view opens the day view on that day.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { defaultPage, pageFromSearch, pageSearch, stepPage } from '../src/components/page';
import { addDays, buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const model = buildModel(JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot, 'America/Sao_Paulo');
const today = '2026-12-22';
const open = (search: string) => pageFromSearch(search, today, model);

describe('FK-142: an address with a day', () => {
  it('opens the day view on that day: past, today or coming', () => {
    for (const day of ['2026-12-21', today, '2026-12-26']) expect(open(`?date=${day}`), day).toMatchObject({ view: 'day', day });
  });
  it('the address the app writes for a day opens the same page', () => {
    const p = open('?date=2026-12-21');
    expect(pageSearch(p)).toBe('?date=2026-12-21');
    expect(open(pageSearch(p))).toEqual(p);
  });
  it('no day, or one that is not a real day, opens today', () => {
    for (const s of ['', '?date=', '?date=nope', '?date=20261221', '?date=2026-13-01', '?date=2026-02-31']) expect(open(s), s).toEqual(defaultPage(today));
  });
  it('the other pages still open on today', () => {
    for (const view of ['slate', 'league', 'cal']) expect(open(`?view=${view}&team=359&date=2026-12-10`).day, view).toBe(today);
  });
  it('a day far outside the season can be stepped back towards it, not further away', () => {
    const early = open(`?date=${addDays(model.firstDay, -60)}`);
    expect(stepPage(early, 1, model).day).toBe(addDays(early.day, 1));
    expect(stepPage(early, -1, model)).toBe(early);
    const late = open(`?date=${addDays(model.lastDay, 60)}`);
    expect(stepPage(late, -1, model).day).toBe(addDays(late.day, -1));
    expect(stepPage(late, 1, model)).toBe(late);
  });
});
