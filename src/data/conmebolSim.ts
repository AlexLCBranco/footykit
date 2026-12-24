// FK-112: the Libertadores / Sudamericana simulator from the first qualifying round through the groups. It opens on
// the edition in the snapshot with every real result filled in; the owner can change any result, clear them all, or
// go back to the real ones. A changed tie sends a different team through: it takes the real winner's place in every
// later round and in the groups (and a loser that drops into the other cup takes the real loser's place there).
// The owner decided (2026-12-10) that a team taking another's place starts with its matches empty: a real result is
// never credited to a team that didn't play it.
//
// A Sim (whatif.ts) holds the changes: `picks` = a result set by hand (also over a real one), `none` = a real result
// emptied, `blank` = start from no results at all ("Clear every result"), `winners` = a shootout's winner by tie key.

import type { CupConfig } from '../../config/conmebol.ts';
import { isPlaceholder, stageTies } from './cups.ts';
import { rankTable, type LeagueRow } from './leagueTable.ts';
import { isPlayed } from './model.ts';
import type { Match, Snapshot } from './snapshot.ts';
import { cycle, EMPTY, type Score, type Sim } from './whatif.ts';

/** The simulator's own store in fk:whatif:v1 (apart from the cup's knockout picks, kept under the cup's slug). */
export const qgComp = (slug: string) => `${slug}@groups`;

export interface QgInput {
  cfg: CupConfig;
  /** the cup's matches */
  matches: Match[];
  /** the groups as drawn (real members) */
  groups: { name: string; members: string[] }[];
  name: (id: string) => string;
}

/** What the other cup's simulator decided for this one: teams that dropped in (real team → who drops in its place). */
export interface QgExt { drop: Map<string, string>; label: (id: string) => string }

export interface QgLeg {
  m: Match;
  /** the teams as simulated (a slot id when a tie before it is undecided) */
  h: string;
  a: string;
  /** the result shown (undefined = no result) */
  score?: Score;
  /** the result shown without the owner's changes to this match */
  base?: Score;
  /** shows the real result of the real teams */
  asReal: boolean;
  /** the owner changed this match (a pick or an emptied result) */
  touched: boolean;
}

export interface QgTie {
  key: string;
  round: string;
  a: string;
  b: string;
  legs: QgLeg[];
  goalsA?: number;
  goalsB?: number;
  /** level after every leg: the shootout's winner is real, picked, or still needed */
  pens?: 'real' | 'pick' | 'needed';
  pensA?: number;
  pensB?: number;
  winner?: string;
  loser?: string;
}

export interface QgGroup { name: string; legs: QgLeg[]; rows: LeagueRow[]; complete: boolean }

export interface QgPlace { label: string; kind: string; teams: { team: string; group: string; place: number; settled: boolean }[] }

export interface QgView {
  rounds: { round: string; oneLeg: boolean; ties: QgTie[] }[];
  groups: QgGroup[];
  places: QgPlace[];
  /** losers of the last qualifying round that drop into the other cup: real team → simulated team or slot */
  drop: Map<string, string>;
  /** a team's or a slot's name */
  label: (id: string) => string;
  /** results shown / matches */
  filled: number;
  total: number;
}

export const isSlot = (id: string) => id.startsWith('?');

const same = (x: Score | undefined, y: Score | undefined) => !!x && !!y && x.h === y.h && x.a === y.a;

function legOf(m: Match, h: string, a: string, sim: Sim): QgLeg {
  const real = isPlayed(m) ? { h: m.hs!, a: m.as! } : undefined;
  const sameTeams = h === m.h && a === m.a;
  const base = sim.blank || !sameTeams ? undefined : real;
  const pick = sim.picks[m.id];
  const score = pick ?? (sim.none?.[m.id] ? undefined : base);
  return { m, h, a, score, base, asReal: sameTeams && same(score, real), touched: !!pick || !!sim.none?.[m.id] };
}

const asMatch = (l: QgLeg): Match => {
  const { hp: _hp, ap: _ap, ha: _ha, aa: _aa, ...m } = l.m;
  return l.score ? { ...m, h: l.h, a: l.a, st: 'post', hs: l.score.h, as: l.score.a } : { ...m, h: l.h, a: l.a, st: 'pre', hs: undefined, as: undefined };
};

export function simulateQg(input: QgInput, sim: Sim, ext?: QgExt): QgView {
  const { cfg, matches, name } = input;
  const sub = new Map<string, string>(ext?.drop);
  const slots = new Map<string, string>();
  const label = (id: string): string => slots.get(id) ?? (ext && isSlot(id) ? ext.label(id) : name(id));
  const map = (id: string) => sub.get(id) ?? id;
  let filled = 0, total = 0;
  const count = (ls: QgLeg[]) => { total += ls.length; filled += ls.filter((l) => l.score).length; };
  const drop = new Map<string, string>();

  const rounds = cfg.qualifying.map((round, ri) => {
    const oneLeg = cfg.singleLeg.includes(round);
    const ties = stageTies(matches, round, oneLeg ? 1 : 2).map((t): QgTie => {
      const key = `${round}|${[t.a, t.b].sort().join('-')}`;
      const a = map(t.a), b = map(t.b);
      const legs = t.legs.map((m) => legOf(m, map(m.h), map(m.a), sim));
      count(legs);
      const tie: QgTie = { key, round, a, b, legs };
      if (legs.every((l) => l.score) && legs.length === (oneLeg ? 1 : 2)) {
        let ga = 0, gb = 0;
        for (const l of legs) { ga += l.h === a ? l.score!.h : l.score!.a; gb += l.h === a ? l.score!.a : l.score!.h; }
        tie.goalsA = ga; tie.goalsB = gb;
        if (ga !== gb) tie.winner = ga > gb ? a : b;
        else if (legs.every((l) => l.asReal) && t.winner && t.pensA !== undefined) {
          tie.pens = 'real'; tie.pensA = t.pensA; tie.pensB = t.pensB; tie.winner = t.winner;
        } else {
          const p = sim.winners?.[key];
          if (p === a || p === b) { tie.pens = 'pick'; tie.winner = p; } else tie.pens = 'needed';
        }
      }
      if (tie.winner) tie.loser = tie.winner === a ? b : a;
      // the real winner's place in what follows goes to the simulated one (a slot while undecided)
      if (t.winner) {
        const realLoser = t.winner === t.a ? t.b : t.a;
        const w = tie.winner ?? `?w:${key}`, l = tie.loser ?? `?l:${key}`;
        if (!tie.winner) {
          slots.set(w, `Winner of ${label(a)} – ${label(b)}`);
          slots.set(l, `Loser of ${label(a)} – ${label(b)}`);
        }
        sub.set(t.winner, w);
        sub.set(realLoser, l);
        if (ri === cfg.qualifying.length - 1 && cfg.qualLosersTo) drop.set(realLoser, l);
      }
      return tie;
    });
    return { round, oneLeg, ties };
  });

  const groupMatches = matches.filter((m) => m.r === 'Group Stage');
  const groups = input.groups.map((g): QgGroup => {
    const set = new Set(g.members);
    const legs = groupMatches.filter((m) => set.has(m.h) && set.has(m.a)).sort((x, y) => x.t.localeCompare(y.t)).map((m) => legOf(m, map(m.h), map(m.a), sim));
    count(legs);
    const { rows, complete } = rankTable(g.members.map(map), legs.map(asMatch), cfg.groupRules, label);
    return { name: g.name, legs, rows, complete };
  });

  const places: QgPlace[] = [];
  for (const z of cfg.groupZones) {
    const label0 = z.label.split(' (')[0]!;
    let p = places.find((x) => x.label === label0);
    if (!p) places.push((p = { label: label0, kind: z.kind, teams: [] }));
    for (const g of groups) {
      const r = g.rows[z.place - 1];
      if (r) p.teams.push({ team: r.team, group: g.name, place: z.place, settled: g.complete });
    }
  }
  return { rounds, groups, places, drop, label, filled, total };
}

/** A click on a match: its result moves 1-0 → 1-1 → 0-1 → empty (from a real 3-2: by its outcome, to 1-1). */
export function clickLeg(sim: Sim, leg: QgLeg): Sim {
  return setLeg(sim, leg, cycle(leg.score));
}

/** Set (undefined: empty) one match's result. */
export function setLeg(sim: Sim, leg: QgLeg, score: Score | undefined): Sim {
  const picks = { ...sim.picks };
  const none = { ...sim.none };
  delete picks[leg.m.id]; delete none[leg.m.id];
  if (score && !same(score, leg.base)) picks[leg.m.id] = score;
  if (!score && leg.base) none[leg.m.id] = true;
  const { none: _, ...rest } = sim;
  return { ...rest, picks, ...(Object.keys(none).length ? { none } : {}) };
}

/** Undo the owner's change to one match. */
export const resetLeg = (sim: Sim, leg: QgLeg): Sim => setLeg(sim, leg, leg.base);

/** "Clear every result": nothing filled in, every round and group to play by hand. */
export const clearAll = (): Sim => ({ ...EMPTY, blank: 1 });

/** The group place of a team in a simulated view (0 when it isn't in a group). */
export function groupPlace(view: QgView, team: string): number {
  for (const g of view.groups) { const r = g.rows.find((x) => x.team === team); if (r) return r.rank; }
  return 0;
}

// ---- the rules' worked examples, from the real results ----

const oriented = (m: Match, team: string) => (m.h === team ? [m.hs!, m.as!] : [m.as!, m.hs!]);

/** A real qualifying tie that went to penalties, told in words (undefined when there is none). */
export function tieExample(input: QgInput, short: (id: string) => string): string[] | undefined {
  const { cfg, matches } = input;
  for (const round of cfg.qualifying) {
    const oneLeg = cfg.singleLeg.includes(round);
    const t = stageTies(matches, round, oneLeg ? 1 : 2).find((x) => x.winner && x.pensA !== undefined && x.legs.every(isPlayed));
    if (!t) continue;
    const loser = t.winner === t.a ? t.b : t.a;
    const [wp, lp] = t.winner === t.a ? [t.pensA!, t.pensB!] : [t.pensB!, t.pensA!];
    const game = (m: Match) => `${short(m.h)} ${m.hs}-${m.as} ${short(m.a)}`;
    if (oneLeg) return [`${game(t.legs[0]!)}: a draw.`, `So straight to penalties: ${short(t.winner!)} won ${wp}-${lp} and went through.`];
    return [
      ...t.legs.map((m, i) => `Game ${i + 1}: ${game(m)}.`),
      `Goals added up: ${short(t.a)} ${t.goalsA}, ${short(t.b)} ${t.goalsB}. Level!`,
      `So straight to penalties: ${short(t.winner!)} won ${wp}-${lp} and went through; ${short(loser)} did not.`,
    ];
  }
  return undefined;
}

/** A real group where two teams finished level on points and their games against each other put one above. */
export function h2hExample(view: QgView, short: (id: string) => string): string[] | undefined {
  for (const g of view.groups) {
    if (!g.complete) continue;
    for (let i = 0; i + 1 < g.rows.length; i++) {
      const x = g.rows[i]!, y = g.rows[i + 1]!;
      if (x.pts !== y.pts || (i + 2 < g.rows.length && g.rows[i + 2]!.pts === x.pts) || (i > 0 && g.rows[i - 1]!.pts === x.pts)) continue;
      const between = g.legs.filter((l) => l.score && ((l.h === x.team && l.a === y.team) || (l.h === y.team && l.a === x.team))).map(asMatch);
      let px = 0, py = 0;
      for (const m of between) { const [f, a] = oriented(m, x.team); px += f! > a! ? 3 : f === a ? 1 : 0; py += a! > f! ? 3 : f === a ? 1 : 0; }
      if (px === py) continue;
      return [
        `${g.name}: ${short(x.team)} and ${short(y.team)} both finished on ${x.pts} points.`,
        `Their two games against each other: ${between.map((m) => `${short(m.h)} ${m.hs}-${m.as} ${short(m.a)}`).join(' and ')}.`,
        `From those games ${short(x.team)} got ${px} points and ${short(y.team)} got ${py}, so ${short(x.team)} is above.`,
      ];
    }
  }
  return undefined;
}

/** The simulator's input from the snapshot: the cup's matches and its groups as drawn (ESPN's group tables). */
export function qgInput(snap: Pick<Snapshot, 'matches' | 'tables' | 'teams'>, cfg: CupConfig): QgInput {
  return {
    cfg,
    // FK-143: a game whose teams aren't both known yet can't be played here
    matches: snap.matches.filter((m) => m.c === cfg.slug && m.st !== 'can' && !isPlaceholder(snap.teams[m.h]?.name) && !isPlaceholder(snap.teams[m.a]?.name)),
    groups: (snap.tables[cfg.slug] ?? []).map((t) => ({ name: t.name, members: t.rows.map((r) => r.team) })),
    name: (id) => snap.teams[id]?.short ?? snap.teams[id]?.name ?? id,
  };
}

/** The edition the simulator shows: the year of its first qualifying match (else of any match). */
export const editionOf = (input: QgInput) => (input.matches.map((m) => m.t).sort()[0] ?? '').slice(0, 4);
