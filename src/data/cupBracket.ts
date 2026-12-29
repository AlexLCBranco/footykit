// FK-149 (gauntlet GT-155): a cup's knockout bracket as plain data, for a host outside footykit (its Bracket widget).
// The same ties the cup pages draw (uclBracket.ts, cups.ts, worldcup.ts), in one shape for every competition. It reads
// what is already loaded: no request.
//
// Each round has all its places. The rounds from the last 16 on have a fixed number of ties, so those not drawn yet are
// there as empty places. Who meets whom is never guessed: `next` is set only once ESPN has the later tie.

import { cupsOf } from '../../config/conmebol.ts';
import { domesticCup } from '../../config/domesticCups.ts';
import { cupRounds, isPlaceholder, openTies, roundText, stageTies, type CupTie } from './cups.ts';
import { currentEdition, currentYear } from './edition.ts';
import { LP_SPECS } from './lpComps.ts';
import { isPlayed, type Model } from './model.ts';
import type { Match } from './snapshot.ts';
import { phaseFromData, uclTable } from './ucl.ts';
import { KO_ROUNDS, koTies, type KoRound } from './uclBracket.ts';
import { bracket as wcBracket, finalScore, type KoTie, type WcEdition } from './worldcup.ts';

export interface BracketTeam { id: string; name: string; short: string; abbr: string }
export interface BracketLeg {
  id: string;
  /** the day it is played, YYYY-MM-DD (in the data's time zone; a World Cup's: the day at the ground) */
  day: string;
  /** the kick-off as an exact instant (ISO, UTC); missing while the time is not decided, and for a World Cup */
  start?: string;
  /** team ids */
  home: string;
  away: string;
  /** goals [home, away], extra time included; missing until it is played */
  score?: [number, number];
  /** the shootout [home, away] */
  pens?: [number, number];
}
export interface BracketTie {
  /** missing: not known yet (both missing = an empty place) */
  a?: BracketTeam;
  b?: BracketTeam;
  /** by date, the ones still to play included */
  legs: BracketLeg[];
  /** goals [a, b] over the legs played so far (a replayed World Cup tie: the replay's) */
  score?: [number, number];
  /** the shootout [a, b] */
  pens?: [number, number];
  /** the id of the team that went through */
  winner?: string;
  /** which tie of the next round (0 = its first) this one feeds; missing until that is known */
  next?: number;
}
export interface BracketRound { name: string; /** games a tie is played over */ legs: 1 | 2; ties: BracketTie[] }
export interface CupBracket { comp: string; name: string; /** "2026-27", "2026" */ season: string; rounds: BracketRound[] }

const WC = 'fifa.world';
const NO_TIE = (): BracketTie => ({ legs: [] });

/** Ties of the rounds whose number of ties is in their name (ESPN's stage names). */
const TIES: Record<string, number> = { 'Knockout Round Playoffs': 8, 'Round of 16': 8, Quarterfinals: 4, Semifinals: 2, Final: 1 };
const LP_STAGE: Record<KoRound, string> = { po: 'Knockout Round Playoffs', r16: 'Round of 16', qf: 'Quarterfinals', sf: 'Semifinals', final: 'Final' };

/** A round before its ties have their places. */
interface Draft { stage: string; legs: 1 | 2; ties: BracketTie[]; size: number }

/**
 * Every tie in its place, from the final back: the ties that feed tie `j` are at 2j (its first team's) and 2j + 1, or
 * at `j` where the next round has as many ties (its other teams start there). A tie whose next one isn't drawn takes a
 * free place, first one under a next tie that isn't drawn either; it gets no `next`.
 */
function placed(drafts: Draft[]): BracketRound[] {
  const out: BracketRound[] = [];
  let next: BracketTie[] = [];
  for (const d of [...drafts].reverse()) {
    const size = Math.max(d.size, d.ties.length);
    const slots: (BracketTie | undefined)[] = Array.from({ length: size });
    const per = size === next.length ? 1 : 2;
    const left = new Set(d.ties);
    next.forEach((n, j) => [n.a, n.b].forEach((team, side) => {
      const t = team && [...left].find((x) => x.a?.id === team.id || x.b?.id === team.id);
      const at = per === 1 ? j : 2 * j + side;
      if (!t || at >= size || slots[at]) return;
      slots[at] = { ...t, next: j };
      left.delete(t);
    }));
    const drawn = (i: number) => { const n = next[Math.floor(i / per)]; return n?.a || n?.b ? 1 : 0; };
    const free = slots.flatMap((s, i) => (s ? [] : [i])).sort((x, y) => drawn(x) - drawn(y) || x - y);
    [...left].forEach((t, i) => { slots[free[i]!] = t; });
    next = Array.from(slots, (s) => s ?? NO_TIE());
    out.unshift({ name: roundText(d.stage), legs: d.legs, ties: next });
  }
  return out;
}

/** The competitions of the snapshot `cupBracket` answers for (the World Cup is not in it: see `cupBracket`). */
export function cupBracketComps(data: Model): { comp: string; name: string }[] {
  return Object.keys(data.snap.comps).filter((c) => hasBracket(data, c)).map((comp) => ({ comp, name: data.comp(comp).name }));
}
const hasBracket = ({ snap }: Model, comp: string) =>
  LP_SPECS.some((s) => s.slug === comp) || cupsOf(currentYear(comp, snap)).some((c) => c.slug === comp) || !!domesticCup(comp, currentYear(comp, snap));

/**
 * A cup's knockout bracket, or undefined for a competition without one (a league, a World Cup that had no final).
 * The World Cup ('fifa.world') is not in the snapshot: hand over its edition (`loadWorldCup(year)`).
 */
export function cupBracket(data: Model, comp: string, worldCup?: WcEdition): CupBracket | undefined {
  if (comp === WC) return worldCup && worldCupBracket(worldCup);
  if (!data.snap.comps[comp] || !hasBracket(data, comp)) return undefined;
  const drafts = LP_SPECS.some((s) => s.slug === comp) ? leaguePhaseCup(data, comp) : domesticCup(comp, currentYear(comp, data.snap)) ? domestic(data, comp) : continental(data, comp);
  return { comp, name: data.comp(comp).name, season: currentEdition(comp, data.snap), rounds: placed(drafts) };
}

const teamOf = (data: Model, id: string): BracketTeam => { const { name, short, abbr } = data.team(id); return { id, name, short, abbr }; };

function tieOf(data: Model, t: Pick<CupTie, 'a' | 'b' | 'legs' | 'goalsA' | 'goalsB' | 'pensA' | 'pensB' | 'winner'>): BracketTie {
  return {
    a: teamOf(data, t.a),
    b: teamOf(data, t.b),
    legs: t.legs.map((m): BracketLeg => ({
      id: m.id, day: data.dayOf(m), home: m.h, away: m.a,
      ...(m.tbd ? {} : { start: new Date(m.t).toISOString() }),
      ...(isPlayed(m) ? { score: [m.hs!, m.as!] as [number, number] } : {}),
      ...(isPlayed(m) && m.hp !== undefined && m.ap !== undefined ? { pens: [m.hp, m.ap] as [number, number] } : {}),
    })),
    ...(t.legs.some(isPlayed) ? { score: [t.goalsA, t.goalsB] as [number, number] } : {}),
    ...(t.pensA !== undefined && t.pensB !== undefined ? { pens: [t.pensA, t.pensB] as [number, number] } : {}),
    ...(t.winner ? { winner: t.winner } : {}),
  };
}

/** The competition's matches, and those with both teams known (ESPN fills an open side with a "TBD" team). */
function matchesOf(data: Model, comp: string) {
  const slot = (id: string) => isPlaceholder(data.snap.teams[id]?.name);
  const all = data.snap.matches.filter((m) => m.c === comp);
  return { all, known: all.filter((m) => !slot(m.h) && !slot(m.a)), slot };
}
/** A round's ties with one team known, the other not yet. */
const halfKnown = (data: Model, all: Match[], stage: string, slot: (id: string) => boolean): BracketTie[] => openTies(all, stage, slot).map((id) => ({ a: teamOf(data, id), legs: [] }));

/** The Champions, Europa and Conference Leagues. */
function leaguePhaseCup(data: Model, comp: string): Draft[] {
  const { known } = matchesOf(data, comp);
  const place = new Map(uclTable(data.snap, (id) => data.team(id).name, phaseFromData(data.snap, comp)).rows.map((r, i) => [r.team, i + 1]));
  const ties = koTies(known, (team) => place.get(team) ?? 99);
  return KO_ROUNDS.map((r) => ({ stage: LP_STAGE[r], legs: r === 'final' ? 1 : 2, ties: ties.filter((t) => t.round === r).map((t) => tieOf(data, t)), size: TIES[LP_STAGE[r]]! }));
}

/** The Libertadores and the Sudamericana. */
function continental(data: Model, comp: string): Draft[] {
  const cfg = cupsOf(currentYear(comp, data.snap)).find((c) => c.slug === comp)!;
  const { all, known, slot } = matchesOf(data, comp);
  return cfg.knockout.map((stage) => {
    const legs = stage === 'Final' || cfg.singleLeg.includes(stage) ? 1 : 2;
    return { stage, legs, ties: [...stageTies(known, stage, legs).map((t) => tieOf(data, t)), ...halfKnown(data, all, stage, slot)], size: TIES[stage]! };
  });
}

/** A domestic cup: like its page, the rounds of 16 ties or fewer that halve down to the final. */
function domestic(data: Model, comp: string): Draft[] {
  const cfg = domesticCup(comp, currentYear(comp, data.snap))!;
  const { all, slot } = matchesOf(data, comp);
  const rounds = cupRounds(all, cfg.twoLeg, (id) => data.snap.teams[id]?.name).map((r): Draft => ({
    stage: r.round, legs: r.legs, ties: [...r.ties.map((t) => tieOf(data, t)), ...halfKnown(data, all, r.round, slot)], size: Math.max(r.ties.length + r.open, TIES[r.round] ?? 0),
  }));
  const isEnd = (stage: string) => stage === 'Quarterfinals' || stage === 'Semifinals' || stage === 'Final';
  const early = rounds.filter((r) => !isEnd(r.stage));
  const make = (stage: string): Draft => rounds.find((r) => r.stage === stage) ?? { stage, legs: cfg.twoLeg.includes(stage) ? 2 : 1, ties: [], size: TIES[stage]! };
  // some cups number their last 16 ("Fourth Round"): a round of 8 ties is it, unless the seeded clubs start after it
  const last = early.at(-1);
  if (last?.stage !== 'Round of 16' && (last?.size !== 8 || cfg.seedsFromLast16)) early.push(make('Round of 16'));
  const chain = [...early, make('Quarterfinals'), make('Semifinals'), make('Final')];
  let from = chain.length - 3;
  while (from > 0 && chain[from - 1]!.size <= 16 && chain[from - 1]!.size === 2 * chain[from]!.size) from--;
  return chain.slice(from);
}

function worldCupBracket(ed: WcEdition): CupBracket | undefined {
  const rounds = wcBracket(ed);
  if (!rounds.length) return undefined;
  const team = (id: string): BracketTeam => { const name = ed.teams[id] ?? id; return { id, name, short: name, abbr: id }; };
  const tie = (t: KoTie | null): BracketTie => {
    if (!t) return NO_TIE();
    const last = t.matches.at(-1)!;
    const forA = ([h, a]: [number, number]): [number, number] => (last.h === t.a ? [h, a] : [a, h]);
    return {
      a: team(t.a), b: team(t.b),
      legs: t.matches.map((m) => ({ id: `${ed.year}-${m.n}`, day: m.date, home: m.h, away: m.a, score: finalScore(m), ...(m.p ? { pens: m.p } : {}) })),
      score: forA(finalScore(last)),
      ...(last.p ? { pens: forA(last.p) } : {}),
      ...(t.winner ? { winner: t.winner } : {}),
    };
  };
  // already in bracket order, an empty place where there was no match (1938)
  const all = rounds.map((r) => r.ties.map(tie));
  const has = (t: BracketTie, id: string | undefined) => !!id && (t.a?.id === id || t.b?.id === id);
  return {
    comp: WC, name: 'World Cup', season: String(ed.year),
    rounds: rounds.map((r, i) => ({
      name: r.stage, legs: 1,
      ties: all[i]!.map((t) => { const next = all[i + 1]?.findIndex((n) => has(n, t.a?.id) || has(n, t.b?.id)) ?? -1; return next < 0 ? t : { ...t, next }; }),
    })),
  };
}
