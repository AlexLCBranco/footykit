// FK-84: transfer deadline days (the last day of a registration window: clubs can't sign players after it until the
// next window opens). The schedule feed doesn't carry them, so they are written here by hand, each with its source.
// Researched 2026-12-06 from secondary sources unless the source is the league's own site; for Alex to confirm.
// Left out on purpose: LaLiga's January 2027 close (sources say Feb 1 or Feb 2), the Bundesliga's summer 2026 close
// (premierleague.com says Sep 1, a tracker says Aug 31: listed with the others on Sep 1 as the official page says),
// and the Brasileirão's 2026 windows (not found).

export interface TransferDeadline {
  /** the deadline's day (the leagues' own local day) */
  date: string;
  /** the leagues whose window shuts that day (league slugs) */
  leagues: string[];
  /** what comes next, in plain words: "until January" */
  until: string;
  source: string;
  /** sources disagree or were not official: re-check before relying on it */
  provisional?: true;
}

export const TRANSFER_DEADLINES: TransferDeadline[] = [
  { date: '2026-09-01', leagues: ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'], until: 'until January', source: 'https://www.premierleague.com/en/news/4698998/summer-2026-transfer-deadline-day-everything-you-need-to-know' },
  { date: '2027-02-01', leagues: ['eng.1', 'ita.1', 'ger.1', 'fra.1'], until: 'until the summer', source: 'https://thefootballtransferdesk.com/windows/january-2027', provisional: true },
  { date: '2027-03-02', leagues: ['bra.1'], until: 'until July', source: 'https://www.cnnbrasil.com.br/esportes/futebol/cbf-divulga-calendario-de-2027-com-paralisacao-para-copa-feminina-veja/', provisional: true },
];
