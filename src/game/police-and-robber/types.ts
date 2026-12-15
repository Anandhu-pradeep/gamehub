export type ParRoleId =
  | "king"
  | "queen"
  | "minister"
  | "soldier"
  | "worker"
  | "beggar"
  | "police"
  | "robber";

export interface ParRoleMeta {
  id: ParRoleId;
  label: string;
  baseScore: number;
  scoreDisplay: string;
  description: string;
  cardBg: string;
  borderColor: string;
  ribbonText: string;
}

export const PAR_ROLES: Record<ParRoleId, ParRoleMeta> = {
  king: {
    id: "king",
    label: "King",
    baseScore: 5000,
    scoreDisplay: "5000 pts",
    description: "Supreme ruler of the realm. Guaranteed royal points every round.",
    cardBg: "from-zinc-700 via-stone-800 to-neutral-900",
    borderColor: "border-amber-400/70",
    ribbonText: "text-amber-950",
  },
  queen: {
    id: "queen",
    label: "Queen",
    baseScore: 3000,
    scoreDisplay: "3000 pts",
    description: "Graceful royal majesty. Earns 3000 points safely.",
    cardBg: "from-orange-500 via-amber-600 to-rose-700",
    borderColor: "border-orange-300/80",
    ribbonText: "text-amber-950",
  },
  minister: {
    id: "minister",
    label: "Minister",
    baseScore: 2000,
    scoreDisplay: "2000 pts",
    description: "Wise royal advisor. Secures 2000 points every round.",
    cardBg: "from-cyan-700 via-teal-800 to-slate-900",
    borderColor: "border-cyan-300/70",
    ribbonText: "text-slate-900",
  },
  soldier: {
    id: "soldier",
    label: "Soldier",
    baseScore: 1000,
    scoreDisplay: "1000 pts",
    description: "Sworn guard of the court. Earns 1000 points.",
    cardBg: "from-emerald-700 via-green-800 to-teal-950",
    borderColor: "border-emerald-400/70",
    ribbonText: "text-emerald-950",
  },
  worker: {
    id: "worker",
    label: "Worker",
    baseScore: 700,
    scoreDisplay: "700 pts",
    description: "Honest builder of the kingdom. Earns 700 points.",
    cardBg: "from-amber-600 via-yellow-700 to-stone-900",
    borderColor: "border-yellow-400/70",
    ribbonText: "text-amber-950",
  },
  beggar: {
    id: "beggar",
    label: "Beggar",
    baseScore: 100,
    scoreDisplay: "100 pts",
    description: "Humble wanderer. Picks up 100 points.",
    cardBg: "from-slate-600 via-slate-700 to-zinc-900",
    borderColor: "border-slate-400/70",
    ribbonText: "text-slate-900",
  },
  police: {
    id: "police",
    label: "Police",
    baseScore: 500,
    scoreDisplay: "500 / 0 pts",
    description: "Catch the hidden Robber in 1 final guess to win 500 points!",
    cardBg: "from-indigo-600 via-blue-800 to-slate-950",
    borderColor: "border-sky-400/80",
    ribbonText: "text-blue-950",
  },
  robber: {
    id: "robber",
    label: "Robber",
    baseScore: 0,
    scoreDisplay: "0 / 500 pts",
    description: "Stay hidden! If Police guesses wrong, you steal the 500 points!",
    cardBg: "from-rose-700 via-red-800 to-stone-950",
    borderColor: "border-rose-400/85",
    ribbonText: "text-rose-950",
  },
};

export type ParPhase =
  | "waiting_players"
  | "playing"
  | "round_result"
  | "game_over";

export interface ParPlayerSummary {
  id: string;
  name: string;
  isHost: boolean;
  totalScore: number;
  rank: number;
  isPolice: boolean;
  disconnected: boolean;
}

export interface ParRoundPlayerOutcome {
  playerId: string;
  playerName: string;
  role: ParRoleId;
  roundScore: number;
  totalScore: number;
}

export interface ParRoundSummary {
  roundNumber: number;
  policePlayerId: string;
  policePlayerName: string;
  robberPlayerId: string;
  robberPlayerName: string;
  guessedPlayerId: string;
  guessedPlayerName: string;
  policeCorrect: boolean;
  outcomes: ParRoundPlayerOutcome[];
  timestamp: number;
}

export interface ParClientView {
  phase: ParPhase;
  roundNumber: number;
  isParticipant: boolean;
  isSpectator: boolean;
  waitingForNextRound?: boolean;
  myRole: ParRoleId | null;
  policePlayerId: string | null;
  players: ParPlayerSummary[];
  latestRoundResult: ParRoundSummary | null;
  roundHistory: ParRoundSummary[];
  autoAdvanceAt: number | null;
}

export type ParActionPayload =
  | { type: "submit_guess"; suspectPlayerId: string }
  | { type: "next_round" }
  | { type: "stop_game" }
  | { type: "new_game" };
