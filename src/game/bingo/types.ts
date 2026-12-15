export const BINGO_LETTERS = ["B", "I", "N", "G", "O"] as const;

export type BingoLetter = (typeof BINGO_LETTERS)[number];

export type BingoPhase = "setup" | "playing" | "finished";

export interface BingoPlayerSummary {
  id: string;
  name: string;
  isHost: boolean;
  setupReady: boolean;
  completedLinesCount: number;
  cutLettersCount: number;
  rank: number | null;
  disconnected: boolean;
}

export interface BingoClientView {
  phase: BingoPhase;
  gameNumber: number;
  isParticipant: boolean;
  isSpectator: boolean;
  scheduledStarterId: string | null;
  currentCallerId: string | null;
  calledNumbers: number[];
  lastCalledNumber: number | null;
  players: BingoPlayerSummary[];
  rankings: string[];
  /** Personal secret 5x5 grid (numbers 1..25 in row-major order), null before locking unless setup */
  myGrid: number[] | null;
  myCrossedCells: boolean[];
  myCompletedLineIndices: number[];
  myCutLettersCount: number;
  myRank: number | null;
  mySetupReady: boolean;
}

export type BingoActionPayload =
  | { type: "submit_card"; grid: number[] }
  | { type: "call_number"; number: number }
  | { type: "mark_number"; number: number }
  | { type: "cut_letter"; letterIndex: number }
  | { type: "skip_turn" }
  | { type: "end_game" }
  | { type: "play_again" };
