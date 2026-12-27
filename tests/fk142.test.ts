// FK-142 / FK-148: a first visit to a link with `day=` and no view opens the day view on that day; the `date=` the app writes
// into its own address (so into a bookmark) is never read.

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
    for (const day of ['2026-12-21', today, '2026-12-26']) expect(open(`?day=${day}`), day).toMatchObject({ view: 'day', day });
  });
  it('FK-148: an old bookmark\'s date= opens today, with or without a view', () => {
    expect(open('?date=2026-11-14')).toEqual(defaultPage(today));
    expect(open('?view=day&date=2026-11-14')).toEqual(defaultPage(today));
    expect(open('?view=cal&date=2026-11-14')).toEqual(defaultPage(today));
    expect(open('?view=cal&team=359&date=2026-11-14')).toMatchObject({ view: 'cal', team: '359', week: '2026-12-21', month: '2026-12' });
  });
  it('FK-148: day= wins when a link sends both names (bettracker BT-262)', () => {
    expect(open('?day=2026-12-21&date=2026-12-21')).toMatchObject({ view: 'day', day: '2026-12-21' });
  });
  it('FK-148: the app never writes day=, so the address of a day opened by a link opens today later', () => {
    const p = open('?day=2026-12-21');
    expect(pageSearch(p)).toBe('?date=2026-12-21');
    expect(open(pageSearch(p))).toEqual(defaultPage(today));
  });
  it('no day, or one that is not a real day, opens today', () => {
    for (const s of ['', '?day=', '?day=nope', '?day=20261221', '?day=2026-13-01', '?day=2026-02-31']) expect(open(s), s).toEqual(defaultPage(today));
  });
  it('the other pages still open on today', () => {
    for (const view of ['slate', 'league', 'cal']) expect(open(`?view=${view}&team=359&date=2026-12-10`).day, view).toBe(today);
  });
  it('a day far outside the season can be stepped back towards it, not further away', () => {
    const early = open(`?day=${addDays(model.firstDay, -60)}`);
    expect(stepPage(early, 1, model).day).toBe(addDays(early.day, 1));
    expect(stepPage(early, -1, model)).toBe(early);
    const late = open(`?day=${addDays(model.lastDay, 60)}`);
    expect(stepPage(late, -1, model).day).toBe(addDays(late.day, -1));
    expect(stepPage(late, 1, model)).toBe(late);
  });
});
