// FK-82: what a competition icon's pop-up shows (src/data/compContext.ts) on the recorded snapshot: a league match →
// its league's table, a group match → its group, a knockout leg → its tie with both legs and who is through, a super
// cup → a one-match tie, a state championship's first phase (no table in the data) → nothing.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { compContext, markFor, rowMarked, tieMarked } from '../src/data/compContext';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const match = (id: string) => snap.matches.find((m) => m.id === id)!;

it('a league match: the league\'s table, both teams in it; the click outlines their rows', () => {
  const m = match('401879233'); // Man City v Fulham
  const ctx = compContext(snap, m);
  expect(ctx?.kind).toBe('table');
  if (ctx?.kind !== 'table') return;
  expect(ctx.table.rows).toHaveLength(20);
  expect(ctx.grouped).toBe(false);
  expect(ctx.table.rows.map((r) => r.team)).toEqual(expect.arrayContaining([m.h, m.a]));
  const mark = markFor(snap, m);
  expect(rowMarked(mark, m.h) && rowMarked(mark, m.a)).toBe(true);
  expect(tieMarked(mark, m.h, m.a)).toBe(false);
});

it('a group match: only its group (4 teams), named', () => {
  const m = match('401865557'); // Palmeiras v Junior, Libertadores group stage
  const ctx = compContext(snap, m);
  expect(ctx?.kind).toBe('table');
  if (ctx?.kind !== 'table') return;
  expect(ctx.grouped).toBe(true);
  expect(ctx.table.rows).toHaveLength(4);
  expect(ctx.table.rows.map((r) => r.team)).toEqual(expect.arrayContaining([m.h, m.a]));
});

it('a second leg: the tie with both legs, the score over them and who went through', () => {
  const m = match('401912520'); // Palmeiras 0-1 Fluminense, Libertadores semi-final 2nd leg
  const ctx = compContext(snap, m);
  expect(ctx?.kind).toBe('tie');
  if (ctx?.kind !== 'tie') return;
  expect(ctx.legs).toBe(2);
  expect(ctx.tie.legs.map((x) => x.leg)).toEqual([1, 2]);
  expect(ctx.tie.legs.every((x) => [x.h, x.a].sort().join() === [m.h, m.a].sort().join())).toBe(true);
  const goals = (team: string) => ctx.tie.legs.reduce((s, x) => s + (x.h === team ? x.hs! : x.as!), 0);
  expect([ctx.tie.goalsA, ctx.tie.goalsB]).toEqual([goals(ctx.tie.a), goals(ctx.tie.b)]);
  if (ctx.tie.goalsA !== ctx.tie.goalsB) expect(ctx.tie.winner).toBe(ctx.tie.goalsA > ctx.tie.goalsB ? ctx.tie.a : ctx.tie.b);
  const mark = markFor(snap, m);
  expect(tieMarked(mark, m.a, m.h)).toBe(true);
  expect(rowMarked(mark, m.h)).toBe(false);
});

it('a super cup: a one-match tie with its winner', () => {
  const m = match('401844263');
  const ctx = compContext(snap, m);
  expect(ctx?.kind).toBe('tie');
  if (ctx?.kind !== 'tie') return;
  expect(ctx.legs).toBe(1);
  expect(ctx.tie.legs).toHaveLength(1);
  expect(ctx.tie.winner).toBe(m.hs! > m.as! ? m.h : m.a);
});

it('a state championship\'s first phase has no table in the data: nothing, never a guess', () => {
  expect(compContext(snap, match('762073'))).toBeUndefined();
  expect(markFor(snap, match('762073'))).toBeUndefined();
});
