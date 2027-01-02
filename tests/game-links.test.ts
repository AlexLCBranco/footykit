// FK-40: the Slate game button's links — every followed club has its own Transfermarkt injuries page (checked by hand
// once for all 54 clubs, see config/injuryLinks.ts); a club without one gets Transfermarkt's search; never a betting
// action in the app, only links.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BETTING_FOOTBALL_URL } from '../config/injuryLinks';
import { gameLinks, injuryLink } from '../src/components/GameLinks';
import { buildModel } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const snap = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot;
const model = buildModel(snap, 'UTC');

describe('injury links (FK-40)', () => {
  it('an injury page for every followed club, Brazilian ones included', () => {
    expect(snap.clubs.length).toBeGreaterThan(50);
    for (const c of snap.clubs) {
      const l = injuryLink(model, c.id);
      expect(l.exact, c.name).toBe(true);
      expect(l.url).toMatch(/^https:\/\/www\.transfermarkt\.com\/-\/sperrenundverletzungen\/verein\/\d+$/);
    }
    expect(injuryLink(model, '819').url).toBe('https://www.transfermarkt.com/-/sperrenundverletzungen/verein/614'); // Flamengo
  });
  it('a club without an id: Transfermarkt\'s search for its name', () => {
    const other = Object.keys(snap.teams).find((id) => !snap.clubs.some((c) => c.id === id))!;
    const l = injuryLink(model, other);
    expect(l.exact).toBe(false);
    expect(l.url).toBe(`https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=${encodeURIComponent(snap.teams[other]!.name).replace(/%20/g, '+')}`);
  });
  it('a match (FK-122: calendarkit\'s order): the betting site\'s football page, then the home club, the away club', () => {
    const m = snap.matches.find((x) => x.h === '382' && x.a === '370')!; // Man City v Fulham
    const links = gameLinks(model, m);
    expect(links.map((l) => l.label)).toEqual(['Match odds & player props (FanDuel soccer)', 'Man City: injuries & suspensions', 'Man City: FotMob', 'Fulham: injuries & suspensions', 'Fulham: FotMob']);
    expect(links[2]!.url).toBe('https://www.fotmob.com/teams/8456/fixtures'); // FK-168
    expect(links[4]!.url).toBe('https://www.fotmob.com/teams/9879/fixtures');
    expect(links[0]!.url).toBe(BETTING_FOOTBALL_URL);
  });
  it('FK-168: a club with no FotMob number has no FotMob line', () => {
    const m = snap.matches.find((x) => x.h === '6086' || x.a === '6086')!; // Botafogo
    expect(gameLinks(model, m).filter((l) => l.testId === 'fotmob-link').map((l) => l.url).join()).not.toContain('undefined');
    expect(gameLinks(model, m).some((l) => l.label === `${model.team('6086').short}: FotMob`)).toBe(false);
  });
});
