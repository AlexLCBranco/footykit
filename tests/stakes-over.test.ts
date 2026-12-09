// FK-105: once a league's last match is played, none of its stakes tags (Champions, Top 4, Relegated ...) shows on a
// later card; a league still running keeps them. The recorded snapshot (Brasileirão running in late November) and the same
// snapshot with every Brasileirão match played.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { teamClaims } from '../src/data/leagueStakes';
import { leagueMatches } from '../src/data/leagueTable';
import { buildModel } from '../src/data/model';
import type { Match, Snapshot } from '../src/data/snapshot';

const raw = readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8');
const fresh = () => JSON.parse(raw) as Snapshot;

/** A match for `team` a week after the league's last kick-off (a cup match after the season: no league of its own). */
function after(snap: Snapshot, team: string): Match {
  const last = Math.max(...leagueMatches(snap, 'bra.1').matches.map((m) => Date.parse(m.t)));
  return { id: 'fk105', c: 'bra.copa_do_brazil', t: new Date(last + 7 * 864e5).toISOString(), st: 'pre', h: team, a: team === '2029' ? '6086' : '2029' } as Match;
}

describe('FK-105: stakes tags once the competition is over', () => {
  it('every Brasileirão match played: no team carries a tag on a later card', () => {
    const snap = fresh();
    for (const m of leagueMatches(snap, 'bra.1').matches) {
      if (m.st === 'post' && m.hs !== undefined) continue;
      Object.assign(m, { st: 'post', hs: 1, as: 0 });
    }
    const model = buildModel(snap, 'America/Sao_Paulo');
    const members = leagueMatches(snap, 'bra.1').members;
    expect(members.length).toBe(20);
    for (const t of members) expect(teamClaims(model, after(snap, t), t), t).toEqual([]);
  });

  it('the league still running: its tags stay (Chapecoense "Relegated", Palmeiras "Top 4" from 21 Nov)', () => {
    const snap = fresh();
    const model = buildModel(snap, 'America/Sao_Paulo');
    const byAbbr = (a: string) => leagueMatches(snap, 'bra.1').members.find((id) => snap.teams[id]?.abbr === a)!;
    const onDay = (team: string) => snap.matches.find((m) => m.c === 'bra.1' && (m.h === team || m.a === team) && model.dayOf(m) >= '2026-11-21')!;
    const cha = byAbbr('CHA'), pal = byAbbr('PAL');
    expect(teamClaims(model, onDay(cha), cha).map((c) => c.kind)).toContain('relegated');
    expect(teamClaims(model, onDay(pal), pal).map((c) => c.short)).toContain('Top 4');
    // and a card after a league still to finish keeps them too
    expect(teamClaims(model, after(snap, cha), cha).length).toBeGreaterThan(0);
  });
});
