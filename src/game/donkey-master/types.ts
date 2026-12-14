export type CardSuit = "spades" | "hearts" | "diamonds" | "clubs";

export type CardRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface DonkeyCard {
  id: string; // e.g. "spades-14"
  suit: CardSuit;
  rank: CardRank;
}

export interface TablePlay {
  playerId: string;
  playerName: string;
  card: DonkeyCard;
}

export type DonkeyPhase = "waiting_players" | "playing" | "finished";

export interface DonkeyPlayerSummary {
  id: string;
  name: string;
  isHost: boolean;
  cardCount: number;
  isSafe: boolean;
  safeRank: number | null; // 1 = first player to empty hand, etc.
  isDonkey: boolean;
  disconnected: boolean;
}

export interface DonkeyActivityItem {
  seq: number;
  message: string;
  tone: "info" | "cut" | "safe" | "win";
  timestamp: number;
}

export interface DonkeyClientView {
  phase: DonkeyPhase;
  isParticipant: boolean;
  isSpectator: boolean;
  myHand: DonkeyCard[];
  playableCardIds: string[];
  players: DonkeyPlayerSummary[];
  currentTurnPlayerId: string | null;
  leadSuit: CardSuit | null;
  tablePile: TablePlay[];
  trickNumber: number;
  discardedCount: number;
  winnerId: string | null;
  donkeyId: string | null;
  safeOrder: string[];
  activities: DonkeyActivityItem[];
  lastEventText: string | null;
}

export type DonkeyActionPayload =
  | { type: "play_card"; cardId: string }
  | { type: "new_match" };

export const SUIT_ORDER: Record<CardSuit, number> = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
};

export function formatRankLabel(rank: CardRank): string {
  if (rank === 14) return "A";
  if (rank === 13) return "K";
  if (rank === 12) return "Q";
  if (rank === 11) return "J";
  return String(rank);
}

export function formatSuitSymbol(suit: CardSuit): string {
  switch (suit) {
    case "spades":
      return "♠";
    case "hearts":
      return "♥";
    case "diamonds":
      return "♦";
    case "clubs":
      return "♣";
  }
}

export function formatCardShort(card: DonkeyCard): string {
  return `${formatRankLabel(card.rank)}${formatSuitSymbol(card.suit)}`;
}
