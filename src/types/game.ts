export type LeagueKey = 'A' | 'B' | 'C' | 'D';

export type Position = 'GOL' | 'ZAG' | 'LD' | 'LE' | 'VOL' | 'MC' | 'MEI' | 'PD' | 'PE' | 'ATA';

export type FormationId = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2';

export type Mentality = 'defensive' | 'balanced' | 'attacking';

export type Difficulty = 'amador' | 'profissional' | 'lenda';

export type MatchModeType = 'full' | 'moments';

export interface PlayerAttrs {
  pac: number; // Pace
  sho: number; // Shooting
  pas: number; // Passing
  dri: number; // Dribbling
  def: number; // Defending
  phy: number; // Physical
}

export interface Player {
  id: string;
  name: string;
  pos: Position;
  ovr: number;
  pot: number;
  age: number;
  val: number; // Market value in R$ Millions
  shirt: number;
  attrs: PlayerAttrs;
  goals: number;
  assists: number;
  matches: number;
}

export interface Club {
  id: string;
  name: string;
  code: string;
  stars: number;
  ovr: number;
  budget: number;
  primary: string;
  secondary: string;
  pattern?: 'solid' | 'stripes' | 'hoops' | 'sash';
}

export interface LeagueStanding {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface Fixture {
  homeId: string;
  awayId: string;
  played: boolean;
  hs?: number;
  as?: number;
}

export interface ManagerSave {
  clubId: string;
  leagueKey: LeagueKey;
  seasonYear: number;
  round: number; // 1..38
  money: number; // R$ M
  scouts: number;
  formation: FormationId;
  mentality: Mentality;
  squad: Player[]; // First 11 are starters, rest are bench/reserves
  youth: Player[];
  standings: Record<LeagueKey, LeagueStanding[]>;
  schedule: Record<LeagueKey, Fixture[][]>; // [roundIndex 0..37][matchIndex]
  trainingFocus: 'sho' | 'pac' | 'pas' | 'def';
  trainedThisRound: boolean;
  lastSummary?: string;
}

export interface PlayerCareerSave {
  player: Player;
  clubId: string;
  leagueKey: LeagueKey;
  seasonYear: number;
  round: number;
  xp: number;
  skillPoints: number;
  salary: number; // R$ K/month
  morale: number;
  avgRating: number;
  ratingsCount: number;
  standings: LeagueStanding[];
  schedule: Fixture[][];
  offers: { clubId: string; leagueKey: LeagueKey; salary: number; role: string }[];
}

export interface TrophyRecord {
  id: string;
  year: number;
  competition: string;
  clubName: string;
  clubPrimary: string;
  mode: 'Técnico' | 'Jogador' | 'Rápida';
  detail: string;
}

export interface MatchResultPayload {
  home: Club;
  away: Club;
  hs: number;
  as: number;
  homePossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  scorers: { name: string; minute: number; team: 'home' | 'away' }[];
  playerMatchStats?: {
    goals: number;
    assists: number;
    shots: number;
    passesCompleted: number;
    tackles: number;
    rating: number;
  };
}
