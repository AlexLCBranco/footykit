// A league's table page (PLAN.md Phase 4): the table rebuilt with the league's ties-on-points rules
// (src/data/leagueTable.ts), each row's last 5 results and next 3 matches as squares, zones by meaning (hatched where
// only some outcomes give the place), the rules and sources under it. The Brasileirão also lists the finals that can
// still open Libertadores places. Its own chunk, like the UCL page.

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { BRA_CONTINENTAL, BRA_CUP, BRA_RULES_YEAR, BRA_TIEBREAK_SOURCE, LEAGUES, type LeagueZone } from '../../config/leagues';
import type { LeagueSlug } from '../../config/season';
import { braRowZones, finalOf, type Finals, type RowZone } from '../data/braPlaces';
import { currentYear, currentEdition } from '../data/edition';
import { leagueTable } from '../data/leagueTable';
import { notStarted, opponentPlaces } from '../data/position';
import { leagueMatchdays, movesAfter, tableAfter, type Move } from '../data/matchdays';
import { ordinal } from '../data/tags';
import { dayLabel, isPlayed, kickoffTime, shortDay } from '../data/model';
import { matchUrl, type Match } from '../data/snapshot';
import { TeamLink } from './Bits';
import { HaMark } from './HaMark';
import { SquarePlace } from './SquarePlace';
import { haWords } from '../data/homeAway';
import { StakeTagsNow } from './Stakes';
import { useFooty } from './ctx';
import { FotmobCompLine } from './FotmobLink';
import './ucl.css';
import { SplitTable } from './SplitTable';
import { countedMatches, LEAGUE_SETS, rankedBy, resultOf, setOfRank, setRecords, splitGames, topHalf, type LeagueSet, type RankBy, type Rec, type ResKey, type SplitKey } from '../data/leagueSplits';
import { useHoverPopup } from './hoverPopup';
import { useLvMark } from './markCtx';
import { rowMarked } from '../data/compContext';
import { LeagueLeaders } from './LeagueLeaders';
import { PickedBox, PickedCount, useLitRows, type LitProps } from './PickedTeams';

/** FK-81: the attribute a record cell carries: "<team>:<which games>:<which result>". */
const GAMES_ATTR = 'data-lt-games';
const REC_TIP = 'Hover to see these games, click to keep the list open';

const GROUP_WORDS: Record<SplitKey, string> = { all: 'league games', home: 'home games', away: 'away games', top: 'games against the top half', bottom: 'games against the bottom half' };
const RES_WORDS: Record<ResKey, string> = { p: '', w: 'won', d: 'drawn', l: 'lost' };

/** FK-81 (calendarkit CK-18): the games behind a record, one line each (date, opponent, result), each a Google link. */
function RecordGames({ team, games, group, res }: { team: string; games: Match[]; group: SplitKey; res: ResKey }) {
  const { model } = useFooty();
  const t = model.team(team);
  return (
    <>
      <div className="fk-pop-head fk-lt-games-head" data-testid="lt-games-title">
        {t.short.trim()} · {GROUP_WORDS[group]}{res !== 'p' ? ` they ${RES_WORDS[res]}` : ''} · {games.length}
      </div>
      {games.length ? (
        <ul className="fk-lt-games" data-testid="lt-games">
          {games.map((m) => {
            const home = m.h === team;
            const r = resultOf(team, m);
            const gf = home ? m.hs! : m.as!, ga = home ? m.as! : m.hs!;
            return (
              <li key={m.id}>
                <a className="fk-lt-g" href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" title="Search the match on Google" data-testid="lt-game" data-home={home || undefined} data-match={m.id}>
                  <span className="fk-lt-g-date">{shortDay(model.dayOf(m))}</span>
                  <span className="fk-lt-g-opp">{home ? 'vs' : '@'} {model.team(home ? m.a : m.h).abbr}</span>
                  <span className={`fk-lt-g-res fk-lt-g-${r}`}>{r.toUpperCase()} {gf}-{ga}</span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : <p className="fk-muted">No games here yet.</p>}
    </>
  );
}

/** A number that lists its games on hover (a click pins the list). */
function RecNum({ team, group, res, children, title }: { team: string; group: SplitKey; res: ResKey; children: ReactNode; title?: string }) {
  return <span className="fk-lt-rec" {...{ [GAMES_ATTR]: `${team}:${group}:${res}` }} tabIndex={0} role="button" title={title ?? REC_TIP} data-testid="lt-rec" data-group={group} data-res={res}>{children}</span>;
}

/** A record's seven cells (P W D L GF GA Pts), the first of them starting a group. */
function RecCells({ team, group, r }: { team: string; group: SplitKey; r: Rec }) {
  return (
    <>
      <td className="fk-lt-gstart"><RecNum team={team} group={group} res="p">{r.p}</RecNum></td>
      <td><RecNum team={team} group={group} res="w">{r.w}</RecNum></td>
      <td><RecNum team={team} group={group} res="d">{r.d}</RecNum></td>
      <td><RecNum team={team} group={group} res="l">{r.l}</RecNum></td>
      <td>{r.gf}</td><td>{r.ga}</td>
      <td className="fk-pts"><RecNum team={team} group={group} res="p">{r.pts}</RecNum></td>
    </>
  );
}
const REC_HEAD = (start: boolean) => <><th className={start ? 'fk-lt-gstart' : undefined} title="Played">P</th><th title="Won">W</th><th title="Drawn">D</th><th title="Lost">L</th><th title="Goals scored">GF</th><th title="Goals let in">GA</th><th title="Points">Pts</th></>;

/** FK-141: how long a click waits to see if it is the first half of a double click (about a quarter of a second) */
export const DOUBLE_CLICK_WAIT = 250;

/** FK-141: `schedule` (the league table's squares): one click opens the row team's schedule page in the app, a double
 * click the Google search in a new tab. Ctrl / middle click still open the link. A team with no schedule page in the
 * app (not followed) keeps one click = Google. FK-151: `place` = the opponent's place in the table on show, after its code. */
export function Square({ m, team, today, schedule, place }: { m: Match; team: string; today: string; schedule?: boolean; place?: number }) {
  const { model, timeZone, onTeam, teamHref, noteMark } = useFooty();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const sched = schedule && model.followed.has(team) && (onTeam || teamHref) ? model.team(team).short.trim() : undefined;
  const openSchedule = () => (onTeam ? onTeam(team, today) : window.location.assign(teamHref!(team, today)));
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!sched || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    clearTimeout(timer.current);
    if (e.detail === 0) openSchedule(); // Enter on the focused square
    else if (e.detail === 1) timer.current = setTimeout(openSchedule, DOUBLE_CLICK_WAIT);
    else if (e.detail === 2) window.open(e.currentTarget.href, '_blank', 'noopener,noreferrer');
  };
  const home = m.h === team;
  const opp = model.team(home ? m.a : m.h);
  const day = model.dayOf(m);
  const played = isPlayed(m);
  const gf = home ? m.hs! : m.as!, ga = home ? m.as! : m.hs!;
  const res = played ? (gf > ga ? 'W' : gf < ga ? 'L' : 'D') : undefined;
  const tip = [
    played ? `${res === 'W' ? 'Won' : res === 'L' ? 'Lost' : 'Drew'} ${gf}-${ga} ${haWords(home)} ${opp.name}` : `${haWords(home)} ${opp.name}`,
    `${dayLabel(day)}${m.tbd ? '' : `, ${kickoffTime(m.t, timeZone)}`}`,
    place ? `${opp.short.trim()} is ${ordinal(place)} in this table` : '',
    m.st === 'ppd' ? 'Postponed' : '',
    ...(sched ? [`Click: see ${sched}'s games`, 'Double-click: look this match up on Google'] : ['Search the match on Google']),
  ].filter(Boolean).join('\n');
  return (
    <a className={`fk-usq fk-usq-${res ?? 'next'}${m.st === 'in' || (!played && day === today) ? ' fk-usq-now' : ''}`} href={matchUrl(m, model)} target="_blank" rel="noopener noreferrer" draggable={false} title={tip} onClick={sched ? onClick : undefined} data-schedule={sched ? 'true' : undefined} data-testid="league-square">
      <span className="fk-usq-opp">{opp.abbr}<SquarePlace place={place} /></span>
      <span className="fk-usq-res">{played ? `${gf}-${ga}` : m.st === 'ppd' ? 'PPD' : shortDay(day)}</span>
      <HaMark home={home} />
      {noteMark?.(m, true)}
    </a>
  );
}

/** The finals that still decide Brasileirão places (REC Art. 6), as the snapshot has them. */
function BraFinals({ finals }: { finals: Finals }) {
  const { model } = useFooty();
  const nm = (id: string) => model.team(id).short.trim();
  const rows: [string, Finals['cup']][] = [['Copa do Brasil', finals.cup], ['Libertadores', finals.lib], ['Sudamericana', finals.sula]];
  return (
    <section className="fk-lt-extra" data-testid="bra-extras">
      <h3>Finals that decide places</h3>
      <ul>
        {rows.map(([n, f]) => (
          <li key={n}><b>{n} final</b>: {f ? `${nm(f.finalists[0])} v ${nm(f.finalists[1])}, ${f.legs.map((m) => shortDay(model.dayOf(m))).join(' / ')}${f.winner ? ` — won by ${nm(f.winner)}` : ''}` : 'the two teams are not known yet (the places it gives are left out until then)'}</li>
        ))}
      </ul>
      <p>Hover a hatched place to see which results give it. Places are worked out as things stand: the table now and the finals played; a final still to play is worked out both ways.</p>
    </section>
  );
}

/** FK-57: places moved since the round before: green ▲1, red ▼2, grey – */
function MoveCell({ mv, n }: { mv?: Move; n: number }) {
  if (!mv) return <td className="fk-lt-move" />;
  const cls = mv.delta > 0 ? 'up' : mv.delta < 0 ? 'down' : 'same';
  return (
    <td className={`fk-lt-move fk-lt-move-${cls}`} title={`Was ${ordinal(mv.was)} after round ${n - 1}`} data-testid="lt-move" data-delta={mv.delta}>
      {mv.delta > 0 ? `▲${mv.delta}` : mv.delta < 0 ? `▼${-mv.delta}` : '–'}
    </td>
  );
}

/** FK-150: a ranked table's place against the real table's: green ▲6 = six places higher here, red ▼2, grey – */
function RankMoveCell({ mv }: { mv?: Move }) {
  if (!mv) return <td className="fk-lt-move" />;
  const cls = mv.delta > 0 ? 'up' : mv.delta < 0 ? 'down' : 'same';
  const d = Math.abs(mv.delta);
  return (
    <td className={`fk-lt-move fk-lt-move-${cls}`} title={`${ordinal(mv.was)} in the real table${d ? `: ${d} place${d === 1 ? '' : 's'} ${mv.delta > 0 ? 'higher' : 'lower'} here` : ', the same place as here'}`} data-testid="lt-rank-move" data-delta={mv.delta}>
      {mv.delta > 0 ? `▲${d}` : mv.delta < 0 ? `▼${d}` : '–'}
    </td>
  );
}

/** FK-150: the record the table is ranked by (the page's, `Page.rank`); no `onRank`: the headings are plain words. */
export interface RankProps { rank?: RankBy; onRank?: (by?: RankBy) => void }
/** What the ranked table counts, and its heading's short name. */
const RANK_WORDS: Record<RankBy, { games: string; name: string }> = {
  home: { games: 'home games', name: 'Home' },
  away: { games: 'away games', name: 'Away' },
  top: { games: 'games against the top half', name: 'vs top half' },
  bottom: { games: 'games against the bottom half', name: 'vs bottom half' },
};

const zoneAt = (zones: LeagueZone[], pos: number) => zones.find((z) => pos >= z.from && pos <= z.to);

export default function LeagueTablePage({ league, today, onRace, lit, onLit, rank, onRank }: LitProps & RankProps & { league: LeagueSlug; today: string; /** FK-72: open this league's relegation race */ onRace?: () => void }) {
  const { model } = useFooty();
  // FK-82: the League view's outline (a competition icon's click)
  const lvMark = useLvMark();
  const rules = LEAGUES[league];
  // FK-43: the table as it stood after round N (◀ ▶ beside the label, or ← →); it opens on the latest played round
  const { days } = useMemo(() => leagueMatchdays(model.snap, league), [model, league]);
  const [picked, setPicked] = useState<{ league: LeagueSlug; n: number }>();
  const latest = days.latest;
  const n = picked?.league === league ? Math.min(picked.n, latest) : latest;
  const now = useMemo(() => leagueTable(model.snap, league), [model, league]);
  const table = useMemo(() => (n < latest ? { league, ...tableAfter(model.snap, league, n) } : now), [model, league, n, latest, now]);
  const mvs = useMemo(() => movesAfter(model.snap, league, n, table.rows), [model, league, n, table]);
  const step = (d: 1 | -1) => { const to = n + d; if (to >= 1 && to <= latest) setPicked({ league, n: to }); };
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepRef.current(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); stepRef.current(1); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const comp = model.comp(league);
  const legend = rules.zones.filter((z, i, a) => a.findIndex((x) => x.kind === z.kind) === i);
  // each row's zone: by position from config, except the Brasileirão's continental places, which come from CBF's rules
  // and the finals (src/data/braPlaces.ts); relegation stays by position
  const bra = useMemo(() => {
    if (league !== 'bra.1') return undefined;
    const order = table.rows.map((r) => r.team);
    const finals: Finals = { cup: finalOf(model.snap.matches, BRA_CUP), lib: finalOf(model.snap.matches, BRA_CONTINENTAL.lib), sula: finalOf(model.snap.matches, BRA_CONTINENTAL.sula) };
    return { finals, zones: braRowZones(order, rules.zones, finals, (id) => model.team(id).short.trim()) };
  }, [league, table, rules, model]);
  // FK-143: before the first game every team is level: no place, so no place's colour
  const fresh = notStarted(now.rows);
  const first = fresh ? leagueMatchdays(model.snap, league).matches.find((m) => m.st !== 'can') : undefined;
  const zones: (RowZone | undefined)[] = fresh ? [] : bra?.zones ?? table.rows.map((_, i) => {
    const cfg = zoneAt(rules.zones, i + 1);
    return cfg && { kind: cfg.kind, open: !!cfg.maybe, tip: `${cfg.label}${cfg.maybe ? `\nOnly ${cfg.maybe}` : ''}` };
  });
  // FK-151: each team's place in the table on show, for the squares
  const placeOf = useMemo(() => opponentPlaces(table.rows), [table]);
  // FK-81: the column set, and every record counted from the same matches as the table shown (rounds 1..n)
  const [setPick, setSetPick] = useState<LeagueSet>('main');
  // FK-150: a ranked table shows the columns it is ranked by; other columns are the real order again
  const set = rank ? setOfRank(rank) : setPick;
  const setSet = (s: LeagueSet) => { setSetPick(s); if (rank && s !== set) onRank?.(undefined); };
  const rankBy = (by: RankBy) => { setSetPick(setOfRank(by)); onRank?.(rank === by ? undefined : by); };
  const played = useMemo(() => countedMatches(model.snap, league, n, latest), [model, league, n, latest]);
  const order = useMemo(() => table.rows.map((r) => r.team), [table]);
  const top = useMemo(() => topHalf(order), [order]);
  // FK-147: the rows lit by a click
  const picks = useLitRows({ lit, onLit }, order);
  const ranked = useMemo(() => (rank && !fresh ? rankedBy(model.snap, league, table.rows, n, latest, rank) : undefined), [model, league, table, n, latest, rank, fresh]);
  const recs = useMemo(() => (set === 'main' ? undefined : setRecords(order, played, set)), [order, played, set]);
  const half = Math.ceil(order.length / 2);
  const groups: [RankBy, RankBy] = set === 'halves' ? ['top', 'bottom'] : ['home', 'away'];
  const groupHead: Record<SplitKey, { label: string; tip: string }> = {
    all: { label: '', tip: '' },
    home: { label: 'Home', tip: 'Games at its own ground' },
    away: { label: 'Away', tip: 'Games at the other team\'s ground' },
    top: { label: `vs top half (1st–${ordinal(half)})`, tip: `Games against the teams 1st to ${ordinal(half)} in this table` },
    bottom: { label: `vs bottom half (${ordinal(half + 1)}–${ordinal(order.length)})`, tip: `Games against the teams ${ordinal(half + 1)} to ${ordinal(order.length)} in this table` },
  };
  const gamesPop = useHoverPopup(GAMES_ATTR, (v) => {
    const [team, group, res] = v.split(':') as [string, SplitKey, ResKey];
    return <RecordGames team={team} group={group} res={res} games={splitGames(team, played, group, top, res)} />;
  }, { className: 'fk-lt-games-pop', label: 'Games', testId: 'lt-games-popup', pin: true });
  const when = fresh ? 'no games played yet' : table.complete ? 'final table' : `after ${n} round${n === 1 ? '' : 's'}`;
  return (
    <div className="fk-ucl fk-lt" data-testid="league-page" data-league={league} data-set={set} {...gamesPop.handlers}>
      <div className="fk-ucl-head">
        <h2>{comp.name} <span className="fk-muted" data-testid="lt-season">{currentEdition(league, model.snap)}</span></h2>
        <PickedCount n={picks.teams.length} onClear={picks.clear} />
        <span className="fk-lt-nav" data-testid="lt-nav">
          <button type="button" className="fk-lt-arrow" disabled={n <= 1} aria-label="The table a round earlier" title="A round earlier (←)" onClick={() => step(-1)} data-testid="lt-prev">◀</button>
          <span className="fk-muted" data-testid="lt-round" data-round={n} title={n < latest ? `The table as it stood after round ${n}: the matches of rounds 1–${n} (a postponed match counts in its own round)` : 'The table now'}>
            {fresh ? `No games played yet${first ? `. Round 1 is on ${shortDay(model.dayOf(first))}` : ''}` : when}
          </span>
          <button type="button" className="fk-lt-arrow" disabled={n >= latest} aria-label="The table a round later" title="A round later (→)" onClick={() => step(1)} data-testid="lt-next">▶</button>
        </span>
        <span className="fk-lt-sets" role="radiogroup" aria-label="Columns" data-testid="lt-sets">
          {LEAGUE_SETS.map((s) => <button key={s.key} type="button" role="radio" aria-checked={s.key === set} className={s.key === set ? 'fk-chip-btn fk-chip-on' : 'fk-chip-btn'} title={s.tip} data-value={s.key} data-text={s.label} onClick={() => setSet(s.key)} data-testid="lt-set">{s.label}</button>)}
        </span>
        {onRace && <button type="button" className="fk-btn" onClick={onRace} title="Who is in the drop zone, who is close, and the games left" data-testid="lt-race">Relegation race</button>}
        {ranked ? <span className="fk-lt-ranked" data-testid="lt-ranked">Ranked by {RANK_WORDS[rank!].games}. Click {RANK_WORDS[rank!].name} again for the real table.</span> : <span className="fk-ucl-key">
          {legend.map((z) => <span key={z.kind} className={`fk-ucl-zone-key fk-lz-${z.kind}`}>{z.label}</span>)}
          {rules.zones.some((z) => z.maybe) && <span className="fk-ucl-zone-key fk-lz-maybe-key">hatched: only with some outcomes</span>}
        </span>}
      </div>
      <LeagueLeaders league={league} today={today} picked={picks.teams.length > 0 && <PickedBox league={league} teams={picks.teams} rows={table.rows} places={now.rows} when={when} today={today} />}>
      <SplitTable key={set} className="fk-table fk-ucl-table" testId="league-split" head={set === 'main' ? <tr>
            <th>#</th><th className="fk-lt-move" title="Places moved since the round before"></th><th className="fk-tl">Team</th><th title="Points">Pts</th><th title="Played">P</th><th className="fk-c-wdl" title="Won">W</th><th className="fk-c-wdl" title="Drawn">D</th><th className="fk-c-wdl" title="Lost">L</th><th className="fk-c-goals" title="Goals scored">GF</th><th className="fk-c-goals" title="Goals let in">GA</th><th title="Goal difference: scored minus let in">GD</th>
            <th className="fk-tl" title="The last 5 league results and the next 3 league matches">Last 5 · next 3</th>
          </tr> : <>
            <tr className="fk-lt-groups"><th colSpan={3} />{groups.map((g) => <th key={g} colSpan={7} className="fk-lt-gstart" aria-sort={ranked && rank === g ? 'descending' : undefined} title={onRank && !fresh ? undefined : groupHead[g].tip} data-testid="lt-group">
              {onRank && !fresh ? <button type="button" className={`fk-lt-rankby${rank === g ? ' fk-lt-rankby-on' : ''}`} aria-pressed={rank === g} title={`${groupHead[g].tip}\n${rank === g ? 'Click to go back to the real table' : 'Click to put the teams in order of these games only'}`} onClick={() => rankBy(g)} data-testid="lt-rank-by" data-by={g}>{groupHead[g].label}</button> : groupHead[g].label}
            </th>)}</tr>
            <tr><th>#</th><th className="fk-lt-move" title={ranked ? 'Places higher (▲) or lower (▼) than in the real table' : 'Places moved since the round before'}></th><th className="fk-tl">Team</th>{REC_HEAD(true)}{REC_HEAD(true)}</tr>
          </>} rows={(ranked?.rows ?? table.rows).map((r, i) => {
            // the zones belong to the real table's places
            const z = ranked ? undefined : zones[i];
            const end = !!z && zones[i + 1]?.kind !== z.kind;
            const tip = [z?.tip ?? '', fresh ? 'No games yet: every team has 0 points' : r.level ? 'Level with another team on every rule the data allows (shared place)' : ''].filter(Boolean).join('\n');
            const pick = picks.row(r.team);
            return (
              <tr key={r.team} {...pick.props} className={`${z ? `fk-lz-${z.kind}` : ''}${z?.open ? ' fk-lz-maybe' : ''}${end ? ' fk-zone-end' : ''}${rowMarked(lvMark, r.team) ? ' fk-row-mark' : ''}${pick.className}`} data-testid="league-row" data-team={model.team(r.team).abbr} data-outline={rowMarked(lvMark, r.team) || undefined}>
                <td className="fk-rank" title={tip || undefined}>{fresh ? '–' : r.rank}{!fresh && r.level && <span className="fk-ucl-eq">=</span>}</td>
                {ranked ? <RankMoveCell mv={ranked.moves.get(r.team)} /> : <MoveCell mv={mvs?.get(r.team)} n={n} />}
                <td className="fk-tl fk-ucl-team"><TeamLink id={r.team} day={today} label="short" />{n >= latest && <StakeTagsNow league={league} team={r.team} />}</td>
                {recs ? <>
                  <RecCells team={r.team} group={groups[0]} r={recs.get(r.team)![0]} />
                  <RecCells team={r.team} group={groups[1]} r={recs.get(r.team)![1]} />
                </> : <>
                  <td className="fk-pts" data-testid="pts">{r.pts}</td>
                  <td><RecNum team={r.team} group="all" res="p">{r.p}</RecNum></td>
                  <td className="fk-c-wdl"><RecNum team={r.team} group="all" res="w">{r.w}</RecNum></td>
                  <td className="fk-c-wdl"><RecNum team={r.team} group="all" res="d">{r.d}</RecNum></td>
                  <td className="fk-c-wdl"><RecNum team={r.team} group="all" res="l">{r.l}</RecNum></td>
                  <td className="fk-c-goals">{r.gf}</td><td className="fk-c-goals">{r.ga}</td>
                  <td>{r.gd > 0 ? `+${r.gd}` : r.gd < 0 ? `−${-r.gd}` : 0}</td>
                  <td className="fk-tl">
                    <span className="fk-lt-squares">
                      {Array.from({ length: 5 - r.last.length }, (_, k) => <span key={`e${k}`} />)}
                      {r.last.map((m) => <Square key={m.id} m={m} team={r.team} today={today} schedule place={placeOf(r.team, m)} />)}
                      <span className="fk-lt-gap" />
                      {r.next.map((m) => <Square key={m.id} m={m} team={r.team} today={today} schedule place={placeOf(r.team, m)} />)}
                    </span>
                  </td>
                </>}
              </tr>
            );
          })} />
      </LeagueLeaders>
      {gamesPop.node}
      {bra && <BraFinals finals={bra.finals} />}
      <div className="fk-ucl-rules" data-testid="league-rules">
        <section>
          <h3>Places</h3>
          {league === 'bra.1' && currentYear(league, model.snap) > BRA_RULES_YEAR && <p data-testid="lt-old-rules"><b>These are the {BRA_RULES_YEAR} rules. FootyKit has not checked the {currentYear(league, model.snap)} ones yet.</b></p>}
          <ul>{rules.zones.map((z) => <li key={`${z.from}`}>{z.from === z.to ? `${z.from}` : `${z.from}–${z.to}`}: {z.label}{z.maybe ? ` (only ${z.maybe})` : ''}</li>)}</ul>
          {rules.notes.map((n) => <p key={n}>{n}</p>)}
        </section>
        <section>
          <h3>Equal on points</h3>
          <ol>{rules.tiebreakText.map((t) => <li key={t}>{t}</li>)}</ol>
          <p>Teams still level on every rule FootyKit can apply (cards, fair play and lots aren't in the data) share a place (=).</p>
          <p className="fk-ucl-src">Source: <a href={rules.source} target="_blank" rel="noopener noreferrer">Wikipedia, {comp.name}</a>{league === 'bra.1' && <> · <a href={BRA_TIEBREAK_SOURCE} target="_blank" rel="noopener noreferrer">CBF, equal on points</a></>}</p>
          <FotmobCompLine comp={league} />
        </section>
      </div>
    </div>
  );
}
