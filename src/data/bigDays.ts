// FK-84 (calendarkit's CK-32 / CK-36, src/data/holidays.ts): football's big dates, as a small label on the day in the
// club Calendar and List, the League view and the day strip. Hover: one plain sentence per reason; click: that day's
// Slate. Everything but the transfer deadlines is read from the schedule, so it follows a changed schedule by itself:
// - a final: a match whose stage is "Final" / "Finals" (any part after " - ": "Taça Guanabara - Final"), or a super
//   cup's match with no stage (a super cup is one final, ESPN gives it no stage);
// - each of the six leagues' last round, once the whole season is fixtured (teams × (teams − 1) matches): the last
//   teams / 2 matches by kick-off (the worked-out rounds can't be used: LaLiga's and the Brasileirão's are a best
//   guess), the days with at least 2 of them (a lone moved match doesn't make a day);
// - each Champions League league-phase matchday (same rounds algorithm, 36 teams, each plays once a matchday), the
//   days with at least 2 of its matches;
// - transfer deadline days from config/transferDeadlines.ts.
// FIFA windows stay as they are (their own FIFA marker). Days are the viewer's (the Model's day of each match).

import { COMPETITIONS } from '../../config/competitions.ts';
import { TRANSFER_DEADLINES } from '../../config/transferDeadlines.ts';
import { matchdays } from './leagueRounds.ts';
import type { Model } from './model.ts';
import type { Match } from './snapshot.ts';
import { eventMatters, type TeamEvents } from './eventFor.ts';
import { inFocus, type Focus } from './focus.ts';

export type BigDayKind = 'final' | 'last-round' | 'ucl' | 'deadline';

export interface BigDay {
  date: string;
  kind: BigDayKind;
  /** the small label: "Libertadores final" */
  label: string;
  /** one plain sentence on why the day matters */
  why: string;
  /** where it comes from: "match:<id>" (the snapshot) or a config source link */
  source: string;
  /** FK-126: the competitions the day is about (a team's own pages show it only if the team plays in one of them) */
  comps: string[];
}

const SIX = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'bra.1'];
const UCL = 'uefa.champions';
// the label shown when a day has several reasons: a final first, then a last round, a deadline, a UCL matchday
const ORDER: BigDayKind[] = ['final', 'last-round', 'deadline', 'ucl'];

const GENERIC_STAGES = new Set(['Playoffs', 'Knockout Stage', 'Knockout Round', 'Final Stage', 'Second Stage']);
const compName = (model: Model, slug: string) => COMPETITIONS[slug]?.name ?? model.comp(slug).name;

/** "Final", "Finals", "Taça Guanabara - Final", "Playoffs - Final": the stage is a final. */
export function isFinalStage(r: string | undefined): boolean {
  const last = r?.split(' - ').pop()?.trim();
  return last === 'Final' || last === 'Finals';
}

function finalOf(model: Model, m: Match): BigDay | undefined {
  const kind = model.comp(m.c).kind;
  if (!(isFinalStage(m.r) || (kind === 'super' && !m.r))) return undefined;
  if (m.st === 'can') return undefined;
  const parts = m.r?.split(' - ') ?? [];
  // a named stage's final ("Taça Guanabara - Final") is that stage's; a generic one ("Playoffs - Final") the competition's
  const name = parts.length > 1 && !GENERIC_STAGES.has(parts[0]!.trim()) ? parts[0]!.trim() : compName(model, m.c);
  const h = model.team(m.h).name, a = model.team(m.a).name;
  const leg = m.leg === 1 ? 'the first of the two final games' : m.leg === 2 ? 'the second of the two final games, the winner lifts the cup' : 'the winner lifts the cup';
  // ESPN names a final's teams "TBD …" until they are known (an open slot, cups.ts)
  const who = /^TBD /.test(h) || /^TBD /.test(a) ? 'the teams are not known yet' : `${h} play ${a}`;
  return { date: model.dayOf(m), kind: 'final', label: `${name} final`, why: `${name} final: ${who}, ${leg}.`, source: `match:${m.id}`, comps: [m.c] };
}

/** Days holding at least 2 of these matches, each with its first match (for the source). */
function busyDays(model: Model, list: readonly Match[]): Map<string, Match> {
  const n = new Map<string, number>(), first = new Map<string, Match>();
  for (const m of list) {
    const d = model.dayOf(m);
    n.set(d, (n.get(d) ?? 0) + 1);
    if (!first.has(d)) first.set(d, m);
  }
  return new Map([...first].filter(([d]) => (n.get(d) ?? 0) >= 2));
}

function lastRounds(model: Model): BigDay[] {
  const out: BigDay[] = [];
  for (const slug of SIX) {
    const members = (model.snap.tables[slug]?.[0]?.rows ?? []).map((r) => r.team);
    if (members.length < 4) continue;
    const inLeague = new Set(members);
    const list = model.snap.matches.filter((x) => x.c === slug && x.st !== 'can' && inLeague.has(x.h) && inLeague.has(x.a));
    if (list.length < members.length * (members.length - 1)) continue; // not all fixtured yet: the last round isn't known
    const last = [...list].sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0)).slice(-Math.floor(members.length / 2));
    const name = compName(model, slug);
    for (const [date, m] of busyDays(model, last))
      out.push({ date, kind: 'last-round', label: `${name} last round`, why: `${name} last round: every team plays its last league game of the season, so the title, the places in Europe and who drops down are settled.`, source: `match:${m.id}`, comps: [slug] });
  }
  return out;
}

/** FK-136 / FK-137: the Europa League's and the Conference League's league-phase matchdays too. */
const UEFA_LP: [string, string, string][] = [[UCL, 'UCL', 'Champions League (UCL)'], ['uefa.europa', 'Europa League', 'Europa League'], ['uefa.europa.conf', 'Conference League', 'Conference League']];

function uclMatchdays(model: Model): BigDay[] {
  return UEFA_LP.flatMap(([comp, short, long]) => lpMatchdays(model, comp, short, long));
}

function lpMatchdays(model: Model, comp: string, short: string, long: string): BigDay[] {
  const phase = model.snap.matches.filter((m) => m.c === comp && m.r === 'League Phase');
  const members = [...new Set(phase.flatMap((m) => [m.h, m.a]))];
  if (members.length < 4) return [];
  const { rounds } = matchdays(members, phase);
  const out: BigDay[] = [];
  rounds.forEach((round, i) => {
    for (const [date, m] of busyDays(model, round))
      out.push({ date, kind: 'ucl', label: `${short} matchday ${i + 1}`, why: `${long} matchday ${i + 1} of ${rounds.length}: every team in the league plays one game across these days.`, source: `match:${m.id}`, comps: [comp] });
  });
  return out;
}

function deadlines(model: Model): BigDay[] {
  return TRANSFER_DEADLINES.map((d) => {
    const names = d.leagues.map((l) => compName(model, l));
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]!;
    return { date: d.date, kind: 'deadline' as const, label: 'Deadline day', why: `Transfer deadline day: the last day ${list} clubs can sign new players, ${d.until}.`, source: d.source, comps: [...d.leagues] };
  });
}

const cache = new WeakMap<Model, Map<string, BigDay[]>>();

/** Every big day, by date, each day's reasons in label order (a final first). */
export function bigDays(model: Model): Map<string, BigDay[]> {
  let byDay = cache.get(model);
  if (byDay) return byDay;
  const all: BigDay[] = [];
  const seen = new Set<string>();
  for (const m of model.snap.matches) {
    const f = finalOf(model, m);
    // a final played over several matches the same day (none today) or listed twice: one line per competition and day
    if (f && !seen.has(`${f.date}|${f.label}`)) { seen.add(`${f.date}|${f.label}`); all.push(f); }
  }
  all.push(...lastRounds(model), ...uclMatchdays(model), ...deadlines(model));
  byDay = new Map();
  for (const d of all) {
    const l = byDay.get(d.date);
    if (l) l.push(d); else byDay.set(d.date, [d]);
  }
  for (const l of byDay.values()) l.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  cache.set(model, byDay);
  return byDay;
}

/** One day's big-day label (the first reason, "+N" for the others) and its hover (every reason, one per line).
 * FK-126: `team` (a team's own Calendar or List): only the reasons about a competition the team plays in.
 * FK-146: `focus`: only the reasons about that side; `comp` (a competition's own page) keeps its own whatever the focus. */
export function bigDayOf(model: Model, date: string, team?: TeamEvents, focus?: Focus, comp?: string): { label: string; tip: string; days: BigDay[] } | undefined {
  const all = bigDays(model).get(date);
  const days = team ? all?.filter((d) => eventMatters(team, d))
    : focus ? all?.filter((d) => d.comps.some((c) => c === comp || inFocus(c, focus))) : all;
  if (!days?.length) return undefined;
  return { label: days.length > 1 ? `${days[0]!.label} +${days.length - 1}` : days[0]!.label, tip: days.map((d) => d.why).join('\n'), days };
}
