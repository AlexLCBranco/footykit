// FK-138 test fixtures from real ESPN rosters (saved with curl from site.api.espn.com/.../teams/<id>/roster):
// - tests/fixtures/rosters.json: the rosters, slimmed as the job slims them (Flamengo, Arsenal, Manchester City)
// - tests/fixtures/players.json: the player list built from them, what `vite preview` (e2e) serves as the Player page's list
// Usage: npx tsx scripts/make-players-fixture.ts <league>:<id>=<roster.json> ...

import { readFileSync, writeFileSync } from 'node:fs';
import type { Snapshot } from '../src/data/snapshot.ts';
import { buildPlayers, slimRoster, type RawRoster, type RosterJson } from './snapshot/players.ts';

const rosters: RawRoster[] = process.argv.slice(2).map((a) => {
  const [, league, team, file] = /^([^:]+):(\d+)=(.+)$/.exec(a) ?? [];
  if (!league || !team || !file) throw new Error(`bad argument ${a}`);
  return { league, team, json: slimRoster(JSON.parse(readFileSync(file, 'utf8')) as RosterJson) };
});
writeFileSync('tests/fixtures/rosters.json', JSON.stringify(rosters, null, 1));
const snap = JSON.parse(readFileSync('tests/fixtures/snapshot.json', 'utf8')) as Snapshot;
const { file, report } = buildPlayers(rosters, snap.generatedAt, (id) => { const t = snap.teams[id]; return t && { n: t.name, a: t.abbr }; });
writeFileSync('tests/fixtures/players.json', JSON.stringify(file));
console.log(report);
