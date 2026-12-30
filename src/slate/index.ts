// The Slate's self-contained part, for a host outside footykit (a gauntlet widget): one local day of the followed
// clubs' matches as cards with a note box each. Inputs: the data (loadFootyData), a day, a time zone, a notes store
// (localNotesStore), a width, and the host's choices (teamLink, live). Nothing from footykit's app shell.
// docs/slate-in-gauntlet.md is the guide.

export { loadFootyData, loadSnapshot } from '../data/load';
export type { Model as FootyData } from '../data/model';
export { SNAPSHOT_URL } from '../address';
export { compPageUrl } from '../data/compPage';
export { SlateDay, SlateMatchCard, teamCalendarUrl, type SlateDayProps, type SlateHostProps, type SlateMatchCardProps } from './SlateDay';
// FK-77: the day's list of matches (exact start instants) for a host that mixes them with another sport's games
export { SLATE_DAY_START_HOUR, SLATE_DAY_ZONE, slateDayOf, slateMatches, slatePickedDays, slatePickedMatches, type SlateMatch } from './matches';
// FK-99 (gauntlet GT-33): "My Slate" for a host: the stars' store (the picked matches, fk:picks:v1), to list a day's
// picked matches (slatePickedMatches) and to turn the cards' star on (the `picks` prop)
export { createPicksStore, localPicksStore, parsePicks, PICKS_KEY, usePicked, usePicks, type PicksStore } from './picks';
// FK-149 (gauntlet GT-155): a cup's knockout bracket as plain data; the World Cup's needs its edition (one file)
export { cupBracket, cupBracketComps, type BracketLeg, type BracketRound, type BracketTeam, type BracketTie, type CupBracket } from '../data/cupBracket';
export { loadEdition as loadWorldCup } from '../data/worldcup';
export { matchUrl } from '../data/snapshot';
export {
  createNotesStore,
  DAY_NOTES_KEY,
  EMPTY_NOTE,
  localNotesStore,
  mergeNotes,
  NOTES_KEY,
  parseNotes,
  SAVE_DELAY_MS,
  SLOTS,
  type GameNote,
  type NotesMap,
  type NotesStore,
  type Slot,
  type SlateNotes,
} from './notes';
// FK-114 (calendarkit CK-56): a slot's styled words, and the six colours
export { NOTE_COLORS, segsFor, type NoteFmt, type Seg, type SegStyle } from './richNote';
export { copyColumns, COPY_GAP, COPY_MARGIN, PAGE as COPY_PAGE } from '../components/Copy';
// FK-35: calendarkit's card sizes and header line, for a combined Slate
export { slateHeaderLabel, SLATE_CARD_WIDTH, SLATE_CARD_HEIGHT, SLATE_INFO_WIDTH } from './layout';
