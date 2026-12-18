// FK-138: "who is this guy": type a few letters, pick the player, see one line about him and his ESPN pages. The player
// list is its own file (src/data/players.ts), fetched only when this page opens; this page is its own chunk.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { espnLinks, lineParts, loadPlayers, MIN_QUERY, pushRecent, readRecent, searchPlayers, type Player, type PlayersFile } from '../data/players';
import { siteLinks } from '../data/playerSites';
import { TeamLogo } from './Bits';
import { useFooty } from './ctx';
import { rememberPlayerName, SITE_NAME } from './page';
import './player.css';

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ok'; file: PlayersFile };

function usePlayers(): [Load, () => void] {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    loadPlayers().then((file) => { if (live) setLoad({ state: 'ok', file }); }, () => { if (live) setLoad({ state: 'error' }); });
    return () => { live = false; };
  }, [tries]);
  return [load, () => { setLoad({ state: 'loading' }); setTries((n) => n + 1); }];
}

/** The club, its logo and name: opens its calendar (a followed club) or its league table with its row outlined. */
function Club({ p, file, today }: { p: Player; file: PlayersFile; today: string }) {
  const { model, onTeam, onLeagueTable } = useFooty();
  const known = model.snap.teams[p.t];
  const name = known?.name ?? file.clubs[p.t]?.n ?? 'his club';
  const body = <><TeamLogo id={p.t} size={20} /><span>{name}</span></>;
  if (model.followed.has(p.t) && onTeam) return <button type="button" className="fk-pl-club" data-testid="player-club" title={`${name}: open its calendar`} onClick={() => onTeam(p.t, today)}>{body}</button>;
  if (onLeagueTable && model.snap.tables[p.l]) return <button type="button" className="fk-pl-club" data-testid="player-club" title={`${name}: open its league table`} onClick={() => onLeagueTable(p.l, p.t)}>{body}</button>;
  return <span className="fk-pl-club" data-testid="player-club">{body}</span>;
}

function Card({ p, file, today }: { p: Player; file: PlayersFile; today: string }) {
  const { timeZone, model } = useFooty();
  const club = model.snap.teams[p.t]?.name ?? file.clubs[p.t]?.n ?? '';
  const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(Date.parse(file.generatedAt));
  const parts: ReactNode[] = [<Club key="club" p={p} file={file} today={today} />];
  for (const x of lineParts(p)) parts.push(<span key={x.key} data-part={x.key} title={x.tip} className={x.tip ? 'fk-pl-tip' : undefined}>{x.text}</span>);
  return (
    <section className="fk-pl-card" data-testid="player-card" data-player={p.i}>
      <h2>{p.n}</h2>
      <p className="fk-pl-line" data-testid="player-line">
        {parts.flatMap((x, i) => (i ? [<span key={`s${i}`} className="fk-pl-dot" aria-hidden="true">·</span>, x] : [x]))}
      </p>
      <p className="fk-muted fk-pl-source" data-testid="player-source">These facts come from ESPN. Last updated {when}.</p>
      <nav className="fk-pl-links" data-testid="espn-links" aria-label="His ESPN pages">
        <span className="fk-pl-links-head">ESPN:</span>
        {espnLinks(p).map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" title={l.tip} data-testid="espn-link">{l.label}</a>)}
      </nav>
      {/* FK-139: the best free site for each thing about him, grouped by what you want to see */}
      <div className="fk-pl-sites" data-testid="site-links">
        {siteLinks(p, club).map((g) => (
          <div key={g.group} className="fk-pl-links fk-pl-site-group" data-testid="site-group" data-group={g.group}>
            <span className="fk-pl-links-head">{g.label}:</span>
            {g.links.map((l) => <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer" title={l.tip} data-testid="site-link" data-site={l.id}>{l.name}</a>)}
          </div>
        ))}
      </div>
    </section>
  );
}

/** One player in the matches list or Recent: name, club and league, so two players of the same name can be told apart. */
function Who({ p, file }: { p: Player; file: PlayersFile }) {
  const { model } = useFooty();
  const club = model.snap.teams[p.t]?.name ?? file.clubs[p.t]?.n;
  return (
    <>
      <TeamLogo id={p.t} size={16} />
      <span className="fk-pl-who-name">{p.n}</span>
      <span className="fk-muted fk-pl-who-club">{[club, model.snap.comps[p.l]?.name].filter(Boolean).join(' · ')}</span>
    </>
  );
}

export default function PlayerPage({ pid, today, onPlayer }: { pid?: string; today: string; onPlayer: (id: string) => void }) {
  const [load, retry] = usePlayers();
  const file = load.state === 'ok' ? load.file : undefined;
  const byId = useMemo(() => new Map(file?.players.map((p) => [p.i, p])), [file]);
  const [query, setQuery] = useState('');
  const [hi, setHi] = useState(0);
  const [recent, setRecent] = useState(() => readRecent());
  const input = useRef<HTMLInputElement>(null);
  const player = pid ? byId.get(pid) : undefined;
  const matches = useMemo(() => (file ? searchPlayers(file.players, query) : []), [file, query]);
  const typed = query.trim().length >= MIN_QUERY;

  useEffect(() => { input.current?.focus(); }, []);
  // a player opened (a pick, a link, Back, a reload): his name in the tab title, and first in Recent
  useEffect(() => {
    if (!player) return;
    rememberPlayerName(player.i, player.n);
    document.title = `Player · ${player.n} — ${SITE_NAME}`;
    setRecent(pushRecent(player.i));
  }, [player]);

  const pick = (p: Player) => { setQuery(''); setHi(0); onPlayer(p.i); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, matches.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') { const p = matches[hi] ?? matches[0]; if (p) { e.preventDefault(); pick(p); } }
    else if (e.key === 'Escape') { setQuery(''); setHi(0); }
  };
  const recentPlayers = recent.map((id) => byId.get(id)).filter((p): p is Player => !!p);

  return (
    <div className="fk-player" data-testid="player-page">
      <div className="fk-pl-main">
        <div className="fk-pl-search">
          <input ref={input} type="search" className="fk-pl-input" placeholder="Type a player's name" aria-label="Find a player" data-testid="player-search"
            role="combobox" aria-expanded={typed && matches.length > 0} aria-controls="fk-pl-list" aria-autocomplete="list"
            value={query} onChange={(e) => { setQuery(e.target.value); setHi(0); }} onKeyDown={onKey} />
          {file && typed && matches.length > 0 && (
            <ul id="fk-pl-list" className="fk-pl-list" role="listbox" data-testid="player-matches">
              {matches.map((p, i) => (
                <li key={p.i} role="option" aria-selected={i === hi} className={i === hi ? 'fk-pl-hi' : undefined} data-testid="player-match" data-player={p.i}
                  onMouseEnter={() => setHi(i)} onMouseDown={(e) => { e.preventDefault(); pick(p); }}>
                  <Who p={p} file={file} />
                </li>
              ))}
            </ul>
          )}
        </div>
        {load.state === 'loading' && <p className="fk-muted" data-testid="player-loading">Loading the players…</p>}
        {load.state === 'error' && (
          <p data-testid="player-error">The list of players could not be loaded. <button type="button" className="fk-btn" onClick={retry}>Try again</button></p>
        )}
        {file && typed && matches.length === 0 && (
          <p className="fk-pl-empty" data-testid="player-none">No player called '{query.trim()}' in the leagues footykit follows. Only players of those leagues can be found.</p>
        )}
        {file && !typed && !pid && <p className="fk-pl-empty fk-muted" data-testid="player-empty">Type a player's name.</p>}
        {file && player && <Card p={player} file={file} today={today} />}
        {file && pid && !player && (
          <p className="fk-pl-empty" data-testid="player-gone">This player is not in the leagues footykit follows any more, so there is nothing to show.</p>
        )}
      </div>
      {file && recentPlayers.length > 0 && (
        <aside className="fk-pl-recent" data-testid="player-recent">
          <h3 title="The last players you opened, kept in this browser">Recent</h3>
          <ul>
            {recentPlayers.map((p) => (
              <li key={p.i}><button type="button" data-testid="recent-player" data-player={p.i} className={p.i === pid ? 'fk-pl-on' : undefined} onClick={() => pick(p)}><Who p={p} file={file} /></button></li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
