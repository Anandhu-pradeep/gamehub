import type { DrawingWordCategory } from "./words";

export type ImposterDrawingPhase =
  | "WAITING_FOR_PLAYERS"
  | "WORD_DISTRIBUTION"
  | "ROUND_1"
  | "ROUND_1_COMPLETED"
  | "ROUND_2"
  | "ROUND_2_COMPLETED"
  | "VOTING"
  | "RESULTS"
  | "FINISHED";

export interface DrawingSubmission {
  submissionId: string;
  playerId: string;
  playerName: string;
  roundNumber: 1 | 2;
  imageData: string;
  timedOut?: boolean;
  submittedAt: number;
}

export interface DrawingStroke {
  tool: "pen" | "eraser";
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>;
}

export interface LiveStrokeBroadcast {
  gameId: string;
  roundNumber: 1 | 2;
  playerId: string;
  strokes: DrawingStroke[];
}

export interface ImposterDrawingPlayerSummary {
  id: string;
  name: string;
  penColor: string;
  penColorName: string;
  isHost: boolean;
  disconnected: boolean;
  hasDrawnRound1: boolean;
  hasDrawnRound2: boolean;
  hasVoted: boolean;
}

export interface VoteResultBreakdown {
  playerId: string;
  playerName: string;
  penColor: string;
  votesReceived: number;
  percentage: number;
  isTopVoted: boolean;
  isImposter: boolean;
}

export interface ImposterDrawingResults {
  secretWord: string;
  secretCategory: DrawingWordCategory;
  imposterPlayerId: string;
  imposterPlayerName: string;
  totalVotesCast: number;
  imposterVotesReceived: number;
  topVotedPlayerIds: string[];
  isTie: boolean;
  imposterAmongTopVoted: boolean;
  crewWon: boolean;
  breakdown: VoteResultBreakdown[];
  headline: string;
  summary: string;
}

export interface ImposterDrawingClientView {
  gameId: string;
  phase: ImposterDrawingPhase;
  isParticipant: boolean;
  isSpectator: boolean;
  waitingForNextMatch: boolean;
  currentRound: 0 | 1 | 2;
  turnOrder: string[];
  currentDrawingPlayerId: string | null;
  phaseEndsAt: number | null;
  myRole: "crewmate" | "imposter" | null;
  secretWord: string | null;
  secretCategory: DrawingWordCategory | null;
  players: ImposterDrawingPlayerSummary[];
  drawings: DrawingSubmission[];
  currentCanvasImage: string | null;
  votedPlayerIds: string[];
  myVoteTargetId: string | null;
  results: ImposterDrawingResults | null;
}

export type ImposterDrawingActionPayload =
  | { type: "begin_round_1" }
  | { type: "submit_drawing"; imageData: string }
  | { type: "begin_round_2" }
  | { type: "begin_voting" }
  | { type: "submit_vote"; targetPlayerId: string }
  | { type: "finish_game" }
  | { type: "play_again" };
