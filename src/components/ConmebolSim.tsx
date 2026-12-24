// FK-112: the Libertadores / Sudamericana simulator, qualifying rounds through the groups (logic:
// src/data/conmebolSim.ts). Every result is a click (1-0 → 1-1 → 0-1 → empty); the ties, the group tables and the
// knockout places they lead to move at once. Kept in fk:whatif:v1 under `<cup>@groups`, with saved scenarios. The
// Sudamericana reads the Libertadores simulator's picks for the 4 teams that drop in and the Libertadores 3rd places.

import { useMemo, useState, type ReactNode } from 'react';
import { cupsOf, type CupConfig } from '../../config/conmebol';
import { clearAll, clickLeg, editionOf, groupPlace, h2hExample, isSlot, qgComp, qgInput, resetLeg, simulateQg, tieExample, type QgExt, type QgLeg, type QgTie, type QgView } from '../data/conmebolSim';
import { isPlayed, shortDay } from '../data/model';
import { currentYear } from '../data/edition';
import { EMPTY, readStore, setWinner, WHATIF_KEY, writeStore, type Sim, type Store } from '../data/whatif';
import { TeamLogo } from './Bits';
import { useFooty } from './ctx';
import { Scenarios } from './WhatIfScenarios';
import './conmebolSim.css';

function load(): string | null {
  try { return localStorage.getItem(WHATIF_KEY); } catch { return null; }
}
function save(store: Store, comp: string) {
  try {
    const text = writeStore(store, comp, load());
    if (text === null) localStorage.removeItem(WHATIF_KEY); else localStorage.setItem(WHATIF_KEY, text);
  } catch { /* storage blocked: the picks last for the visit */ }
}

const ROUND_WORDS = ['Round 1', 'Round 2', 'Round 3'];

function Name({ id, view, abbr }: { id: string; view: QgView; abbr?: boolean }) {
  const { model } = useFooty();
  if (isSlot(id)) return <span className="fk-qg-slot" title={view.label(id)}>{abbr ? '?' : view.label(id)}</span>;
  const t = model.team(id);
  return <span className="fk-qg-name" title={t.name}>{!abbr && <TeamLogo id={id} size={16} />}{abbr ? t.abbr : t.short}</span>;
}

function Leg({ l, view, change }: { l: QgLeg; view: QgView; change: (f: (s: Sim) => Sim) => void }) {
  const { model } = useFooty();
  const real = l.m.hs !== undefined && l.m.st === 'post' ? `${model.team(l.m.h).short} ${l.m.hs}-${l.m.as} ${model.team(l.m.a).short}` : 'not played';
  return (
    <span className={`fk-qg-leg${l.touched || !l.asReal ? ' fk-qg-changed' : ''}`}>
      <button type="button" className="fk-qg-legbtn" data-testid="qg-leg" data-id={l.m.id} data-h={l.h} data-a={l.a} onClick={() => change((s) => clickLeg(s, l))}
        title={`Click to change: 1-0 → 1-1 → 0-1 → empty\nReal result: ${real}`}>
        <Name id={l.h} view={view} abbr /> <b data-testid="qg-score">{l.score ? `${l.score.h}-${l.score.a}` : '–'}</b> <Name id={l.a} view={view} abbr />
      </button>
      {l.touched && <button type="button" className="fk-qg-reset" data-testid="qg-leg-reset" title="Back to this game's real result" aria-label="Back to the real result" onClick={() => change((s) => resetLeg(s, l))}>↺</button>}
    </span>
  );
}

function TieCard({ t, view, change }: { t: QgTie; view: QgView; change: (f: (s: Sim) => Sim) => void }) {
  const side = (team: string, goals?: number, pens?: number) => (
    <div className={`fk-qg-side${t.winner === team ? ' fk-qg-win' : t.winner ? ' fk-qg-lose' : ''}`} data-testid="qg-side">
      <Name id={team} view={view} />
      <span className="fk-qg-agg">{goals ?? ''}{pens !== undefined ? <small> ({pens})</small> : null}</span>
    </div>
  );
  return (
    <div className="fk-qg-tie" data-testid="qg-tie" data-key={t.key} data-winner={t.winner && !isSlot(t.winner) ? t.winner : undefined}>
      {side(t.a, t.goalsA, t.pens === 'real' ? t.pensA : undefined)}
      {side(t.b, t.goalsB, t.pens === 'real' ? t.pensB : undefined)}
      <div className="fk-qg-legs">{t.legs.map((l) => <Leg key={l.m.id} l={l} view={view} change={change} />)}</div>
      {t.pens === 'real' && <div className="fk-qg-note">Level: won on penalties</div>}
      {(t.pens === 'needed' || t.pens === 'pick') && (
        <div className="fk-qg-pens" data-testid="qg-pens">
          <span className="fk-qg-note">Level! Who wins the penalties?</span>
          {[t.a, t.b].map((x) => (
            <button key={x} type="button" className={`fk-btn${t.winner === x ? ' fk-btn-on' : ''}`} aria-pressed={t.winner === x} data-testid="qg-pens-pick"
              onClick={() => change((s) => setWinner(s, t.key, t.winner === x ? undefined : x))}><Name id={x} view={view} abbr /></button>
          ))}
        </div>
      )}
    </div>
  );
}

function Group({ g, cfg, view, change }: { g: QgView['groups'][number]; cfg: CupConfig; view: QgView; change: (f: (s: Sim) => Sim) => void }) {
  return (
    <div className="fk-qg-group" data-testid="qg-group" data-group={g.name}>
      <table className="fk-table fk-ucl-table">
        <caption>{g.name}{!g.complete && <span className="fk-muted"> · not finished</span>}</caption>
        <thead><tr><th title="Place">#</th><th className="fk-tl">Team</th><th title="Games played">P</th><th title="Goal difference: goals scored minus goals let in">GD</th><th title="Points">Pts</th></tr></thead>
        <tbody>
          {g.rows.map((r, i) => {
            const z = cfg.groupZones.find((x) => x.place === i + 1);
            return (
              <tr key={r.team} className={z ? `fk-lz-${z.kind}` : ''} data-testid="qg-row" data-team={r.team} title={z?.label}>
                <td className="fk-rank">{r.rank}{r.level && <span className="fk-ucl-eq" title="Level on every rule FootyKit can check">=</span>}</td>
                <td className="fk-tl"><Name id={r.team} view={view} /></td>
                <td>{r.p}</td><td>{r.gf - r.ga > 0 ? '+' : ''}{r.gf - r.ga}</td><td className="fk-pts" data-testid="qg-pts">{r.pts}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="fk-qg-glegs">{g.legs.map((l) => <Leg key={l.m.id} l={l} view={view} change={change} />)}</div>
    </div>
  );
}

function Places({ view, extra }: { view: QgView; extra?: ReactNode }) {
  return (
    <aside className="fk-qg-places" data-testid="qg-places">
      <h3>Where they go next</h3>
      {view.places.map((p) => (
        <section key={p.label} className={`fk-qg-place fk-lz-${p.kind}`} data-testid="qg-place" data-label={p.label}>
          <h4>{p.label}</h4>
          <ul>{p.teams.map((t) => (
            <li key={`${t.group}-${t.place}`} className={t.settled ? '' : 'fk-muted'} data-team={t.team} title={t.settled ? `${t.group}, ${t.place === 1 ? '1st' : t.place === 2 ? '2nd' : '3rd'}` : `${t.group} is not finished: this is the place now`}>
              <span className="fk-qg-gl">{t.group.replace('Group ', '')}{t.place}</span> <Name id={t.team} view={view} />{!t.settled && ' ?'}
            </li>
          ))}</ul>
        </section>
      ))}
      {extra}
    </aside>
  );
}

export default function ConmebolSim({ cfg }: { cfg: CupConfig }) {
  const { model } = useFooty();
  const comp = qgComp(cfg.slug);
  const [store, setStore] = useState<Store>(() => readStore(load(), comp));
  const input = useMemo(() => qgInput(model.snap, cfg), [model, cfg]);
  // the Sudamericana: the Libertadores simulator decides who drops in and who the 3rd places are
  const edition = currentYear(cfg.slug, model.snap);
  const libCfg = useMemo(() => cupsOf(edition).find((c) => c.qualLosersTo === cfg.slug), [edition, cfg.slug]);
  const lib = useMemo(() => {
    if (!libCfg) return undefined;
    const v = simulateQg(qgInput(model.snap, libCfg), readStore(load(), qgComp(libCfg.slug)).current);
    return { view: v, ext: { drop: v.drop, label: v.label } as QgExt };
  }, [model, libCfg]);
  const view = useMemo(() => simulateQg(input, store.current, lib?.ext), [input, store, lib]);
  const set = (next: Store) => { setStore(next); save(next, comp); };
  const change = (f: (s: Sim) => Sim) => set({ ...store, current: f(store.current) });
  const short = (id: string) => model.team(id).short;
  const year = editionOf(input);
  const name = model.comp(cfg.slug).name;
  const tieEx = useMemo(() => tieExample(input, short), [input]); // eslint-disable-line react-hooks/exhaustive-deps
  const h2hEx = useMemo(() => h2hExample(simulateQg(input, EMPTY, lib?.ext), short), [input, lib]); // eslint-disable-line react-hooks/exhaustive-deps
  const placeOf = useMemo(() => (sim: Sim, team: string) => groupPlace(simulateQg(input, sim, lib?.ext), team), [input, lib]);
  const isReal = !store.current.blank && !Object.keys(store.current.picks).length && !store.current.none && !store.current.winners;
  // FK-143: an edition still being played (or not started) says so
  const played = input.matches.filter(isPlayed).length;
  const libThirds = lib?.view.places.find((p) => p.kind === 'sula');

  return (
    <section className="fk-qg" data-testid="qg-sim" data-cup={cfg.slug}>
      <div className="fk-qg-top">
        <p className="fk-qg-edition" data-testid="qg-edition">
          This is the {year} {name}. {played === input.matches.length
            ? 'Every game of it has been played already: FootyKit uses it to try the simulator. The real results are filled in. Click a score to change it, and watch the tables and the places move.'
            : `${played ? 'The games played so far are filled in.' : 'No game has been played yet.'} Click a score to say how a game ends.${view.groups.length ? ' Watch the tables and the places move.' : ''}`}
        </p>
        <div className="fk-qg-bar">
          <span className="fk-muted" data-testid="qg-count">{view.filled} of {view.total} games have a result</span>
          <button type="button" className="fk-btn" data-testid="qg-clear" disabled={view.filled === 0} onClick={() => change(() => clearAll())} title="Take every result away, so every round and group can be played again by hand">Clear every result</button>
          <button type="button" className="fk-btn" data-testid="qg-real" disabled={isReal} onClick={() => change(() => EMPTY)} title="Put every real result back">Back to the real results</button>
        </div>
        <Scenarios store={store} placeOf={placeOf} onStore={set} onLoad={(n, sim) => set({ ...store, current: sim, active: n })} />
        {lib && <p className="fk-muted fk-qg-from">The 4 teams that came down from the Libertadores, and the Libertadores 3rd places, come from your Libertadores simulator.</p>}
      </div>

      <h3>Before the groups</h3>
      {view.rounds.map((r, i) => (
        <div key={r.round} className="fk-qg-round" data-testid="qg-round" data-round={r.round}>
          <div className="fk-ko-col-title">{view.rounds.length > 1 ? ROUND_WORDS[i] ?? r.round : 'Round 1'} <span className="fk-muted">{r.ties.length === 0 ? 'the games are not known yet' : `${r.ties.length} ${r.oneLeg ? 'games, one each' : 'ties, two games each'}`}</span></div>
          <div className="fk-qg-ties">{r.ties.map((t) => <TieCard key={t.key} t={t} view={view} change={change} />)}</div>
        </div>
      ))}

      <h3>Groups</h3>
      {!view.groups.length && <p className="fk-empty" data-testid="qg-no-groups">{cfg.groupDraw ? `The groups are not drawn yet. The draw is on ${shortDay(cfg.groupDraw)} ${cfg.groupDraw.slice(0, 4)}.` : 'The groups are not known yet.'} You can play them here after that.</p>}
      {view.groups.length > 0 && <div className="fk-qg-main">
        <div className="fk-qg-groups">{view.groups.map((g) => <Group key={g.name} g={g} cfg={cfg} view={view} change={change} />)}</div>
        <Places view={view} extra={libThirds && (
          <section className="fk-qg-place fk-lz-sula" data-testid="qg-lib-thirds">
            <h4>Their play-off opponents: Libertadores 3rd places</h4>
            <ul>{libThirds.teams.map((t) => <li key={t.group} className={t.settled ? '' : 'fk-muted'}><span className="fk-qg-gl">{t.group.replace('Group ', '')}3</span> <Name id={t.team} view={lib!.view} /></li>)}</ul>
          </section>
        )} />
      </div>}

      <div className="fk-ucl-rules fk-qg-rules" data-testid="qg-rules">
        <section>
          <h3>Before the groups: the rules</h3>
          <ul>{cfg.plain.qualifying.map((x) => <li key={x}>{x}</li>)}</ul>
          {tieEx && <><p><b>Example from {year}:</b></p><ul data-testid="qg-tie-example">{tieEx.map((x) => <li key={x}>{x}</li>)}</ul></>}
        </section>
        <section>
          <h3>The groups: who goes higher</h3>
          <ul>{cfg.plain.groups.slice(0, 2).map((x) => <li key={x}>{x}</li>)}</ul>
          <ol>{cfg.plain.groups.slice(2).map((x) => <li key={x}>{x}</li>)}</ol>
          {cfg.notKnown && <p data-testid="qg-rules-unknown">FootyKit does not know the {year} rule for teams with the same points yet.{view.groups.length ? ' Until then the tables here use an older one: the games between those teams count first.' : ''}</p>}
          {h2hEx && <><p><b>Example from {year}:</b></p><ul data-testid="qg-h2h-example">{h2hEx.map((x) => <li key={x}>{x}</li>)}</ul></>}
        </section>
        <section>
          <h3>Where each place goes</h3>
          <ul>{cfg.plain.places.map((x) => <li key={x}>{x}</li>)}</ul>
          {cfg.notKnown && <p>FootyKit does not know yet what the other places get in {year}.</p>}
          <p>A team that goes through in place of the real one starts its group games with no results: it didn't play them.</p>
          <p className="fk-ucl-src">Sources: {cfg.sources.map((s) => <a key={s} href={s} target="_blank" rel="noopener noreferrer" style={{ marginRight: 8 }}>{decodeURIComponent(s.split('/').pop()!).replace(/_/g, ' ')}</a>)}</p>
        </section>
      </div>
    </section>
  );
}

