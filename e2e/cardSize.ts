// The size of a card on footykit's own Slate pages in the tests' window (1920 × 911), notes hidden: since FK-157 the big
// card, a third of the page; the tight grid's 561 × 96 if SLATE_PAGE_CARDS is turned off again. The gauntlet's cards
// (slatekit.spec.ts) are 561 × 96 either way.
import { SLATE_PAGE_CARDS } from '../src/slate/layout';

const [width, height] = SLATE_PAGE_CARDS ? [607.328125, 108] : [561, 96];
export const CARD_W = Math.round(width);
export const CARD_H = height;
/** As "width x height", unrounded. */
export const CARD_SIZE = `${width}x${height}`;
/** Between two cards of a row: apart, or sharing one border. */
export const CARD_GAP = SLATE_PAGE_CARDS ? 8 : -1;
export const VENUE_FONT = SLATE_PAGE_CARDS ? '13px' : '12px';
