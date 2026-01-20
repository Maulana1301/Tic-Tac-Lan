export type Player = 'X' | 'O' | null;

export type BoardState = Player[];

export interface GameState {
  board: BoardState;
  isXNext: boolean;
  winner: Player | 'Draw' | null;
  winningLine: number[] | null;
  history: BoardState[];
}

export enum GameMode {
  LOCAL = 'LOCAL',
  AI = 'AI',
  REMOTE_ASYNC = 'REMOTE_ASYNC',
  ONLINE = 'ONLINE'
}

export interface AIMoveResponse {
  index: number;
  commentary: string;
}

export enum Difficulty {
  EASY = 'Mudah',
  HARD = 'Sulit',
  IMPOSSIBLE = 'Mustahil'
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  isSystem?: boolean;
  timestamp: number;
}

export interface ScoreState {
  X: number;
  O: number;
  Draws: number;
}