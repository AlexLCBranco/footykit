// The Champions League what-if simulator (PLAN.md Phase 5, Decisions log 2026-11-15): the league-phase matches left
// to play (Pending first), the table rebuilt on every pick, and the knockout places it leads to, in three columns on
// one screen. Speed is the point: a click cycles a result, 1 / X / 2 set it and move on, bulk fills, locks, undo.
// The logic is src/data/whatif.ts; the table is the UCL page's own engine (uclTable). Its own chunk.
// FK-136 / FK-137: the Europa and Conference Leagues' simulator too (`comp`; picks kept under that competition). They
// share the Champions League's knockout pairs (config/uefaLeaguePhase.ts), so the knockout picks are the same code.

import { useCallback, useMemo, useState } from 'react';
import { lpSpec } from '../data/lpComps';
import { shortDay } from '../data/model';
import type { Match } from '../data/snapshot';
import { leaguePhaseMatches, phaseFromData, UCL, uclTable, zoneOf } from '../data/ucl';
import { blocks, meets, setPick, simMatches, toggleLock, toPlay, type Sim } from '../data/whatif';
import { useFooty } from './ctx';
import { GroupNav, HELP, ResetGroup, ord, Row, signed, Tools, useFitHeight, useGroupNav, useRowFocus, useWhatIf, type NavGroup } from './WhatIfParts';
import { TeamLogo } from './Bits';
import { Scenarios } from './WhatIfScenarios';
import './ucl.css';
import './whatif.css';
import { SplitTable } from './SplitTable';
import { UclKoBracket } from './UclKoSim';
import type { KoSim } from '../data/uclKoSim';

export default function WhatIfPage({ comp = UCL, today }: { comp?: string; today: string }) {
  const { model } = useFooty();
  const spec = lpSpec(comp);
  const UCL_PLAYOFF_PAIRS = spec.pairs, UCL_ZONES = spec.zones;
  const names = useCallback((id: string) => model.team(id).name, [model]);
  const phase = useMemo(() => phaseFromData(model.snap, comp), [model, comp]);
  const lp = useMemo(() => leaguePhaseMatches(model.snap, phase), [model, phase]);
  const real = useMemo(() => uclTable(model.snap, names, phase), [model, names, phase]);
  const { sim, hist, setHist, change, setMeta, store, onLoad } = useWhatIf(comp, lp);
  // favourites: the better pot (the Champions League), else the higher place in the real table now
  const realPlace = useMemo(() => new Map(real.rows.map((r, i) => [r.team, i + 1])), [real]);
  const potOf = useCallback((t: string) => (spec.pots ? phase.pots.get(t) : realPlace.get(t)), [spec, phase, realPlace]);
  const [team, setTeam] = useState<string>();
  const [hoverMatch, setHoverMatch] = useState<Match>();

  const table = useMemo(() => uclTable({ matches: simMatches(lp, sim), teams: model.snap.teams }, names, phase), [lp, sim, model, names, phase]);
  const realPos = useMemo(() => new Map(real.rows.map((r, i) => [r.team, i + 1])), [real]);
  const pos = useMemo(() => new Map(table.rows.map((r, i) => [r.team, i + 1])), [table]);
  const at = (p: number) => table.rows[p - 1]!.team;

  const left = useMemo(() => toPlay(lp, today, model.dayOf), [lp, today, model]);
  const mine = (m: Match) => !team || m.h === team || m.a === team;
  const pending = left.pending.filter(mine);
  const matchdays = left.matchdays.map((g) => ({ ...g, matches: g.matches.filter(mine) })).filter((g) => g.matches.length);
  const shown = [...pending, ...matchdays.flatMap((g) => g.matches)];
  const all = [...left.pending, ...left.matchdays.flatMap((g) => g.matches)];
  const picked = all.filter((m) => sim.picks[m.id]).length;
  const groups: NavGroup[] = matchdays.map((g) => ({
    key: String(g.n).padStart(2, '0'), matches: g.matches,
    title: <>Matchday {g.n} <span className="fk-muted">· {[...new Set(g.matches.map((m) => shortDay(model.dayOf(m))))].join(', ')}</span></>,
  }));
  const nav = useGroupNav(groups);
  const onScreen = [...pending, ...(nav.group?.matches ?? [])];

  const { focusFrom, rowRef } = useRowFocus(onScreen);
  const { root, height } = useFitHeight();

  const focus = team ?? hoverMatch?.h;
  const focusPos = focus ? pos.get(focus) : undefined;
  const path = focusPos ? meets(focusPos, UCL_PLAYOFF_PAIRS) : undefined;
  const mark = (p: number) => {
    if (!focusPos) return '';
    if (p === focusPos) return ' fk-wi-self';
    if (path?.otherHalf === p) return ' fk-wi-other-half';
    if (path?.playoff.includes(p) || path?.r16.includes(p)) return ' fk-wi-meets';
    return '';
  };
  const hoverTeams = hoverMatch ? new Set([hoverMatch.h, hoverMatch.a]) : undefined;
  const levelText = table.complete ? 'level on criteria 1–8: decided by cards or club coefficient (not in the data)' : 'level on criteria 1–5 (6–8 apply once every match has a result)';

  const rowOf = (m: Match) => (
    <Row key={m.id} m={m} pick={sim.picks[m.id]} locked={!!sim.locked[m.id]} teamTip={(id) => (spec.pots ? `${model.team(id).name} · pot ${potOf(id)}` : model.team(id).name)}
      rowRef={rowRef(m.id)}
      onSet={(s, move) => { change((x) => setPick(x, m.id, s)); if (move) focusFrom(m.id, 1); }}
      onLock={() => change((x) => toggleLock(x, m.id))}
      onMove={(d) => focusFrom(m.id, d)} onHover={setHoverMatch} />
  );
  const chip = (p: number) => (
    <span className={`fk-wi-chip${mark(p)}`} title={`${ord(p)} now: ${model.team(at(p)).name}`} data-testid="wi-slot">
      <span className="fk-wi-chip-pos">{p}</span>{model.team(at(p)).abbr}
    </span>
  );
  const placeOf = useCallback((s: Sim, t: string) => uclTable({ matches: simMatches(lp, s), teams: model.snap.teams }, names, phase).rows.findIndex((r) => r.team === t) + 1, [lp, model, names, phase]);
  // FK-56: the knockouts from the table as it stands now (results left to play ignored): the real table's order, frozen
  const startKo = () => change((x) => ({ ...x, ko: { order: real.rows.map((r) => r.team) } }));
  const stopKo = () => change(({ ko: _, ...x }) => x);
  const changeKo = (f: (k: KoSim) => KoSim) => change((x) => (x.ko ? { ...x, ko: f(x.ko) } : x));
  const teams = [...real.rows].sort((x, y) => names(x.team).localeCompare(names(y.team)));

  return (
    <div className="fk-ucl fk-wi" data-testid="whatif-page" data-no-marquee>
      <div className="fk-wi-head">
        <h2>Simulator <span className="fk-muted">· {comp === UCL ? 'league phase' : `${model.comp(comp).name} league phase`}</span></h2>
        <span className="fk-muted" data-testid="wi-count">{picked} of {all.length} picked</span>
        <select className="fk-wi-team" value={team ?? ''} onChange={(e) => setTeam(e.target.value || undefined)} aria-label="Show one team's matches" data-testid="wi-team">
          <option value="">All teams</option>
          {teams.map((r) => <option key={r.team} value={r.team}>{model.team(r.team).name}</option>)}
        </select>
        <Tools shown={shown} team={team} rank={potOf} hist={hist} change={change} setHist={setHist}
          favTip={spec.pots ? 'the better pot wins 1-0 (UEFA coefficient order); same pot → home win' : 'the team higher in the real table now wins 1-0'} />
        <span className="fk-muted fk-wi-help">{HELP}</span>
      </div>
      <Scenarios store={store} team={team} placeOf={placeOf}
        onStore={(s) => setMeta({ saved: s.saved, active: s.active })} onLoad={onLoad} />
      <div className={`fk-wi-cols${sim.ko ? " fk-wi-ko" : ""}`} ref={root} style={{ minHeight: height, ["--fk-wi-h" as string]: height ? `${height}px` : undefined }}>
        {/* FK-56: with the knockouts on, the bracket takes the matches column too (the league phase is frozen) */}
        {!sim.ko && <section className="fk-wi-col fk-wi-list" aria-label="Matches left to play">
          <div className="fk-wi-pending" data-testid="wi-pending">
            <div className="fk-wi-group-title">Pending <span className="fk-muted">· postponed or past without a result</span></div>
            {pending.length ? pending.map(rowOf) : <div className="fk-muted fk-wi-none">none</div>}
          </div>
          <div className="fk-wi-scroll">
            {nav.group && (
              <div className="fk-wi-group" data-testid="wi-group">
                <GroupNav nav={nav} unit="matchday"><ResetGroup matches={nav.group.matches} sim={sim} change={change} unit="matchday" /></GroupNav>
                {nav.group.matches.map(rowOf)}
              </div>
            )}
            {!shown.length && <div className="fk-muted fk-wi-none">Nothing left to play.</div>}
          </div>
        </section>}
        <section className="fk-wi-col fk-wi-table-col" aria-label="Table">
          <div className="fk-wi-group-title">{table.complete ? 'Final table' : `Table · ${all.length - picked} matches still empty`} <span className="fk-muted">· ▲▼ against the real table</span></div>
          <SplitTable className="fk-table fk-ucl-table fk-wi-table" bound="parent" testId="wi-split" head={<tr><th>#</th><th /><th className="fk-tl">Team</th><th title="Points">Pts</th><th>P</th><th>GD</th></tr>} rows={table.rows.map((r, i) => {
                const p = i + 1;
                const zone = zoneOf(p, UCL_ZONES);
                const move = realPos.get(r.team)! - p;
                const cls = `fk-zone-${zone.id}${zone.to === p ? ' fk-zone-end' : ''}${r.team === team ? ' fk-wi-me' : ''}${hoverTeams?.has(r.team) ? ' fk-ucl-hover' : ''}${mark(p)}`;
                return (
                  <tr key={r.team} className={cls} data-testid="wi-row" data-team={model.team(r.team).abbr} title={r.level ? `Shared place: ${levelText}` : undefined}>
                    <td className="fk-rank">{r.rank}{r.level && <span className="fk-ucl-eq">=</span>}</td>
                    <td className={`fk-wi-move${move > 0 ? ' fk-wi-up' : move < 0 ? ' fk-wi-down' : ''}`} title={`Real table: ${ord(realPos.get(r.team)!)}`}>{move > 0 ? `▲${move}` : move < 0 ? `▼${-move}` : ''}</td>
                    <td className="fk-tl fk-ucl-team">
                      <button type="button" className="fk-wi-teambtn" title={`${model.team(r.team).name}${r.pot ? ` · pot ${r.pot}` : ''}\n${team === r.team ? 'Show every team\'s matches' : `Show ${model.team(r.team).short}'s matches only`}`} onClick={() => setTeam(team === r.team ? undefined : r.team)}>
                        <TeamLogo id={r.team} size={16} /> {model.team(r.team).short}
                      </button>
                    </td>
                    <td className="fk-pts" data-testid="pts">{r.pts}</td><td>{r.p}</td><td>{signed(r.gd)}</td>
                  </tr>
                );
              })} />
          <div className="fk-ucl-key fk-wi-key">{UCL_ZONES.map((z) => <span key={z.id} className={`fk-ucl-zone-key fk-zone-${z.id}`}>{z.from}–{z.to}</span>)}</div>
        </section>
        {sim.ko ? (
        <section className="fk-wi-col fk-wi-bracket" aria-label="Knockouts" data-testid="wi-bracket">
          <UclKoBracket ko={sim.ko} change={changeKo} onRestart={startKo} onStop={stopKo} />
        </section>
        ) : (
        <section className="fk-wi-col fk-wi-bracket" aria-label="Knockout places" data-testid="wi-bracket">
          <div className="fk-wi-group-title">Knockout places <span className="fk-muted">· {table.complete ? 'from this table' : 'if it ended here'}</span></div>
          <button type="button" className="fk-btn fk-ko-sim-start" onClick={startKo} data-testid="wi-ko-start" title="Fill the play-offs and the round of 16 from the table as it stands now (results left to play ignored), then pick each tie's winner">Start knockouts from current standings</button>
          {focus && focusPos && (
            <p className="fk-wi-path" data-testid="wi-path">
              <b>{model.team(focus).short}</b> {ord(focusPos)}
              {path && path.r16.length ? <>
                {path.playoff.length ? <> · play-off v <b>{path.playoff.map((p) => model.team(at(p)).abbr).join(' / ')}</b></> : null}
                {' · '}R16 v <b>{path.r16.map((p) => model.team(at(p)).abbr).join(' / ')}</b>
                {' · '}<span className="fk-wi-other-txt">other half: {model.team(at(path.otherHalf!)).abbr}</span> (meets it only in the final)
              </> : ' · out'}
            </p>
          )}
          {blocks(UCL_PLAYOFF_PAIRS).map((b) => (
            <div key={b.letter} className="fk-wi-block" data-testid="wi-block">
              <div className="fk-wi-block-title">{b.letter} · round of 16</div>
              <div className="fk-wi-halves" title="One in each half (which half is drawn): they can only meet in the final">
                {chip(b.r16[0])}<span className="fk-wi-split" aria-label="opposite halves">⇅</span>{chip(b.r16[1])}
              </div>
              <div className="fk-wi-vs">v the winners of play-off {b.section}</div>
              <div className="fk-wi-po">
                <span className="fk-wi-halves" title="Seeded pair: one in each tie, so one in each half">{chip(b.seeded[0])}<span className="fk-wi-split">⇅</span>{chip(b.seeded[1])}</span>
                <span className="fk-muted">v</span>
                <span className="fk-wi-halves" title="Unseeded pair: one in each tie, so one in each half">{chip(b.unseeded[0])}<span className="fk-wi-split">⇅</span>{chip(b.unseeded[1])}</span>
              </div>
            </div>
          ))}
          <p className="fk-muted fk-wi-note">⇅ = the two go to opposite halves (each half has one tie of each letter; which half is drawn). Quarter-finals: A v D and B v C in each half. Pick a team (table or filter) or hover a match to see its path: <span className="fk-wi-meets-key">can meet</span> <span className="fk-wi-other-key">other half</span>.</p>
        </section>
        )}
      </div>
    </div>
  );
}
