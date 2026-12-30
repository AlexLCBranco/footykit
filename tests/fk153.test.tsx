// @vitest-environment jsdom
// FK-153: what a right-click landed on, and a match written as text.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { thingAt } from '../src/components/rightClick';
import { matchText } from '../src/components/RightClickMenu';
import { buildModel, isPlayed } from '../src/data/model';
import type { Snapshot } from '../src/data/snapshot';

const known = { match: (id: string) => id === '1' || id === '2', team: (id: string) => id === '359', comp: (s: string) => s === 'eng.1' };
const at = (html: string) => {
  document.body.innerHTML = html;
  const t = thingAt(document.querySelector('[data-x]')!, known);
  return t && [t.kind, t.id];
};

describe('FK-153: the thing under a right-click', () => {
  it('the innermost wins: the club or the competition in a match, else the match', () => {
    expect(at('<div data-game-id="1"><button data-rc-team="359"><i data-x></i></button></div>')).toEqual(['team', '359']);
    expect(at('<div data-game-id="1"><button data-rc-comp="eng.1" data-x></button></div>')).toEqual(['comp', 'eng.1']);
    expect(at('<div data-game-id="1"><i data-x></i></div>')).toEqual(['match', '1']);
  });
  it('a club or competition footykit has no page for: the match around it', () => {
    expect(at('<div data-game-id="1"><b data-rc-team="999" data-x></b></div>')).toEqual(['match', '1']);
    expect(at('<div data-game-id="1"><b data-rc-comp="bra.x" data-x></b></div>')).toEqual(['match', '1']);
  });
  it('a table row is its club; a calendar cell its one match', () => {
    expect(at('<table><tr><td data-x></td><td><b data-rc-team="359"></b></td></tr></table>')).toEqual(['team', '359']);
    expect(at('<div class="fk-cal-cell"><i data-x></i><p data-game-id="1"></p></div>')).toEqual(['match', '1']);
    expect(at('<div class="fk-cal-cell"><i data-x></i><p data-game-id="1"></p><p data-game-id="2"></p></div>')).toBeUndefined();
  });
  it('links, text boxes and everything else keep the browser\'s menu', () => {
    for (const html of ['<div data-game-id="1"><a href="/x"><i data-x></i></a></div>', '<div data-game-id="1"><input data-x></div>', '<div data-game-id="1"><p contenteditable="true"><i data-x></i></p></div>', '<p data-x></p>', '<div data-game-id="7" data-x></div>']) expect(at(html), html).toBeUndefined();
  });
});

it('a match as text: played with its score, to come with its time', () => {
  const model = buildModel(JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/snapshot.json'), 'utf8')) as Snapshot, 'America/Sao_Paulo');
  const played = model.snap.matches.find((m) => m.c === 'eng.1' && isPlayed(m))!;
  const next = model.snap.matches.find((m) => m.c === 'eng.1' && m.st === 'pre' && !m.tbd)!;
  expect(matchText(played, model, 'America/Sao_Paulo')).toMatch(/^.+ \d+ × \d+ .+ · \w{3}, \w{3} \d+, 20\d\d · Premier League/);
  expect(matchText(next, model, 'America/Sao_Paulo')).toMatch(/^[^\d]+ × [^·]+ · \w{3}, \w{3} \d+, 20\d\d, \d\d:\d\d · Premier League/);
});
