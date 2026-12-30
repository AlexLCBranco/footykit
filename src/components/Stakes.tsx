// FK-79: the certain tags (champion, relegated, a place secured or lost), the "can settle" chip on a league match and
// the "Today in <league>" strip of the League view. Only what is mathematically certain (src/data/stakes.ts).

import { useMemo } from 'react';
import type { LeagueSlug } from '../../config/season';
import { matchSettles, settleChip, settleShort, settleTip, teamClaims, teamClaimsNow } from '../data/leagueStakes';
import type { Match } from '../data/snapshot';
import type { Claim } from '../data/stakes';
import { TeamLink } from './Bits';
import { useFooty } from './ctx';

function Tag({ c, compact }: { c: Claim; compact?: boolean }) {
  return <span className={`fk-stake fk-stake-${c.good ? 'good' : 'bad'}`} data-testid="stake-tag" data-kind={c.kind} title={c.tip}>{compact ? c.short : c.tag}</span>;
}

/** A team's certain tags going into match `m` (a Slate card: the short words; the hover says it in full). */
export function StakeTags({ m, team, compact }: { m: Match; team: string; compact?: boolean }) {
  const { model } = useFooty();
  const claims = useMemo(() => teamClaims(model, m, team), [model, m, team]);
  if (!claims.length) return null;
  return <>{claims.map((c) => <Tag key={c.kind} c={c} compact={compact} />)}</>;
}

/** A team's certain tags now (the league table). */
export function StakeTagsNow({ league, team }: { league: LeagueSlug; team: string }) {
  const { model } = useFooty();
  const claims = useMemo(() => teamClaimsNow(model, league, team), [model, league, team]);
  if (!claims.length) return null;
  return <span className="fk-stake-tags">{claims.map((c) => <Tag key={c.kind} c={c} />)}</span>;
}

/** The chip on a league match whose result can settle something; the hover says what, with which result. */
export function SettleChip({ m, long }: { m: Match; long?: boolean }) {
  const { model } = useFooty();
  const s = useMemo(() => matchSettles(model, m), [model, m]);
  if (!s) return null;
  return <span className="fk-chip fk-settle" data-testid="settle-chip" title={[settleChip(s), ...settleTip(s, model)].join('\n')}>⚑ {long ? settleChip(s) : settleShort(s)}</span>;
}

/** "Today in Premier League": the day's matches of the league that can settle something; nothing when none can. */
export function TodayStrip({ league, list, day }: { league: LeagueSlug; list: Match[]; day: string }) {
  const { model } = useFooty();
  const rows = useMemo(() => list.map((m) => ({ m, s: matchSettles(model, m) })).filter((x) => x.s), [model, list]);
  if (!rows.length) return null;
  return (
    <section className="fk-today-strip" data-testid="today-strip" aria-label={`Today in the ${model.comp(league).name}`}>
      <span className="fk-today-title">Today in the {model.comp(league).name}</span>
      {rows.map(({ m, s }) => (
        <span key={m.id} className="fk-today-game" data-testid="today-game" data-game-id={m.id} title={settleTip(s!, model).join('\n')}>
          <TeamLink id={m.h} day={day} label="short" logoSize={16} match={m.id} /> <span className="fk-muted">v</span> <TeamLink id={m.a} day={day} label="short" logoSize={16} match={m.id} />
          <span className="fk-chip fk-settle">⚑ {settleChip(s!)}</span>
        </span>
      ))}
    </section>
  );
}
