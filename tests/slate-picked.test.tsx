// FK-99 (gauntlet GT-33): "My Slate" for a host outside footykit, through the Slate kit: the picked matches of a
// combined-Slate day (any match of the snapshot, also one of a club that is not followed), one card for any match,
// and the card's star when the host hands the picks store over.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';
import { createPicksStore, PICKS_KEY, SlateDay, slateDayOf, SlateMatchCard, slateMatches, slatePickedDays, slatePickedMatches } from '../src/slate';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const TZ = 'America/Sao_Paulo';
const data = buildModel(snap, TZ);
const DAY = '2026-11-21';
const NOW = Date.parse('2026-11-21T15:00:00Z');
afterEach(() => { cleanup(); localStorage.clear(); });

const followed = new Set(snap.clubs.map((c) => c.id));
const isOther = (m: Match) => !followed.has(m.h) && !followed.has(m.a);
/** Matches of the day between two clubs that are not followed (they are on a league's or a cup's Slate only). */
const others = snap.matches.filter((m) => isOther(m) && !m.tbd && slateDayOf(m.t) === DAY);
const other = others[0]!;
const own = slateMatches(data, DAY);

describe('the picked matches of a day (slatePickedMatches)', () => {
  it('the fixture has matches of clubs that are not followed on the day, and the day\'s list does not have them', () => {
    expect(others.length).toBeGreaterThan(1);
    expect(own.map((m) => m.id)).not.toContain(other.id);
  });
  it('lists only the picked matches, a non-followed club\'s too, in the day list\'s shape', () => {
    const picked = new Set([own[3]!.id, other.id, own[0]!.id]);
    const list = slatePickedMatches(data, DAY, picked);
    expect(list.map((m) => m.id).sort()).toEqual([...picked].sort());
    expect(list.find((m) => m.id === own[0]!.id)).toEqual(own[0]);
    const o = list.find((m) => m.id === other.id)!;
    expect(o).toEqual({ id: other.id, start: new Date(Date.parse(other.t)).toISOString(), startMs: Date.parse(other.t), timeUnknown: false });
    expect(Object.keys(o).sort()).toEqual(Object.keys(own[0]!).sort());
  });
  it('is in start order, ties by id', () => {
    const picked = new Set([...own.map((m) => m.id), ...others.map((m) => m.id)]);
    const list = slatePickedMatches(data, DAY, picked);
    expect(list).toHaveLength(own.length + others.length);
    expect(list).toEqual([...list].sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id)));
  });
  it('nothing picked, a pick on another day, or a pick the snapshot does not have: an empty list', () => {
    expect(slatePickedMatches(data, DAY, new Set())).toEqual([]);
    expect(slatePickedMatches(data, '2026-11-20', new Set([other.id, own[0]!.id]))).toEqual([]);
    expect(slatePickedMatches(data, DAY, new Set(['999999999']))).toEqual([]);
  });
  it('uses the combined Slate\'s day: a 04:30 start counts for the day before, a 05:00 start for its own day', () => {
    const at = (t: string) => buildModel({ ...snap, matches: snap.matches.map((m) => (m.id === other.id ? { ...m, t } : m)) }, TZ);
    const picked = new Set([other.id]);
    const early = at('2026-11-22T07:30:00Z'); // 04:30 on Nov 22 in São Paulo
    expect(slatePickedMatches(early, '2026-11-21', picked).map((m) => m.id)).toEqual([other.id]);
    expect(slatePickedMatches(early, '2026-11-22', picked)).toEqual([]);
    const five = at('2026-11-22T08:00:00Z'); // 05:00
    expect(slatePickedMatches(five, '2026-11-22', picked).map((m) => m.id)).toEqual([other.id]);
    expect(slatePickedMatches(five, '2026-11-21', picked)).toEqual([]);
  });
  it('a viewer in another time zone gets the same list', () => {
    const picked = new Set([own[0]!.id, own.at(-1)!.id, other.id]);
    const here = slatePickedMatches(data, DAY, picked);
    for (const zone of ['Europe/London', 'Asia/Tokyo', 'America/Los_Angeles']) expect(slatePickedMatches(buildModel(snap, zone), DAY, picked), zone).toEqual(here);
  });
  it('follows a picks store: all() is what it takes', () => {
    const store = createPicksStore(localStorage, window);
    expect(slatePickedMatches(data, DAY, store.all())).toEqual([]);
    store.toggle(other.id);
    expect(slatePickedMatches(data, DAY, store.all()).map((m) => m.id)).toEqual([other.id]);
    store.toggle(other.id);
    expect(slatePickedMatches(data, DAY, store.all())).toEqual([]);
  });
  it('slatePickedDays: the days with a picked match, in order', () => {
    const later = snap.matches.find((m) => isOther(m) && !m.tbd && slateDayOf(m.t) > DAY)!;
    expect(slatePickedDays(data, new Set([later.id, own[0]!.id, other.id, '999999999']))).toEqual([DAY, slateDayOf(later.t)]);
    expect(slatePickedDays(data, new Set())).toEqual([]);
  });
});

describe('one card for any match (SlateMatchCard)', () => {
  it('draws a match of two clubs that are not followed', () => {
    render(<SlateMatchCard data={data} matchId={other.id} timeZone={TZ} now={NOW} />);
    const cards = screen.getAllByTestId('slate-card');
    expect(cards).toHaveLength(1);
    expect(cards[0]!.dataset.matchId).toBe(other.id);
    expect(cards[0]!.getAttribute('aria-label')).toBe(`${data.team(other.h).name} vs ${data.team(other.a).name}`);
  });
  it('still draws nothing for an id the snapshot does not have', () => {
    const { container } = render(<SlateMatchCard data={data} matchId="999999999" timeZone={TZ} now={NOW} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('the star on a kit card (the host\'s `picks`)', () => {
  it('no picks store: no star (as before)', () => {
    render(<SlateMatchCard data={data} matchId={own[0]!.id} timeZone={TZ} now={NOW} />);
    expect(screen.queryByTestId('pick-star')).toBeNull();
  });
  it('with a picks store the card has its star; a click picks the match and saves it, one more unpicks it', () => {
    const picks = createPicksStore(localStorage, window);
    render(<SlateMatchCard data={data} matchId={other.id} timeZone={TZ} now={NOW} picks={picks} />);
    const star = screen.getByTestId('pick-star');
    expect(star.getAttribute('aria-pressed')).toBe('false');
    act(() => { fireEvent.click(star); });
    expect(screen.getByTestId('pick-star').getAttribute('aria-pressed')).toBe('true');
    expect(picks.has(other.id)).toBe(true);
    expect(JSON.parse(localStorage.getItem(PICKS_KEY)!)).toEqual([other.id]);
    expect(slatePickedMatches(data, DAY, picks.all()).map((m) => m.id)).toEqual([other.id]);
    act(() => { fireEvent.click(screen.getByTestId('pick-star')); });
    expect(screen.getByTestId('pick-star').getAttribute('aria-pressed')).toBe('false');
    expect(localStorage.getItem(PICKS_KEY)).toBeNull();
  });
  it('a star lit elsewhere (footykit\'s own Slate, the same store) is lit on the kit card', () => {
    const picks = createPicksStore(localStorage, window);
    picks.toggle(own[0]!.id);
    render(<SlateMatchCard data={data} matchId={own[0]!.id} timeZone={TZ} now={NOW} picks={picks} />);
    expect(screen.getByTestId('pick-star').getAttribute('aria-pressed')).toBe('true');
  });
  it('the whole-day Slate takes the same prop: every card has its star', () => {
    render(<SlateDay data={data} day={DAY} timeZone={TZ} now={NOW} picks={createPicksStore(localStorage, window)} />);
    expect(screen.getAllByTestId('pick-star')).toHaveLength(screen.getAllByTestId('slate-card').length);
  });
});
