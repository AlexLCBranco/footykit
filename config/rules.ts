// FK-128: each competition's rules for one edition, in words a 5-year-old reads once (CLAUDE.md), one line per answer.
// Researched 2026-12-16 for the editions being played now; for Alex to confirm. Nothing is invented (PROJECT.md): every
// line comes from the edition's sources below; a line the sources did not confirm is marked `unsure` and is shown grey
// as "not confirmed". Lines that a simulator already holds (two-game rounds, play-off pairs, group rules, best thirds,
// league places and tie-breakers) are not written here: src/data/rules.ts builds them from the same config the
// simulators and tables read.
// Key: `<ESPN slug>@<edition>`. An edition not in this list shows "not written here yet" (tests/rules.test.ts prints
// the list of those).

export interface RuleLine {
  text: string;
  /** the sources did not confirm it: shown grey, "not confirmed" */
  unsure?: true;
}

export interface RulesEntry {
  /** one list per question (src/data/rules.ts RULE_QUESTIONS); lines built from shared config come first */
  lines: Partial<Record<'shape' | 'rounds' | 'level' | 'away' | 'tiebreak' | 'places' | 'draw' | 'unusual', RuleLine[]>>;
  /** a domestic cup's rounds in order: how many games each has comes from config/domesticCups.ts `twoLeg` (the list
   *  the bracket and the simulator read), matched by ESPN's round name */
  cupRounds?: { name: string; espn?: string[]; home?: string; unsure?: true }[];
  sources: string[];
  /** YYYY-MM-DD */
  checked: string;
}

const CHECKED = '2026-12-16';
const t = (text: string): RuleLine => ({ text });
const maybe = (text: string): RuleLine => ({ text, unsure: true });

const AWAY_SAME = t('Away goals do not count extra. A goal away from home is worth the same as a goal at home.');
const UCL_REGS = 'https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27-Online';

export const RULES: Record<string, RulesEntry> = {
  'uefa.champions@2026-27': {
    lines: {
      shape: [
        t('First a league phase, then knockouts.'),
        t('36 clubs in one big table. Each club plays 8 different clubs: 4 at home, 4 away.'),
        t('A win gives 3 points. A draw gives 1 point. A defeat gives 0.'),
      ],
      rounds: [
        t('Play-offs: 2 games. The club ranked 9th to 16th plays the second game at home.'),
        t('Round of 16: 2 games. The club ranked 1st to 8th plays the second game at home.'),
        t('Quarter-finals: 2 games. A club ranked 1st to 4th plays the second game at home.'),
        t('Semi-finals: 2 games. The club ranked 1st or 2nd plays the second game at home.'),
        t('A club that knocks out a higher-ranked club takes that club\'s ranking for the next rounds.'),
        t('Final: 1 game, at a ground picked before the season: the Metropolitano in Madrid, on 5 June 2027.'),
      ],
      level: [
        t('Goals of the 2 games are added up. More goals goes through.'),
        t('Level after the 2 games? 30 minutes more (extra time), then penalties.'),
        t('Final level after 90 minutes? 30 minutes more, then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [
        t('The rest of the path is fixed: there is no new draw for the quarter-finals or the semi-finals.'),
        t('League phase: clubs from the same country do not play each other (UEFA says "in principle").'),
        maybe('Knockouts: clubs from the same country can meet. The rules list no limit, but do not say it in words.'),
      ],
    },
    sources: [UCL_REGS, 'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Champions_League'],
    checked: CHECKED,
  },
  // FK-136 / FK-137 (researched 2026-12-18): UEFA's 2026/27 regulations, Art. 16–21, each article read
  'uefa.europa@2026-27': {
    lines: {
      shape: [
        t('First a league phase, then knockouts.'),
        t('36 clubs in one big table. Each club plays 8 different clubs: 4 at home, 4 away.'),
        t('A win gives 3 points. A draw gives 1 point. A defeat gives 0.'),
      ],
      rounds: [
        t('Play-offs: 2 games. The club ranked 9th to 16th plays the second game at home.'),
        t('Round of 16: 2 games. The club ranked 1st to 8th plays the second game at home.'),
        t('Quarter-finals: 2 games. A club ranked 1st to 4th plays the second game at home.'),
        t('Semi-finals: 2 games. The club ranked 1st or 2nd plays the second game at home.'),
        t('Final: 1 game, at a ground picked before the season: the Waldstadion in Frankfurt, on 26 May 2027.'),
      ],
      level: [
        t('Goals of the 2 games are added up. More goals goes through.'),
        t('Level after the 2 games? 30 minutes more (extra time), then penalties.'),
        t('Final level after 90 minutes? 30 minutes more, then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [
        t('The rest of the path is fixed: there is no new draw for the quarter-finals or the semi-finals.'),
        t('League phase: a club never plays a club from its own country, and plays at most 2 clubs from any one other country.'),
        t('League phase: 4 pots of 9 clubs. Each club plays 2 clubs from each pot, one at home and one away.'),
        maybe('Knockouts: clubs from the same country can meet. The rules list no limit, but do not say it in words.'),
      ],
    },
    sources: [
      'https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27-Online',
      'https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-19-Draw-system-knockout-phase-Online',
      'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Europa_League',
    ],
    checked: '2026-12-18',
  },
  'uefa.europa.conf@2026-27': {
    lines: {
      shape: [
        t('First a league phase, then knockouts.'),
        t('36 clubs in one big table. Each club plays 6 different clubs: 3 at home, 3 away.'),
        t('A win gives 3 points. A draw gives 1 point. A defeat gives 0.'),
      ],
      rounds: [
        t('Play-offs: 2 games. The club ranked 9th to 16th plays the second game at home.'),
        t('Round of 16: 2 games. The club ranked 1st to 8th plays the second game at home.'),
        maybe('Quarter-finals: 2 games. A club ranked 1st to 4th plays the second game at home.'),
        maybe('Semi-finals: 2 games. The club ranked 1st or 2nd plays the second game at home.'),
        t('Final: 1 game, at a ground picked before the season: Beşiktaş Stadium in Istanbul, on 2 June 2027.'),
      ],
      level: [
        t('Goals of the 2 games are added up. More goals goes through.'),
        t('Level after the 2 games? 30 minutes more (extra time), then penalties.'),
        t('Final level after 90 minutes? 30 minutes more, then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [
        t('The rest of the path is fixed: there is no new draw for the quarter-finals or the semi-finals.'),
        t('League phase: 6 pots of 6 clubs. Each club plays one club from each pot: 3 at home and 3 away.'),
        t('League phase: a club never plays a club from its own country, and plays at most 2 clubs from any one other country.'),
        t('Knockouts: clubs from the same country can meet.'),
      ],
    },
    sources: [
      'https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27-Online',
      'https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-19-Draw-system-knockout-phase-Online',
      'https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Conference_League_knockout_phase',
    ],
    checked: '2026-12-18',
  },
  'conmebol.libertadores@2026': {
    lines: {
      shape: [
        t('47 teams from 10 South American countries.'),
        t('First 3 rounds to get into the groups. Then 8 groups of 4 teams. Then knockouts, from the round of 16 to the final.'),
      ],
      rounds: [
        t('Round of 16, quarter-finals and semi-finals: 2 games each, one at each team\'s ground.'),
        t('The better-ranked team plays the second game at home. Group winners are ranked 1st to 8th, runners-up 9th to 16th.'),
        t('Final: 1 game, at a ground CONMEBOL picked before: Estadio Centenario in Montevideo, on 28 November 2026.'),
      ],
      level: [
        t('Level after the 2 games (goals added up)? No extra time: penalties straight away.'),
        t('Final level after 90 minutes? 30 minutes more (extra time), then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [
        t('Groups: no two teams from the same country in one group (teams coming from the first rounds can be the exception).'),
        t('The round of 16 is drawn. After that the path is fixed: no new draws.'),
        t('In the round of 16, teams from the same country, or from the same group, can meet.'),
      ],
      unusual: [t('New in 2026: in the groups, the games between the level teams now count first, before goal difference.')],
    },
    sources: ['https://en.wikipedia.org/wiki/2026_Copa_Libertadores', 'https://en.wikipedia.org/wiki/2026_Copa_Libertadores_group_stage', 'https://en.wikipedia.org/wiki/2026_Copa_Libertadores_final_stages'],
    checked: CHECKED,
  },
  'conmebol.sudamericana@2026': {
    lines: {
      shape: [
        t('44 teams from 10 South American countries.'),
        t('First 1 round to get into the groups. Then 8 groups of 4 teams. Then knockouts: play-offs, round of 16, up to the final.'),
      ],
      rounds: [
        t('Play-offs: 2 games. A group\'s 2nd-placed team plays a team that came 3rd in a Libertadores group. The 2nd-placed team plays the second game at home.'),
        t('Round of 16: 2 games. Group winners play the play-off winners. The group winner plays the second game at home.'),
        t('Quarter-finals and semi-finals: 2 games each. The better-ranked team plays the second game at home.'),
        t('Final: 1 game, at a ground CONMEBOL picked before: Estadio Metropolitano Roberto Meléndez in Barranquilla, on 21 November 2026.'),
      ],
      level: [
        t('Level after the 2 games (goals added up)? No extra time: penalties straight away.'),
        t('Final level after 90 minutes? 30 minutes more (extra time), then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [
        t('Groups: no two teams from the same country in one group.'),
        t('The round of 16 is drawn. After that the path is fixed: no new draws.'),
        t('In the round of 16, teams from the same country, or from the same group, can meet.'),
      ],
    },
    sources: ['https://en.wikipedia.org/wiki/2026_Copa_Sudamericana', 'https://en.wikipedia.org/wiki/2026_Copa_Sudamericana_final_stages', 'https://en.wikipedia.org/wiki/2026_Copa_Sudamericana_first_stage'],
    checked: CHECKED,
  },
  // FK-143, 2027: only what the sources say; the rest is a grey "not confirmed" line
  'conmebol.libertadores@2027': {
    lines: {
      shape: [
        t('47 teams from 10 South American countries.'),
        t('First 3 rounds to get into the groups, from 2 February. Then the groups, from 6 April to 27 May. Then knockouts, up to the final.'),
      ],
      rounds: [t('Final: on 27 November 2027.'), maybe('Where the final is played.')],
      tiebreak: [maybe('How two teams with the same points in a group are put in order. In 2026 the games between them counted first.')],
      places: [maybe('1st and 2nd in each group. In 2026 they went to the round of 16.')],
      away: [maybe('Whether a goal away from home counts extra. In 2026 it did not.')],
      draw: [t('The groups are drawn on 17 March 2027.'), t('The round of 16 is drawn on 2 June 2027.')],
    },
    sources: ['https://en.wikipedia.org/wiki/2027_Copa_Libertadores', 'https://en.wikipedia.org/wiki/2027_Copa_Libertadores_qualifying_stages', 'https://en.wikipedia.org/wiki/2027_Copa_Sudamericana'],
    checked: '2026-12-24',
  },
  'conmebol.sudamericana@2027': {
    lines: {
      shape: [t('First 1 round to get into the groups, from 23 February. Then the groups, from 6 April to 27 May. Then knockouts: play-offs in July, the round of 16, up to the final.')],
      rounds: [t('Final: on 20 November 2027, at Estadio Ramón Tahuichi Aguilera in Santa Cruz de la Sierra, Bolivia.')],
      tiebreak: [maybe('How two teams with the same points in a group are put in order. In 2026 the games between them counted first.')],
      places: [t('The winner of the cup plays in the Copa Libertadores groups in 2028.'), maybe('1st and 2nd in each group. In 2026, 1st went to the round of 16 and 2nd to the play-offs.')],
      away: [maybe('Whether a goal away from home counts extra. In 2026 it did not.')],
      draw: [t('The groups are drawn on 17 March 2027.'), t('The round of 16 is drawn on 2 June 2027.')],
      unusual: [t('New in 2027: round 1 is 2 games again, not 1.')],
    },
    sources: ['https://en.wikipedia.org/wiki/2027_Copa_Sudamericana', 'https://en.wikipedia.org/wiki/2027_Copa_Sudamericana_first_stage', 'https://gol.conmebol.com/sudamericana/en/news/conmebol-sudamericana-2027-preliminary-stage-draw-guidelines'],
    checked: '2026-12-24',
  },
  'fifa.world@2026': {
    lines: {
      shape: [
        t('48 teams in 12 groups of 4.'),
        t('In its group, each team plays the other 3 teams once.'),
        t('Then knockouts: round of 32, round of 16, quarter-finals, semi-finals, final.'),
      ],
      rounds: [
        t('Every knockout round is 1 game. The winner goes on, the loser goes home.'),
        t('The two teams that lose the semi-finals play one more game, for 3rd place.'),
      ],
      level: [
        t('A group game can end level: a draw, 1 point each.'),
        t('A knockout game level after 90 minutes? 30 minutes more (extra time), then penalties.'),
      ],
      draw: [
        t('The whole path is fixed before the start: each knockout game is set by group places.'),
        t('Which group winner meets which 3rd-placed team depends on which 8 groups send their 3rd-placed team through. FIFA has a table for all 495 cases.'),
        t('Groups: no two teams from the same continent, except Europe: every group has one or two European teams.'),
      ],
      unusual: [
        t('48 teams, not 32 as before, so there is a new round: the round of 32.'),
        t('The top 2 teams in FIFA\'s ranking (Spain and Argentina) cannot meet before the final if they both win their groups. The same for France and England.'),
      ],
    },
    sources: ['https://digitalhub.fifa.com/m/636f5c9c6f29771f/original/FWC2026_regulations_EN.pdf', 'https://inside.fifa.com/en/news/procedures-final-draw-world-cup-2026-revealed'],
    checked: CHECKED,
  },
  'eng.1@2026-27': {
    lines: {
      unusual: [t('New this season: 4 breaks for national-team games, not 5. One of them is 3 weeks long, from late September to early October.')],
    },
    sources: ['https://resources.premierleague.pulselive.com/premierleague/document/2026/07/31/8a890ff9-176c-4364-a8ff-e08f995e2c86/TM2040_PL-Handbook-and-Collateral-2026-27_Digital_31.07.pdf', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_Premier_League'],
    checked: CHECKED,
  },
  'esp.1@2026-27': {
    lines: {},
    sources: ['https://rfef.es/sites/default/files/2025-11/20251112_Reglamento_de_Competiciones_2025.pdf', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_La_Liga'],
    checked: CHECKED,
  },
  'ita.1@2026-27': {
    lines: {
      rounds: [
        t('Level on points for 1st after the last game? The two teams play 1 more game, at the better-placed team\'s ground. Level after 90 minutes? No extra time: penalties straight away.'),
        t('Level on points for 17th, the last safe place? The two teams play 2 more games. The better-placed team plays the second game at home. More goals over the 2 games stays up. Level? No extra time: penalties straight away.'),
      ],
      away: [AWAY_SAME],
      unusual: [t('No extra game if one of the level teams plays in a European final: then the list for teams with the same points decides.')],
    },
    sources: ['https://files.figc.it/version/c:ZmUzYzk0MzUtMzU0Zi00:YTk3YzZiZGEtYmExYi00/244%20-%20Deroga%20art.%2051%20NOIF%20-%20Determinazione%20classifica%20Campionato%20Serie%20A%20ss%202026%20-%202027.pdf', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_Serie_A'],
    checked: CHECKED,
  },
  'ger.1@2026-27': {
    lines: {
      rounds: [
        t('16th plays 2 more games against the team 3rd in the 2. Bundesliga (the league below), on 27 and 31 May 2027. The winner plays in the Bundesliga next season.'),
        t('The club that had fewer free days before the first game plays the second game at home. Same number? Lots decide.'),
      ],
      level: [t('Level after those 2 games (goals added up)? 30 minutes more (extra time), then penalties.')],
      away: [AWAY_SAME],
    },
    sources: ['https://media.bundesliga-gruppe.de/sites/2/2026/08/Spielordnung-SpOL-2026-08-04-Stand.pdf', 'https://www.bundesliga.com/en/faq/what-are-the-rules-and-regulations-of-soccer/how-does-promotion-and-relegation-work-in-the-bundesliga-10645'],
    checked: CHECKED,
  },
  'fra.1@2026-27': {
    lines: {
      rounds: [
        t('16th plays 2 more games against the winner of the Ligue 2 play-offs, on 3 and 6 June 2027. The winner plays in Ligue 1 next season.'),
        maybe('The Ligue 1 club plays the second game at home.'),
      ],
      level: [maybe('Level after those 2 games (goals added up)? 30 minutes more (extra time), then penalties.')],
      away: [maybe('Away goals do not count extra.')],
      unusual: [t('No games in the middle of the week this season. The break: after the games of 13 December, the next ones are on 3 January 2027.')],
    },
    sources: ['https://www.lfp.fr/assets/26_27_LFP_STATUTS_REGLEMENTS_08_09_2026_f2aaaaa325.pdf', 'https://ligue1.com/fr/articles/l1_article_3793-', 'https://ligue1.com/fr/articles/l1_article_4679-barrages-25-26-toutes-les-infos'],
    checked: CHECKED,
  },
  'bra.1@2026': {
    lines: {
      shape: [t('In the last round, every game that matters for the title, the drop or the Libertadores places starts at the same time.')],
      places: [
        t('The Copa do Brasil winner also gets a Libertadores groups place. The runner-up gets a place in its qualifying rounds.'),
        t('A club that already has a place keeps one. The spare place passes to the next club down the table that has none.'),
      ],
      unusual: [t('New in 2026: the top 5 (not the top 4) go to the Libertadores.')],
    },
    sources: ['https://stcbfsiteprdimgbrs.blob.core.windows.net/img-site/cdn/REC_Brasileiro_SA_rie_A_2026_v15_12_2025_final_02692c1077.pdf', 'https://en.wikipedia.org/wiki/2026_Campeonato_Brasileiro_S%C3%A9rie_A'],
    checked: CHECKED,
  },
  'bra.1@2027': {
    lines: {
      places: [
        t('The Copa do Brasil winner also gets a Libertadores groups place. The runner-up gets a place in its qualifying rounds.'),
        t('These places are the same as in 2026.'),
        maybe('A club that already has a place keeps one. The spare place passes to the next club down the table that has none (the 2026 rule).'),
      ],
      unusual: [
        t('3 or more teams level on points, wins, goal difference and goals? Their games against each other do not count: fewer red cards decides.'),
        t('The league stops for the Women\'s World Cup in Brazil, from 24 June to 25 July. It starts again on 28 July.'),
        t('No games on the days national teams play.'),
      ],
    },
    sources: ['https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro-serie-a/a/conselho-tecnico-cbf-apresenta-novidades-do-brasileirao-de-2027', 'https://exame.com/esporte/brasileirao-2027-veja-o-que-muda-no-regulamento-da-serie-a/', 'https://pt.wikipedia.org/wiki/Campeonato_Brasileiro_de_Futebol_de_2027_-_S%C3%A9rie_A'],
    checked: '2026-12-24',
  },
  'eng.fa@2026-27': {
    lines: {
      shape: [t('A knockout cup: lose once and you are out.'), t('743 teams, from every level of English football.'), t('Premier League clubs join in the third round.')],
      rounds: [maybe('First round to quarter-finals: the club drawn first plays at home.')],
      level: [
        t('Level after 90 minutes? 30 minutes more (extra time), then penalties.'),
        t('Only in the 6 qualifying rounds before the first round (small clubs): a level game is played again, at the other club\'s ground.'),
      ],
      draw: [t('A new draw before every round.'), t('The qualifying rounds are drawn by region, so small clubs travel less.')],
      unusual: [t('No replays in the main rounds (since 2024-25): a level game is decided on the day.')],
    },
    cupRounds: [
      { name: 'First round to fifth round', espn: ['First Round', 'Second Round', 'Third Round', 'Fourth Round', 'Fifth Round'] },
      { name: 'Quarter-finals', espn: ['Quarterfinals'] },
      { name: 'Semi-finals', espn: ['Semifinals'], home: 'At a ground the FA picks.' },
      { name: 'Final', espn: ['Final'], home: 'At Wembley Stadium, London, on 22 May 2027.' },
    ],
    sources: ['https://www.thefa.com/-/media/thefacom-new/files/competitions/2026-27/rules/rules-of-the-fa-challenge-cup-2026-27.ashx', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_FA_Cup'],
    checked: CHECKED,
  },
  'eng.league_cup@2026-27': {
    lines: {
      shape: [
        t('A knockout cup for the 92 clubs of the Premier League and the 3 English leagues below it.'),
        t('Premier League clubs not in Europe join in round 2. The 9 in Europe join in round 3.'),
      ],
      rounds: [maybe('Before the semi-finals, the club drawn first plays at home (most of the time).')],
      level: [
        maybe('Level after 90 minutes before the semi-finals? No extra time: penalties straight away.'),
        maybe('Semi-finals level after the 2 games? Penalties. The sources do not agree on whether 30 minutes of extra time come first.'),
        maybe('Final level after 90 minutes? 30 minutes more (extra time), then penalties.'),
      ],
      away: [maybe('Semi-finals: away goals do not count extra (said in 2019; not found for this season).')],
      draw: [maybe('A new draw before every round.'), t('Rounds 1 and 2 are drawn in a North half and a South half, so clubs travel less. Round 3 is not split.')],
      unusual: [t('This season starts with a preliminary round of 4 clubs, because 9 Premier League clubs play in Europe and join later.')],
    },
    cupRounds: [
      { name: 'Preliminary round', espn: ['Preliminary Round'] },
      { name: 'Rounds 1 to 4', espn: ['First Round', 'Second Round', 'Third Round', 'Fourth Round'] },
      { name: 'Quarter-finals', espn: ['Quarterfinals'] },
      { name: 'Semi-finals', espn: ['Semifinals'] },
      { name: 'Final', espn: ['Final'], home: 'At Wembley Stadium, London, on 21 March 2027.' },
    ],
    sources: ['https://www.efl.com/competitions/carabao-cup/about-the-carabao-cup', 'https://www.efl.com/news/2026/july/29/carabao-cup-preliminary-round--all-you-need-to-know/', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_EFL_Cup'],
    checked: CHECKED,
  },
  'esp.copa_del_rey@2026-27': {
    lines: {
      shape: [
        t('A knockout cup: lose once and you are out.'),
        t('126 clubs, from every level of Spanish football.'),
        t('The 4 clubs playing the Spanish Super Cup join in the round of 32. The other LaLiga clubs join in the first round.'),
      ],
      level: [
        t('One game level after 90 minutes? 30 minutes more (extra time), then penalties.'),
        t('Two games: the goals are added up. Level? 30 minutes more, then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [t('A new draw before every round.'), t('Early rounds: clubs are grouped by region, and small clubs are drawn against big clubs.')],
    },
    cupRounds: [
      { name: 'Preliminary round', espn: ['Qualifying Round'], home: 'The rules say both "1 game" and "2 games" for this round.', unsure: true },
      { name: 'First round to quarter-finals', espn: ['First Round', 'Second Round', 'Round of 32', 'Round of 16', 'Quarterfinals'], home: 'The club from the lower league plays at home. Same league? The club drawn first.' },
      { name: 'Semi-finals', espn: ['Semifinals'], home: 'The club drawn first plays the first game at home.' },
      { name: 'Final', espn: ['Final'], home: 'At La Cartuja stadium in Seville, on 24 April 2027.' },
    ],
    sources: ['https://rfef.es/sites/default/files/2026-07/5._Torneos_Federacion.pdf', 'https://rfef.es/en/noticias/La-Cartuja-Stadium-in-Seville-to-Host-the-Next-Three-Copa-del-Rey-MAPFRE-Finals'],
    checked: CHECKED,
  },
  'ita.coppa_italia@2026-27': {
    lines: {
      shape: [
        t('A knockout cup: lose once and you are out.'),
        t('44 clubs. The 8 best Serie A clubs of last season join in the round of 16. The other 12 Serie A clubs join in the first round.'),
      ],
      level: [
        t('One game before the semi-finals level after 90 minutes? No extra time: penalties straight away.'),
        t('Semi-finals level after the 2 games (goals added up)? 30 minutes more (extra time), then penalties.'),
        t('Final level after 90 minutes? 30 minutes more, then penalties.'),
      ],
      away: [AWAY_SAME],
      draw: [
        t('No draw each round: the whole bracket is set before the start, like a tennis tournament.'),
        t('The best clubs of last season get the best places in it, so they meet late.'),
      ],
    },
    cupRounds: [
      { name: 'Preliminary round to quarter-finals', espn: ['Preliminary Round', 'First Round', 'Second Round', 'Round of 16', 'Quarterfinals'], home: 'The club with the better place in the bracket plays at home.' },
      { name: 'Semi-finals', espn: ['Semifinals'], home: 'The club with the better place in the bracket plays the second game at home.' },
      { name: 'Final', espn: ['Final'], home: 'At the Stadio Olimpico in Rome, on 19 May 2027.' },
    ],
    sources: ['https://img.legaseriea.it/vimages/6654a871/253%20-%20Regolamento%20Coppa%20Italia%20Frecciarossa%202024-2027.pdf', 'https://www.calcioefinanza.it/2025/12/04/ci-sono-supplementari-coppa-italia/', 'https://en.wikipedia.org/wiki/2026%E2%80%9327_Coppa_Italia'],
    checked: CHECKED,
  },
  'ger.dfb_pokal@2026-27': {
    lines: {
      shape: [
        t('A knockout cup: lose once and you are out.'),
        t('64 teams: every club of the Bundesliga and the 2. Bundesliga, and smaller clubs. All of them start in round 1.'),
        t('5 rounds, then the final.'),
      ],
      level: [t('Level after 90 minutes? 30 minutes more (extra time), then penalties. The same in every round, the final too.')],
      draw: [t('A new draw before every round.'), t('Rounds 1 and 2: two pots, small clubs and big clubs. Each game is one club from each pot.')],
    },
    cupRounds: [
      { name: 'Rounds 1 and 2', espn: ['First Round', 'Second Round'], home: 'The small club plays at home.' },
      { name: 'Round of 16, quarter-finals, semi-finals', espn: ['Round of 16', 'Quarterfinals', 'Semifinals'], home: 'The club drawn first plays at home. A small club always plays at home against a big one.' },
      { name: 'Final', espn: ['Final'], home: 'In Berlin, on 29 May 2027.' },
    ],
    sources: ['https://assets.dfb.de/uploads/000/328/557/original_Heft_04_Spielordnung_Schiedsrichterordnung_20251128.pdf', 'https://www.dfb.de/maenner/wettbewerbe/dfb-pokal/wettbewerbsinformationen'],
    checked: CHECKED,
  },
  'fra.coupe_de_france@2026-27': {
    lines: {
      shape: [t('A knockout cup open to every club in France: 14 rounds.'), t('Ligue 1 clubs join in the round of 64, on 19 and 20 December 2026.')],
      level: [t('Level after 90 minutes? No extra time: penalties straight away.'), t('Final level after 90 minutes? 30 minutes more (extra time), then penalties.')],
      draw: [t('A new draw before every round.'), t('Up to the round of 64, the draw is in groups by region. From the round of 32, any club can get any club.')],
    },
    cupRounds: [
      { name: 'Every round before the final', espn: ['Seventh Round', 'Round of 64', 'Round of 32', 'Round of 16', 'Quarterfinals', 'Semifinals'], home: 'The club drawn first plays at home. But if the club drawn second plays two leagues lower, it plays at home.' },
      { name: 'Final', espn: ['Final'], home: 'At the Stade de France, on 15 May 2027.' },
    ],
    sources: ['https://fr.wikipedia.org/wiki/Coupe_de_France_de_football_2026-2027', 'https://fr.wikipedia.org/wiki/Coupe_de_France_de_football'],
    checked: CHECKED,
  },
  'bra.copa_do_brazil@2026': {
    lines: {
      shape: [t('A knockout cup: lose a round and you are out.'), t('126 clubs, 9 rounds. The 20 Série A clubs join in round 5.')],
      level: [
        t('One game level after 90 minutes? No extra time: penalties straight away. The final too.'),
        t('Two games: the goals are added up. Level? No extra time: penalties straight away.'),
      ],
      away: [AWAY_SAME],
      draw: [t('Round 5: the 16 best clubs of the national ranking are drawn against the next 16.'), t('From round 5 to the semi-finals, who plays who is drawn.')],
      unusual: [t('New in 2026: the final is 1 game, not 2, for the first time. Rounds 1 to 4 are 1 game each.')],
    },
    cupRounds: [
      { name: 'Rounds 1 to 4', espn: ['First Round', 'Second Round', 'Third Round', 'Fourth Round'], home: 'Who plays at home is drawn, or set by the bracket.' },
      { name: 'Round 5, round of 16, quarter-finals, semi-finals', espn: ['Fifth Round', 'Round of 16', 'Quarterfinals', 'Semifinals'], home: 'Who plays the second game at home is drawn.' },
      { name: 'Final', espn: ['Final'], home: 'At Arena Mané Garrincha in Brasília, on 6 December 2026.' },
    ],
    sources: ['https://stcbfsiteprdimgbrs.blob.core.windows.net/img-site/cdn/REC_Copa_do_Brasil_2026_66989a5426.pdf', 'https://www.cbf.com.br/futebol-brasileiro/noticias/copa-brasil-masculino/a/brasilia-recebe-final-da-copa-do-brasil-2026'],
    checked: CHECKED,
  },
  'bra.copa_do_brazil@2027': {
    lines: {
      shape: [t('A knockout cup: lose a round and you are out.'), t('128 clubs, 9 rounds. The 20 Série A clubs join in round 5.')],
      level: [t('Round 1 level at the end? Penalties.'), maybe('What happens in the later rounds. In 2026 it was penalties straight away, with no extra time.')],
      away: [maybe('Whether a goal away from home counts extra. In 2026 it did not.')],
      places: [t('The winner plays in the Copa Libertadores groups in 2028. The runner-up plays in its qualifying rounds.')],
      draw: [t('Rounds 1 to 4: clubs are drawn against clubs that are not too far away.'), t('Who plays the second game at home is drawn.')],
      unusual: [t('New in 2027: when 4 clubs are left, a new draw decides who plays who in the semi-finals.')],
    },
    cupRounds: [
      { name: 'Rounds 1 to 4', espn: ['First Round', 'Second Round', 'Third Round', 'Fourth Round'] },
      { name: 'Round 5, round of 16, quarter-finals, semi-finals', espn: ['Fifth Round', 'Round of 16', 'Quarterfinals', 'Semifinals'] },
      { name: 'Final', espn: ['Final'], home: 'On 5 December 2027. Where it is played is not known yet.' },
    ],
    sources: ['https://bahia.ba/esporte/cbf-muda-regulamento-da-copa-do-brasil-veja-o-que-muda/', 'https://en.wikipedia.org/wiki/2027_Copa_do_Brasil', 'https://pt.wikipedia.org/wiki/Copa_do_Brasil_de_Futebol_de_2027'],
    checked: '2026-12-24',
  },
};
