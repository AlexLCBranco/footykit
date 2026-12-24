// FIFA international match windows (men) touching this season: 2026 (the Brasileirão's calendar year) and 2026-27
// (Europe). Researched 2026-11-14, each with its source (secondary sources; FIFA's own
// calendar PDF was not checked). The 2026 windows are confirmed by Alex (2026-11-14); the 2027 ones (all four, read
// 2026-12-24) stay provisional: re-check them against FIFA's calendar before March 2027. In Europe club football stops
// in these windows; the Brasileirão kept playing in 2026, so its matches inside a window are flagged (in 2027 CBF put
// no round in one).
// `leagues`: a stop that is only these leagues' (the 2027 Women's World Cup, played in Brazil: FK-143).

export interface FifaWindow { from: string; to: string; label: string; source: string; provisional?: true; leagues?: string[] }

export const FIFA_WINDOWS: FifaWindow[] = [
  { from: '2026-03-23', to: '2026-03-31', label: 'FIFA window (March 2026)', source: 'https://en.wikipedia.org/wiki/FIFA_International_Match_Calendar' },
  { from: '2026-06-01', to: '2026-07-19', label: 'FIFA World Cup 2026 (release from Jun 1, final Jul 19)', source: 'https://en.wikipedia.org/wiki/2026_FIFA_World_Cup', provisional: true },
  { from: '2026-09-21', to: '2026-10-06', label: 'FIFA window (September–October 2026, merged)', source: 'https://www.si.com/soccer/when-is-next-international-break-2026-dates-schedule' },
  { from: '2026-11-09', to: '2026-11-17', label: 'FIFA window (November 2026)', source: 'https://www.si.com/soccer/when-is-next-international-break-2026-dates-schedule' },
  { from: '2027-03-22', to: '2027-03-30', label: 'FIFA window (March 2027)', source: 'https://www.sportsmole.co.uk/football/england/news/international-break-what-will-the-2027-calendar-look-like_608911.html', provisional: true },
  { from: '2027-06-07', to: '2027-06-15', label: 'FIFA window (June 2027)', source: 'https://en.wikipedia.org/wiki/FIFA_International_Match_Calendar', provisional: true },
  { from: '2027-06-24', to: '2027-07-25', label: "Women's World Cup in Brazil: the Brasileirão stops until 28 July", source: 'https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro-serie-a/a/conselho-tecnico-cbf-apresenta-novidades-do-brasileirao-de-2027', leagues: ['bra.1'] },
  { from: '2027-09-20', to: '2027-10-05', label: 'FIFA window (September–October 2027, merged)', source: 'https://en.wikipedia.org/wiki/FIFA_International_Match_Calendar', provisional: true },
  { from: '2027-11-08', to: '2027-11-16', label: 'FIFA window (November 2027)', source: 'https://en.wikipedia.org/wiki/FIFA_International_Match_Calendar', provisional: true },
];
