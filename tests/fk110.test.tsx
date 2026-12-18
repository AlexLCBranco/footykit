// FK-110: the competition's page address, and the Slate kit's cards (the gauntlet): the competition mark opens
// footykit's page of it in a new tab, as team names do; a competition without a page stays plain.
import { cleanup, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { compPageUrl, hasCompPage } from '../src/data/compPage';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { SlateMatchCard, teamCalendarUrl } from '../src/slate';

afterEach(cleanup);

describe('a competition\'s own page', () => {
  it('a league: its table; the Champions League and a cup: the cup page', () => {
    expect(compPageUrl('esp.1')).toBe('/football/?view=table&league=esp.1');
    expect(compPageUrl('uefa.champions')).toBe('/football/?view=cups&cup=uefa.champions');
    expect(compPageUrl('conmebol.sudamericana', '/x/')).toBe('/x/?view=cups&cup=conmebol.sudamericana');
  });
  it('none for a competition footykit has no page for', () => {
    for (const c of ['fifa.intercontinental', 'bra.camp.paulista', 'esp.super_cup']) {
      expect(hasCompPage(c)).toBe(false);
      expect(compPageUrl(c)).toBeUndefined();
    }
  });
});

describe('the Slate kit\'s card', () => {
  const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
  const TZ = 'America/Sao_Paulo';
  const NOW = Date.parse('2026-11-21T15:00:00Z');
  const data = buildModel(snap, TZ);
  const m = data.byDay.get('2026-11-21')!.find((x) => x.c === 'eng.1')!;

  it('with team links: the competition mark opens its page in a new tab', () => {
    const { container } = render(<SlateMatchCard data={data} matchId={m.id} timeZone={TZ} now={NOW} teamLink={(id, d) => teamCalendarUrl(id, d)} />);
    const a = container.querySelector<HTMLAnchorElement>('a[data-testid="comp-link"]')!;
    expect(a.getAttribute('href')).toBe('/football/?view=table&league=eng.1');
    expect(a.target).toBe('_blank');
  });
  it('a host can give its own address', () => {
    const { container } = render(<SlateMatchCard data={data} matchId={m.id} timeZone={TZ} now={NOW} compLink={(c) => `https://x/${c}`} />);
    expect(container.querySelector('a[data-testid="comp-link"]')!.getAttribute('href')).toBe('https://x/eng.1');
  });
  it('without links: plain', () => {
    const { container } = render(<SlateMatchCard data={data} matchId={m.id} timeZone={TZ} now={NOW} />);
    expect(container.querySelector('[data-testid="comp-link"]')).toBeNull();
    expect(container.querySelector('[data-testid="comp-mark"]')).not.toBeNull();
  });
  it('a competition without a page: plain, no dead link', () => {
    const one = buildModel({ ...snap, matches: snap.matches.map((x) => (x.id === m.id ? { ...x, c: 'fifa.intercontinental' } : x)) }, TZ);
    const { container } = render(<SlateMatchCard data={one} matchId={m.id} timeZone={TZ} now={NOW} teamLink={(id, d) => teamCalendarUrl(id, d)} />);
    expect(container.querySelector('[data-testid="comp-link"]')).toBeNull();
    expect(container.querySelector('[data-testid="comp-mark"]')!.closest('a, button')).toBeNull();
  });
  // FK-136 / FK-137: the Europa League and the Conference League have a page now: their mark opens it
  it('the Europa League and the Conference League: the mark opens their page', () => {
    for (const c of ['uefa.europa', 'uefa.europa.conf']) {
      const one = buildModel({ ...snap, matches: snap.matches.map((x) => (x.id === m.id ? { ...x, c } : x)) }, TZ);
      const { container, unmount } = render(<SlateMatchCard data={one} matchId={m.id} timeZone={TZ} now={NOW} teamLink={(id, d) => teamCalendarUrl(id, d)} />);
      expect(container.querySelector('a[data-testid="comp-link"]')!.getAttribute('href')).toBe(`/football/?view=cups&cup=${c}`);
      unmount();
    }
  });
});
