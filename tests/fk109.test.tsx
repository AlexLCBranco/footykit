// FK-109: a game square's badge for a club footykit doesn't follow: its own logo file, else ESPN's picture (where its
// results come from, FK-102), else its short name drawn to fit (never invented, never cut).
import { cleanup, fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CREST_TEXT_BOX, crestText, crestTextLength, espnLogoUrl, logoSources } from '../src/data/crest';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';
import { SlateMatchCard } from '../src/slate';

afterEach(cleanup);

describe('where a badge comes from', () => {
  it('a team with its own file: that file first, then ESPN', () => {
    expect(logoSources('359', new Set(['359']), 'https://cdn')).toEqual(['/football/logos/359.png', espnLogoUrl('359', 'https://cdn')]);
  });
  it('a team without one (Toluca\'s opponents): straight to ESPN, never footykit\'s own site', () => {
    const s = logoSources('216', new Set(['359']), 'https://cdn');
    expect(s).toEqual([espnLogoUrl('216', 'https://cdn')]);
    expect(s[0]).toBe('https://cdn/combiner/i?img=%2Fi%2Fteamlogos%2Fsoccer%2F500%2F216.png&w=80&h=80&scale=crop&cquality=80&location=origin');
  });
  it('the build knows which files footykit has (public/logos)', () => {
    const files = new Set(logoSources('359').filter((u) => u.startsWith('/football/')));
    expect(files.size).toBe(1); // Arsenal is followed: it has its own file
  });
});

describe('the words drawn when no picture exists', () => {
  it('the club\'s short code as the source gives it, else its short name; never made up', () => {
    expect(crestText({ abbr: 'PAC', short: 'Pachuca', name: 'Pachuca' })).toBe('PAC');
    expect(crestText({ abbr: ' ', short: 'Pachuca', name: 'CF Pachuca' })).toBe('Pachuca');
    expect(crestText({ name: 'CF Pachuca' })).toBe('CF Pachuca');
  });
  it('is drawn no wider than its box, so it is never cut', () => {
    for (const t of ['PAC', 'ATS', 'CAZ', 'WWWW', 'Pachuca', 'Deportivo Táchira']) expect(crestTextLength(t)).toBeLessThanOrEqual(CREST_TEXT_BOX.w - 2);
    expect(crestTextLength('PAC')).toBeCloseTo(19.2); // about its own width: short names are not stretched
  });
});

describe('on a Slate card', () => {
  const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
  const TZ = 'America/Sao_Paulo';
  const NOW = Date.parse('2026-11-21T15:00:00Z');
  // a followed club's card, with the games against one of the opponents on its squares made against a club
  // footykit has no logo file for
  const base = buildModel(snap, TZ);
  const card = base.byDay.get('2026-11-21')![0]!;
  const club = card.h;
  const shown = render(<SlateMatchCard data={base} matchId={card.id} timeZone={TZ} now={NOW} />);
  const opp = shown.container.querySelector<HTMLImageElement>('img[data-testid="crest-img"]')!.dataset.team!;
  shown.unmount();
  const FAR = '999999';
  const model = buildModel({
    ...snap,
    teams: { ...snap.teams, [FAR]: { id: FAR, abbr: 'TOL', name: 'Deportivo Toluca', short: 'Toluca' } },
    matches: snap.matches.map((m) => (m.h === club && m.a === opp ? { ...m, a: FAR } : m.a === club && m.h === opp ? { ...m, h: FAR } : m)),
  }, TZ);

  it('the club without a file gets ESPN\'s picture; with none there either, its short name in a fitting box', () => {
    const { container } = render(<SlateMatchCard data={model} matchId={card.id} timeZone={TZ} now={NOW} />);
    const img = container.querySelector<HTMLImageElement>(`img[data-team="${FAR}"]`)!;
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe(espnLogoUrl(FAR));
    expect(container.querySelector(`[data-testid="crest-text"][data-team="${FAR}"]`)).toBeNull();
    fireEvent.error(img);
    expect(container.querySelector(`img[data-team="${FAR}"]`)).toBeNull();
    const text = container.querySelector(`[data-testid="crest-text"][data-team="${FAR}"]`)!;
    expect(text.textContent).toBe('TOL');
    expect(text.getAttribute('aria-label')).toBe('Deportivo Toluca');
    expect(Number(text.querySelector('text')!.getAttribute('textLength'))).toBeLessThanOrEqual(CREST_TEXT_BOX.w - 2);
    // the hover still names the club in full
    expect(text.closest('[data-testid="form"]')!.getAttribute('title')).toContain('Deportivo Toluca');
  });

  it('a followed opponent\'s own file is tried first, then ESPN\'s, then the name', () => {
    const { container } = render(<SlateMatchCard data={model} matchId={card.id} timeZone={TZ} now={NOW} />);
    const img = [...container.querySelectorAll<HTMLImageElement>('img[data-testid="crest-img"]')].find((i) => i.getAttribute('src')!.startsWith('/football/logos/'))!;
    const id = img.dataset.team!;
    fireEvent.error(img);
    const again = container.querySelector<HTMLImageElement>(`img[data-testid="crest-img"][data-team="${id}"]`)!;
    expect(again.getAttribute('src')).toBe(espnLogoUrl(id));
    fireEvent.error(again);
    expect(container.querySelector(`[data-testid="crest-text"][data-team="${id}"]`)!.textContent).toBe(model.team(id).abbr);
  });
});
