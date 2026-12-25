// Which ESPN competitions footykit shows, and the short code shown on hover beside each match's competition logo.
// Codes are footykit's own labels (not facts about the competitions), so they need no source.
// Friendlies and pre-season trophies are left out: they are not part of a club's season and would crowd the calendar.

export type CompKind = 'league' | 'cup' | 'continental' | 'state' | 'super';

/** FK-146: the continent a competition belongs to (the Focus switch in the top bar). "both" = clubs of both play in it, so
 * it always shows. */
export type CompSide = 'europe' | 'south-america' | 'both';

export interface CompInfo { code: string; name: string; kind: CompKind; side: CompSide }

export const COMPETITIONS: Record<string, CompInfo> = {
  'eng.1': { code: 'PL', name: 'Premier League', kind: 'league', side: 'europe' },
  'esp.1': { code: 'LL', name: 'LaLiga', kind: 'league', side: 'europe' },
  'ita.1': { code: 'SA', name: 'Serie A', kind: 'league', side: 'europe' },
  'ger.1': { code: 'BL', name: 'Bundesliga', kind: 'league', side: 'europe' },
  'fra.1': { code: 'L1', name: 'Ligue 1', kind: 'league', side: 'europe' },
  'bra.1': { code: 'BR', name: 'Brasileirão', kind: 'league', side: 'south-america' },
  'eng.fa': { code: 'FAC', name: 'FA Cup', kind: 'cup', side: 'europe' },
  'eng.league_cup': { code: 'EFL', name: 'EFL Cup', kind: 'cup', side: 'europe' },
  'esp.copa_del_rey': { code: 'CDR', name: 'Copa del Rey', kind: 'cup', side: 'europe' },
  'ita.coppa_italia': { code: 'CI', name: 'Coppa Italia', kind: 'cup', side: 'europe' },
  'ger.dfb_pokal': { code: 'DFB', name: 'DFB-Pokal', kind: 'cup', side: 'europe' },
  'fra.coupe_de_france': { code: 'CDF', name: 'Coupe de France', kind: 'cup', side: 'europe' },
  'bra.copa_do_brazil': { code: 'CDB', name: 'Copa do Brasil', kind: 'cup', side: 'south-america' },
  'bra.copa_do_nordeste': { code: 'CNE', name: 'Copa do Nordeste', kind: 'cup', side: 'south-america' },
  'uefa.champions': { code: 'UCL', name: 'Champions League', kind: 'continental', side: 'europe' },
  'uefa.champions_qual': { code: 'UCLQ', name: 'Champions League qualifying', kind: 'continental', side: 'europe' },
  'uefa.europa': { code: 'UEL', name: 'Europa League', kind: 'continental', side: 'europe' },
  'uefa.europa_qual': { code: 'UELQ', name: 'Europa League qualifying', kind: 'continental', side: 'europe' },
  'uefa.europa.conf': { code: 'UECL', name: 'Conference League', kind: 'continental', side: 'europe' },
  'uefa.europa.conf_qual': { code: 'UECLQ', name: 'Conference League qualifying', kind: 'continental', side: 'europe' },
  'conmebol.libertadores': { code: 'LIB', name: 'Libertadores', kind: 'continental', side: 'south-america' },
  'conmebol.sudamericana': { code: 'SUD', name: 'Sudamericana', kind: 'continental', side: 'south-america' },
  'bra.camp.carioca': { code: 'CAR', name: 'Carioca', kind: 'state', side: 'south-america' },
  'bra.camp.paulista': { code: 'PAU', name: 'Paulista', kind: 'state', side: 'south-america' },
  'bra.camp.mineiro': { code: 'MIN', name: 'Mineiro', kind: 'state', side: 'south-america' },
  'bra.camp.gaucho': { code: 'GAU', name: 'Gaúcho', kind: 'state', side: 'south-america' },
  'eng.charity': { code: 'CS', name: 'Community Shield', kind: 'super', side: 'europe' },
  'esp.super_cup': { code: 'SCE', name: 'Supercopa de España', kind: 'super', side: 'europe' },
  'ita.super_cup': { code: 'SCI', name: 'Supercoppa Italiana', kind: 'super', side: 'europe' },
  'ger.super_cup': { code: 'SCG', name: 'DFL-Supercup', kind: 'super', side: 'europe' },
  'fra.super_cup': { code: 'TDC', name: 'Trophée des Champions', kind: 'super', side: 'europe' },
  'bra.supercopa_do_brazil': { code: 'SCB', name: 'Supercopa do Brasil', kind: 'super', side: 'south-america' },
  'uefa.super_cup': { code: 'USC', name: 'UEFA Super Cup', kind: 'super', side: 'europe' },
  'conmebol.recopa': { code: 'REC', name: 'Recopa', kind: 'super', side: 'south-america' },
  'fifa.intercontinental_cup': { code: 'FIC', name: 'Intercontinental Cup', kind: 'super', side: 'both' },
  'fifa.cwc': { code: 'CWC', name: 'Club World Cup', kind: 'super', side: 'both' },
};

/** Left out on purpose. Any other slug the feeds carry is kept under a generic code and listed by the snapshot job. */
export const DROPPED = (slug: string) => slug === 'club.friendly' || slug.startsWith('friendly.') || slug === 'esp.joan_gamper';

export function compInfo(slug: string, espnName?: string): CompInfo {
  return COMPETITIONS[slug] ?? { code: slug.split('.').pop()!.slice(0, 4).toUpperCase(), name: espnName ?? slug, kind: 'cup', side: 'both' };
}

/** FK-146: a competition's side. One not listed above (the World Cup, a new slug in the feeds) is "both": never hidden. */
export const sideOf = (slug: string): CompSide => COMPETITIONS[slug]?.side ?? 'both';
