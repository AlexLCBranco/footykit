// FK-163: which note a Slate card's one-line note shows, where its ⇄ goes, and the columns of a card with a host's bets.
import { describe, expect, it } from 'vitest';
import { lineNext, lineSlot } from '../src/slate/CardSide';
import { SLATE_CARD_WIDTH, SLATE_ROW_TOTAL, slateVars, slateWideVars } from '../src/slate/layout';
import { EMPTY_NOTE } from '../src/slate/notes';

describe('the one-line note', () => {
  it('no words: no line; else the note on show, or the first with words when that one is empty', () => {
    expect(lineSlot(EMPTY_NOTE)).toBeUndefined();
    expect(lineSlot({ ...EMPTY_NOTE, pre: '  \n' })).toBeUndefined();
    expect(lineSlot({ ...EMPTY_NOTE, pre: 'a', post: 'b', shown: 'post' })).toBe('post');
    expect(lineSlot({ ...EMPTY_NOTE, post: 'b', shown: 'pre' })).toBe('post');
  });
  it('⇄ goes round the notes with words only', () => {
    expect(lineNext({ ...EMPTY_NOTE, pre: 'a' })).toBeUndefined();
    expect(lineNext({ ...EMPTY_NOTE, pre: 'a', post: 'b' })).toBe('post');
    expect(lineNext({ ...EMPTY_NOTE, pre: 'a', post: 'b', shown: 'post' })).toBe('pre');
  });
});

describe('the bets\' columns', () => {
  const fixed = (tracks: string) => { const t = tracks.replace('minmax(0, 1fr)', '0px').split(' ').map(parseFloat); return t.reduce((a, b) => a + b, 0) + (t.length - 1) * 4; };
  it('leave the bets at least 60 px in a card of the usual width', () => {
    expect(SLATE_ROW_TOTAL - fixed(slateVars()['--fk-slate-bet-tracks'])).toBeGreaterThanOrEqual(60);
    expect(SLATE_ROW_TOTAL - fixed(slateVars()['--fk-slate-bet-tracks-tags'])).toBeGreaterThan(0);
  });
  it('a card fills a wider place, never a narrower one', () => {
    expect(slateWideVars(undefined)).toEqual({});
    expect(slateWideVars(SLATE_CARD_WIDTH)).toEqual({});
    expect(slateWideVars(680)).toMatchObject({ '--fk-slate-card-w': '680px', '--fk-slate-info': '662px' });
  });
});
