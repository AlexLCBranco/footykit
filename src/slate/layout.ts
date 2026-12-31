// FK-35: the Slate card's sizes, the same as calendarkit's (calendarkit src/slate/layout.ts), so the gauntlet can lay
// both kits' cards in one combined Slate (gauntlet GT-14): the same card width (509 px info-only), row height (28 px),
// padding, strip and team-row total. The tracks inside the rows differ where football shows other things, but they add
// up to calendarkit's 417 px. All CSS px; the CSS reads them as variables (slateVars), so this is the one source.
//
// calendarkit:  "@" 13 · logo 28 · name + score 149 · record 39 · streak 28 · fatigue 102 · odds 34   (7 tracks)
// footykit:     "@" 13 · logo 28 · name + place + score 149 · streak 28 · tags 33 · last / next games 160 · odds 34   (7 tracks)
// The strip (FK-47 / FK-48): ◀ 7 + 1 + 5 window slots × ("vs"/"@" 7 + square 21) + 4 × 1 apart + 1 + ▶ 7 = 160.
// FK-53 (owner): the squares grew 17 → 21 px so the crests read, and the card is 20 px wider than calendarkit's for
// it (529, was 509); nothing else in the row had 20 px to give without cutting the names more.
// FK-50: the result streak (W3 / D2 / L1) in calendarkit's streak track (28 px) right after the name, +32 px with its gap
// (561 in all); calendarkit's record track (39) has no football twin on the card (the league place is in the name cell).
// The tags (All tags would not fit): the highlights only on the card, every tag in the hover popup.

/** calendarkit's strip (tip-off time, then the chips wrapping in two lines) and the gap after it. */
export const SLATE_STRIP = 68;
export const SLATE_STRIP_GAP = 6;
export const SLATE_ROW_GAP = 4;
export const SLATE_ROW_HEIGHT = 28;
export const SLATE_ROW_TRACKS = { at: 13, logo: 28, name: 149, streak: 28, tags: 33, games: 160, odds: 34 } as const;
/** calendarkit's team-row total (its tracks and gaps); ours is it plus the FK-53 and FK-50 widenings. */
export const CK_ROW_TOTAL = 13 + 28 + 149 + 39 + 28 + 102 + 34 + 6 * SLATE_ROW_GAP;
/** FK-53: the bigger strip squares, 5 × 4 px. */
export const SLATE_FK53_WIDER = 20;
/** FK-50: the streak track and its gap. */
export const SLATE_FK50_WIDER = 28 + SLATE_ROW_GAP;
const trackSum = (t: Record<string, number>) => Object.values(t).reduce((a, b) => a + b, 0) + (Object.keys(t).length - 1) * SLATE_ROW_GAP;
export const SLATE_ROW_TOTAL = trackSum(SLATE_ROW_TRACKS);
/** The info block: strip, its gap, the team rows (calendarkit: 491; ours 543 since FK-53 / FK-50). */
export const SLATE_INFO_WIDTH = SLATE_STRIP + SLATE_STRIP_GAP + SLATE_ROW_TOTAL;
export const SLATE_CARD_PAD = 8;
export const SLATE_CARD_BORDER = 1;
/** An info-only card (notes hidden): 561 × 96 (calendarkit's 509 × 78 plus FK-53's 20 px and FK-50's 32 in width, and FK-73's stadium line, 18 px, in height). */
export const SLATE_CARD_WIDTH = SLATE_INFO_WIDTH + 2 * (SLATE_CARD_PAD + SLATE_CARD_BORDER);
export const SLATE_INFO_HEIGHT = 2 * SLATE_ROW_HEIGHT + SLATE_ROW_GAP;
/** FK-73: the stadium line under the team rows (stadium, city, and the "not their stadium" chip): one 14 px line and its gap. */
export const SLATE_VENUE_HEIGHT = 14;
export const SLATE_CARD_HEIGHT = SLATE_INFO_HEIGHT + SLATE_ROW_GAP + SLATE_VENUE_HEIGHT + 2 * (SLATE_CARD_PAD + SLATE_CARD_BORDER);
/** With notes: two columns while the room right of the info keeps this (calendarkit's SLATE_NOTE_MIN and gap). */
export const SLATE_NOTE_GAP = 14;
export const SLATE_NOTE_MIN = 300;

/**
 * FK-163: a card with a host's bets: they take the room right of the squares, before the price. In a card of the usual
 * width that room comes from the names (149 → SLATE_BET_NAME), the streak and the small tags' column (a host's cards have
 * no tags but the certain ones: with one on the card, its column stays, the second list); a wider card gives them more.
 */
export const SLATE_BET_NAME = 120;
const betTracks = (tags: boolean) => {
  const { at, logo, tags: tag, games, odds } = SLATE_ROW_TRACKS;
  return [at, logo, SLATE_BET_NAME, 24, ...(tags ? [tag] : []), games].map((v) => `${v}px`).join(' ') + ` minmax(0, 1fr) ${odds}px`;
};
/** FK-163: one card alone (SlateMatchCard, notes hidden) in a wider place than the card: it fills it, the room going right
 * of the squares. Nothing for the usual width or less. */
export const slateWideVars = (width: number | undefined): Record<string, string> => {
  if (!width || width <= SLATE_CARD_WIDTH) return {};
  const { odds, ...rest } = SLATE_ROW_TRACKS;
  return {
    '--fk-slate-card-w': `${width}px`,
    '--fk-slate-info': `${width - 2 * (SLATE_CARD_PAD + SLATE_CARD_BORDER)}px`,
    '--fk-slate-tracks': `${Object.values(rest).map((v) => `${v}px`).join(' ')} minmax(${odds}px, 1fr)`,
  };
};

/** The layout as CSS variables on the Slate grid. */
export const slateVars = () => ({
  '--fk-slate-strip': `${SLATE_STRIP}px`,
  '--fk-slate-strip-gap': `${SLATE_STRIP_GAP}px`,
  '--fk-slate-row-gap': `${SLATE_ROW_GAP}px`,
  '--fk-slate-row-h': `${SLATE_ROW_HEIGHT}px`,
  '--fk-slate-venue-h': `${SLATE_VENUE_HEIGHT}px`,
  '--fk-slate-pad': `${SLATE_CARD_PAD}px`,
  '--fk-slate-info': `${SLATE_INFO_WIDTH}px`,
  '--fk-slate-card-w': `${SLATE_CARD_WIDTH}px`,
  '--fk-slate-note-col': `${SLATE_CARD_WIDTH + SLATE_NOTE_GAP + SLATE_NOTE_MIN}px`,
  '--fk-slate-tracks': Object.values(SLATE_ROW_TRACKS).map((v) => `${v}px`).join(' '),
  '--fk-slate-bet-tracks': betTracks(false),
  '--fk-slate-bet-tracks-tags': betTracks(true),
});

/**
 * FK-157: which of the two looks footykit's own Slate pages draw. true: each match a separate rounded card with a time
 * rail, three across (slateCards.css, the SLATE_CARDS sizes below). false: the tight grid above, as it was before
 * FK-157. This one line is the whole switch. The gauntlet's Slate and every picture are the tight grid either way.
 */
export const SLATE_PAGE_CARDS: boolean = true;
/** FK-157 (calendarkit CK-139): the card's rail, its padding, the room between cards, and the team row's parts, a step
 * bigger than the tight grid's. The name takes the room that is left, at least SLATE_CARDS_NAME_MIN. The strip of games
 * keeps the tight card's size: bigger squares would cut names that are whole there. */
export const SLATE_CARDS_RAIL = 76;
export const SLATE_CARDS_PAD = 8;
export const SLATE_CARDS_GAP = 8;
export const SLATE_CARDS_ROW_GAP = 5;
export const SLATE_CARDS_NAME_MIN = 146;
export const SLATE_CARDS_TRACKS = { at: 14, logo: 32, streak: 31, tags: 36, games: 160, odds: 37 } as const;
/** The narrowest such card that still holds all its parts. */
export const SLATE_CARDS_MIN = SLATE_CARDS_RAIL + 2 * (SLATE_CARDS_PAD + SLATE_CARD_BORDER) + trackSum({ ...SLATE_CARDS_TRACKS, name: SLATE_CARDS_NAME_MIN }) + 6 * (SLATE_CARDS_ROW_GAP - SLATE_ROW_GAP);
/** Columns in `width` px: as many as fit (three on the owner's screen); with notes the tight grid's rule (two there), so
 * a note box keeps its room. */
export const slateCardsColumns = (width: number, notes: boolean) => {
  const fit = Math.max(1, Math.floor((width + SLATE_CARDS_GAP) / (SLATE_CARDS_MIN + SLATE_CARDS_GAP)));
  return notes ? Math.min(fit, Math.max(1, Math.floor(width / (SLATE_CARD_WIDTH + SLATE_NOTE_GAP + SLATE_NOTE_MIN)))) : fit;
};
/** The empty places after the last of `n` cards in `cols` columns (calendarkit CK-184). */
export const slateFreeCells = (n: number, cols: number) => (cols - (n % cols)) % cols;
/** The cards' sizes as CSS variables, beside the tight grid's (slateVars). */
export const slateCardsVars = (cols: number) => {
  const { at, logo, streak, tags, games, odds } = SLATE_CARDS_TRACKS;
  return {
    '--fk-cards-cols': String(cols),
    '--fk-cards-rail': `${SLATE_CARDS_RAIL}px`,
    '--fk-cards-pad': `${SLATE_CARDS_PAD}px`,
    '--fk-cards-gap': `${SLATE_CARDS_GAP}px`,
    '--fk-cards-row-gap': `${SLATE_CARDS_ROW_GAP}px`,
    '--fk-cards-tracks': `${at}px ${logo}px minmax(0, 1fr) ${[streak, tags, games, odds].map((v) => `${v}px`).join(' ')}`,
  };
};

/**
 * "SLATE · 18-11 · Football": the header line across the Slate's top, the same pattern as calendarkit's (CK-10), so a
 * combined Slate reads "SLATE · 18-11 · NBA + Football" — pass every sport shown, in the order shown.
 */
export function slateHeaderLabel(day: string, sports: readonly string[] = ['Football']): string {
  const [, m, d] = day.split('-');
  return `SLATE · ${d}-${m} · ${sports.join(' + ')}`;
}
