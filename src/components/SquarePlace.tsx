import { ordinal } from '../data/tags';

/** FK-151: " 7th" after the opponent's code in a league table's game square: its place in the table the square sits in
 * (none before the first game). */
export function SquarePlace({ place }: { place?: number }) {
  return place ? <span className="fk-usq-place" data-testid="square-place"> {ordinal(place)}</span> : null;
}
