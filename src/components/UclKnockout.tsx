// The UCL page's knockout section: play-off sections I–IV, round-of-16 ties A–D, quarter-finals, semi-finals and the
// final (src/data/uclBracket.ts). Until the ties exist it shows who holds each place now ("if the league phase ended
// now"); the halves are drawn as such only once the semi-finals show them, never guessed.

import type { LpSpec } from '../data/lpComps';
import { UCL_SPEC } from '../data/lpComps';
import type { PlayoffPairs } from '../data/ucl';
import { shortDay } from '../data/model';
import { matchUrl } from '../data/snapshot';
import type { Match } from '../data/snapshot';
import type { UclTable } from '../data/ucl';
import { uclBracket, type Bracket, type Tie } from '../data/uclBracket';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';
import { useLvMark } from './markCtx';
import { tieMarked } from '../data/compContext';

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const DATE = (d: string) => `${shortDay(d)} ${d.slice(0, 4)}`;

function TieCard({ t, pos, today }: { t: Tie; pos: (team: string) => number; today: string }) {
  const { model } = useFooty();
  const lit = tieMarked(useLvMark(), t.a, t.b);
  const side = (team: string, goals: number, pens?: number) => (
    <div className={`fk-ko-side${t.winner === team ? ' fk-ko-win' : t.winner ? ' fk-ko-lose' : ''}`}>
      <span className="fk-ko-pos">{pos(team) < 99 ? pos(team) : ''}</span>
      <TeamLink id={team} day={today} label="short" />
      <span className="fk-ko-agg">{t.legs.some((m) => m.st === 'post') ? goals : ''}{pens !== undefined ? <small> ({pens})</small> : null}</span>
    </div>
  );
  return (
    <div className={`fk-ko-tie${lit ? ' fk-tie-mark' : ''}`} data-testid="ko-tie" data-outline={lit || undefined}>
      {side(t.a, t.goalsA, t.pensA)}
      {side(t.b, t.goalsB, t.pensB)}
      <div className="fk-ko-legs">
        {t.legs.map((m) => {
          const day = model.dayOf(m);
          const played = m.st === 'post' && m.hs !== undefined;
          const text = played ? `${model.team(m.h).abbr} ${m.hs} × ${m.as} ${model.team(m.a).abbr}` : `${model.team(m.h).abbr} × ${model.team(m.a).abbr} · ${shortDay(day)}`;
          return <a key={m.id} href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" title={`${m.leg ? `Leg ${m.leg}` : 'Final'}, ${shortDay(day)} — search on Google`}>{text}</a>;
        })}
      </div>
    </div>
  );
}

/** A place-holder slot: who would be there if the league phase ended now. */
function Projected({ title, holders, note }: { title: string; holders?: string; note?: string }) {
  return (
    <div className="fk-ko-tie fk-ko-projected" data-testid="ko-projected">
      <div className="fk-ko-slot-title">{title}</div>
      {holders && <div className="fk-ko-holders">{holders}</div>}
      {note && <div className="fk-muted">{note}</div>}
    </div>
  );
}

/** The bracket with the league-phase places of `table` (the knockout section and FK-87's rail share it). */
export function uclBracketOf(table: UclTable, matches: Match[], pairs?: PlayoffPairs): Bracket {
  const place = new Map(table.rows.map((r, i) => [r.team, i + 1]));
  return uclBracket(matches.filter((m) => m.c === table.comp), (team) => place.get(team) ?? 99, pairs);
}

/** "If the league phase ended now": each play-off section's places with the round-of-16 places its winners meet, and
 * the team at each place. Empty once a real play-off tie exists (the section then shows the ties). */
export function ifEndedNow(table: UclTable, b: Bracket): { id: string; seeded: [string, string]; unseeded: [string, string]; r16: [string, string]; places: { seeded: [number, number]; unseeded: [number, number]; r16: [number, number] } }[] {
  if (table.complete || b.sections.some((s) => s.ties.length)) return [];
  const at = (n: number) => table.rows[n - 1]!.team;
  const two = (p: [number, number]): [string, string] => [at(p[0]), at(p[1])];
  return b.sections.map((s) => {
    const r16 = b.r16.find((g) => g.letter === s.r16)!.seeded;
    return { id: s.id, seeded: two(s.seeded), unseeded: two(s.unseeded), r16: two(r16), places: { seeded: s.seeded, unseeded: s.unseeded, r16 } };
  });
}

export function UclKnockout({ table, today, spec = UCL_SPEC }: { table: UclTable; today: string; spec?: LpSpec }) {
  const dates = spec.koDates;
  // a draw date the sources didn't confirm is left out
  const drawOn = (d?: string) => (d ? <span className="fk-muted">draw {DATE(d)}</span> : null);
  const { model } = useFooty();
  const place = new Map(table.rows.map((r, i) => [r.team, i + 1]));
  const pos = (team: string) => place.get(team) ?? 99;
  const b = uclBracketOf(table, model.snap.matches, spec.pairs);
  const now = new Map(ifEndedNow(table, b).map((s) => [s.id, s]));
  const at = (n: number) => model.team(table.rows[n - 1]!.team).abbr;
  const pair = (p: [number, number]) => `${at(p[0])} / ${at(p[1])}`;
  const abbrs = (p: [string, string]) => `${model.team(p[0]).abbr} / ${model.team(p[1]).abbr}`;
  const pairText = (p: [number, number]) => `${ord(p[0])}/${ord(p[1])}`;
  const projecting = !table.complete;
  const halves = b.halves;
  const t = (x: Tie) => <TieCard key={`${x.a}-${x.b}`} t={x} pos={pos} today={today} />;
  return (
    <section className="fk-ko" data-testid="ucl-knockout">
      <h3>Knockout phase {projecting && <span className="fk-muted">· if the league phase ended now</span>}</h3>
      <div className="fk-ko-grid">
        <div className="fk-ko-col">
          <div className="fk-ko-col-title">Play-offs {drawOn(dates.playoffDraw)}</div>
          {b.sections.map((s) => (
            <div key={s.id} className="fk-ko-group">
              <div className="fk-ko-group-title">{s.id} · {pairText(s.seeded)} v {pairText(s.unseeded)} → {s.r16}</div>
              {s.ties.length || !now.get(s.id) ? s.ties.map(t) : <Projected title="2 ties, drawn" holders={`${abbrs(now.get(s.id)!.seeded)} v ${abbrs(now.get(s.id)!.unseeded)}`} />}
            </div>
          ))}
        </div>
        <div className="fk-ko-col">
          <div className="fk-ko-col-title">Round of 16 {drawOn(dates.r16Draw)}</div>
          {halves
            ? halves.map((h, i) => <div key={i} className="fk-ko-group"><div className="fk-ko-group-title">Half {i + 1}</div>{h.r16.map(t)}</div>)
            : b.r16.map((g) => (
              <div key={g.letter} className="fk-ko-group">
                <div className="fk-ko-group-title">{g.letter} · {pairText(g.seeded)} v winners of {g.from}</div>
                {g.ties.length ? g.ties.map(t) : <Projected title="one in each half" holders={`${pair(g.seeded)} v winners of ${g.from}`} />}
              </div>
            ))}
        </div>
        <div className="fk-ko-col">
          <div className="fk-ko-col-title">Quarter-finals</div>
          {halves
            ? halves.map((h, i) => <div key={i} className="fk-ko-group"><div className="fk-ko-group-title">Half {i + 1}</div>{h.qf.map(t)}</div>)
            : b.qf.length ? b.qf.map((q) => <div key={`${q.tie.a}`} className="fk-ko-group"><div className="fk-ko-group-title">{q.kind ? `${q.kind[0]} v ${q.kind[1]}` : ''}</div>{t(q.tie)}</div>)
              : <Projected title="A v D and B v C, in each half" note="1st and 2nd are in different halves" />}
        </div>
        <div className="fk-ko-col">
          <div className="fk-ko-col-title">Semi-finals</div>
          {b.sf.length ? b.sf.map(t) : <Projected title="The winners of each half's quarter-finals" />}
        </div>
        <div className="fk-ko-col">
          <div className="fk-ko-col-title">Final</div>
          {b.final ? t(b.final) : <Projected title={DATE(dates.final.day)} note={dates.final.venue} />}
        </div>
      </div>
    </section>
  );
}
