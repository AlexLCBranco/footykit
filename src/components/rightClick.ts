// FK-153 (calendarkit CK-167): what a right-click landed on, read from the page's own data attributes, so no view has a
// listener of its own. The innermost thing wins: a club's name in a match's row is the club. Links and text boxes keep
// the browser's own menu (open in a new tab, paste); so does everything that is no match, club or competition.

/** `el`: the match's row, card or cell (what a picture of it shows), or the club's / competition's own element. */
export type Thing = { kind: 'match' | 'team' | 'comp'; id: string; el: HTMLElement };

export interface Known {
  match: (id: string) => boolean;
  /** a club the menu has lines for */
  team: (id: string) => boolean;
  /** a competition the menu has lines for */
  comp: (slug: string) => boolean;
}

const BROWSERS_OWN = 'a[href], input, textarea, select, [contenteditable], [role="textbox"]';

export function thingAt(target: Element, known: Known): Thing | undefined {
  if (target.closest(BROWSERS_OWN)) return undefined;
  for (let e: Element | null = target; e; e = e.parentElement) {
    const d = (e as HTMLElement).dataset;
    if (!d) continue;
    const el = e as HTMLElement;
    if (d.rcTeam && known.team(d.rcTeam)) return { kind: 'team', id: d.rcTeam, el };
    if (d.rcComp && known.comp(d.rcComp)) return { kind: 'comp', id: d.rcComp, el };
    const match = d.gameId ?? d.match;
    if (match && known.match(match)) return { kind: 'match', id: match, el: el.closest<HTMLElement>('[data-game-id]') ?? el };
    // the room around the one match of a calendar's cell, and a table's row between its links
    if (el.matches('.fk-cal-cell')) {
      const games = el.querySelectorAll<HTMLElement>('[data-game-id]');
      const id = games.length === 1 ? games[0]!.dataset.gameId! : undefined;
      return id && known.match(id) ? { kind: 'match', id, el: games[0]! } : undefined;
    }
    if (el.matches('tr, .fk-grid-row')) {
      const id = el.querySelector<HTMLElement>('[data-rc-team]')?.dataset.rcTeam;
      return id && known.team(id) ? { kind: 'team', id, el } : undefined;
    }
  }
  return undefined;
}
