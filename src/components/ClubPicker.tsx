// The bar's club picker: a combobox you type into (FK-12). Closed, it shows the picked club (logo + name) or "All
// clubs"; focused, typing filters the clubs live, ignoring case and accents ("gremio" finds Grêmio, "sao paulo" São
// Paulo), the league headings kept over their clubs. ↑ / ↓ move, Enter picks, Esc closes and drops the typing.

import { useId, useMemo, useRef, useState } from 'react';
import { useFooty } from './ctx';
import { TeamLogo } from './Bits';

import { fold } from '../data/fold';
import { inFocus } from '../data/focus';
import { FocusMore } from './FocusSwitch';
export { fold };

interface Option { id: string | undefined; name: string; league?: string; slug?: string }

/** `compareWith` (FK-130): the club box of "Compare with…": every club but that one, no "All clubs", nothing shown closed. */
export function ClubPicker({ team, onPick, compareWith, autoFocus }: { team?: string; onPick: (id: string | undefined) => void; compareWith?: string; autoFocus?: boolean }) {
  const { model, focus } = useFooty();
  const [query, setQuery] = useState<string | undefined>(); // undefined: closed
  const [moved, setActive] = useState<number>(); // undefined: the default row
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  // every club under its league's name, leagues in the model's order, clubs by name
  const all = useMemo<Option[]>(() => {
    const groups = new Map<string, Option[]>();
    for (const c of model.clubs) {
      const k = model.comp(c.league).name;
      groups.set(k, [...(groups.get(k) ?? []), { id: c.id, name: c.name, league: k, slug: c.league }]);
    }
    return [...groups.values()].flatMap((l) => l.sort((a, b) => a.name.localeCompare(b.name)));
  }, [model]);

  const open = query !== undefined;
  const q = fold(query ?? '').trim();
  // FK-146: the list opens on the focus's clubs; typing looks through every club (a name typed is asked for on purpose)
  const others = all.filter((o) => o.id !== compareWith);
  const near = q ? others : others.filter((o) => inFocus(o.slug!, focus));
  const options: Option[] = [
    ...(compareWith ? [] : [{ id: undefined, name: 'All clubs' }]),
    ...near.filter((o) => !q || fold(o.name).includes(q) || fold(model.team(o.id!).abbr) === q || fold(model.team(o.id!).short).includes(q)),
  ];

  // "All clubs" is always first; once something is typed, Enter takes the first club that matches
  const first = compareWith ? 0 : 1;
  const active = moved ?? (q && options.length > first ? first : 0);
  const close = () => { setQuery(undefined); setActive(undefined); };
  const pick = (o: Option | undefined) => {
    if (!o) return;
    close();
    input.current?.blur();
    if (o.id !== team) onPick(o.id);
  };
  const shown = team ? model.team(team).name : '';

  return (
    <span className={`fk-scope fk-club-pick${team ? ' fk-scope-team' : ''}${compareWith ? ' fk-compare-pick' : ''}`} title={compareWith ? 'Pick a second club to see both clubs\' matches side by side' : "Show one club, or all followed clubs: type a club's name"}>
      {team ? <TeamLogo id={team} size={24} /> : (
        <svg className="fk-search-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10.3 10.3l3.9 3.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      )}
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label="Club"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
        data-testid={compareWith ? 'compare-picker' : 'scope-picker'}
        autoFocus={autoFocus}
        className="fk-club-input"
        placeholder={compareWith ? 'Type the other club…' : team ? shown : 'All clubs · type a club…'}
        value={open ? query : shown}
        spellCheck={false}
        autoComplete="off"
        onFocus={(e) => { setQuery(''); setActive(undefined); e.currentTarget.select(); }}
        onBlur={close}
        onChange={(e) => { setQuery(e.target.value); setActive(undefined); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setQuery(''); setActive(Math.min(active + 1, options.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); if (open && !(q && options.length === first)) pick(options[active]); }
          else if (e.key === 'Escape') { e.preventDefault(); close(); e.currentTarget.blur(); }
        }}
      />
      {open && (
        <div className="fk-club-list" id={listId} role="listbox" aria-label="Clubs" data-testid="club-list" data-capture-exclude="true">
          {options.map((o, i) => (
            <div key={o.id ?? 'all'}>
              {o.league && o.league !== options[i - 1]?.league && <div className="fk-club-head" role="presentation">{o.league}</div>}
              <div id={`${listId}-${i}`} role="option" aria-selected={o.id === team} data-team-id={o.id ?? ''}
                className={`fk-club-option${i === active ? ' fk-club-active' : ''}${o.id ? '' : ' fk-club-all'}`}
                ref={i === active ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(o)}>
                {o.id && <TeamLogo id={o.id} size={18} />}
                <span>{o.name}</span>
              </div>
            </div>
          ))}
          <FocusMore n={others.length - near.length} noun="club" />
          {options.length === (compareWith ? 0 : 1) && <div className="fk-club-none">No club matches "{query}"</div>}
        </div>
      )}
    </span>
  );
}
