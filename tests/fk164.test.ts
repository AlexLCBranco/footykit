// FK-164: how a page gives way in a smaller window: the bracket's look and the "View" button.
import { describe, expect, it } from 'vitest';
import { behindView, VIEW_BUTTON } from '../src/components/nav';
import { bracketLook } from '../src/components/WcBracket';

describe('FK-164: small windows', () => {
  it('a bracket is wide where both its sides fit, then folded, then a round under the other', () => {
    // nine columns (four rounds a side and the final) of 165 px, a final of 200, 14 px between
    const look = (room: number) => bracketLook(room, 9, 165, 200, 14);
    expect(look(8 * 179 + 200)).toBe('wide');
    expect(look(8 * 179 + 199)).toBe('fold');
    expect(look(4 * 164 + 200)).toBe('fold');
    expect(look(4 * 164 + 199)).toBe('stack');
  });
  it('the switches are behind "View" only in half a small screen: not on a phone, not wider', () => {
    expect([390, VIEW_BUTTON.from - 1, VIEW_BUTTON.from, 608, VIEW_BUTTON.under - 1, VIEW_BUTTON.under, 928].map(behindView)).toEqual([false, false, true, true, true, false, false]);
  });
});
