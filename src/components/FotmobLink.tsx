// FK-167: the line with a competition's FotMob link, right under the "Source:" line of every competition page (its own
// line, because FotMob is not where the page's rules or numbers come from). Nothing for a competition without a number.

import { fotmobComp } from '../../config/fotmob';

export function FotmobCompLine({ comp }: { comp: string }) {
  const l = fotmobComp(comp);
  if (!l) return null;
  return <p className="fk-ucl-src">See more: <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.tip} data-testid="fotmob-comp">FotMob ↗</a></p>;
}
