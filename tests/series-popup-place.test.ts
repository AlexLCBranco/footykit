// FK-78 fix: the season series popup opened from a chip low on the window went past its bottom (its "View tie" could
// not be reached). It now goes above the chip, or sits as low as the window allows.
import { describe, expect, it } from 'vitest';
import { popupTop } from '../src/components/Popups';

describe('popupTop', () => {
  it('below the chip when it fits', () => expect(popupTop({ y: 100, top: 80 }, 200, 900)).toBe(106));
  it('above the chip when there is no room below', () => expect(popupTop({ y: 800, top: 780 }, 300, 900)).toBe(474));
  it('never past the window\'s bottom, never above its top', () => {
    expect(popupTop({ y: 400, top: 380 }, 600, 900)).toBe(292);
    expect(popupTop({ y: 400, top: 380 }, 1200, 900)).toBe(8);
  });
});
