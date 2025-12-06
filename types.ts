export interface Player {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  players: Player[]; // Usually 2 players
  name: string; // Auto-generated or "Player A & Player B"
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
}

export interface Match {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  isPlayed: boolean;
  round: number;
}

export enum SeasonStatus {
  SETUP = 'SETUP',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED'
}

export interface Season {
  id: string;
  date: string;
  teams: Team[];
  matches: Match[];
  status: SeasonStatus;
  winnerTeamId?: string;
}

export interface AppState {
  currentSeason: Season | null;
  history: Season[];
}