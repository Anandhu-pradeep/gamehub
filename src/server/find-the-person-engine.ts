import crypto from "crypto";
import {
  FIND_THE_PERSON_CHARACTERS,
  getCharacterById,
} from "../game/find-the-person/characters";
import { getQuestionById } from "../game/find-the-person/questions";
import { computeQuestionAnswer, TurnLogEntry } from "../game/find-the-person/engine";

export type FtpPhase = "waiting_players" | "selecting" | "playing" | "finished";

export interface FtpPlayerSummary {
  id: string;
  name: string;
  selected: boolean;
  remainingCount: number;
  askedCount: number;
}

export interface FtpClientView {
  phase: FtpPhase;
  isParticipant: boolean;
  isSpectator: boolean;
  myCharacterId: string | null;
  myEliminatedIds: string[];
  myAskedQuestionIds: string[];
  canUndoElimination: boolean;
  currentTurnPlayerId: string | null;
  winnerId: string | null;
  winReason: "correct_guess" | "wrong_guess" | "opponent_left" | null;
  players: FtpPlayerSummary[];
  history: TurnLogEntry[];
  revealedCharacters: Record<string, string> | null;
}

export interface FtpRoomState {
  participantIds: string[];
  participantNames: Record<string, string>;
  phase: FtpPhase;
  selections: Record<string, string>;
  eliminatedIds: Record<string, string[]>;
  undoStacks: Record<string, string[][]>;
  askedQuestionIds: Record<string, string[]>;
  currentTurnPlayerId: string | null;
  winnerId: string | null;
  winReason: "correct_guess" | "wrong_guess" | "opponent_left" | null;
  history: TurnLogEntry[];
  seqCounter: number;
}

const VALID_CHARACTER_IDS = new Set(
  FIND_THE_PERSON_CHARACTERS.map((c) => c.id)
);

export function createFtpRoomState(
  roomPlayers: Array<{ id: string; name: string }>
): FtpRoomState {
  const active = roomPlayers.slice(0, 2);
  const participantIds = active.map((p) => p.id);
  const participantNames: Record<string, string> = {};
  const eliminatedIds: Record<string, string[]> = {};
  const undoStacks: Record<string, string[][]> = {};
  const askedQuestionIds: Record<string, string[]> = {};

  for (const p of active) {
    participantNames[p.id] = p.name;
    eliminatedIds[p.id] = [];
    undoStacks[p.id] = [];
    askedQuestionIds[p.id] = [];
  }

  return {
    participantIds,
    participantNames,
    phase: active.length >= 2 ? "selecting" : "waiting_players",
    selections: {},
    eliminatedIds,
    undoStacks,
    askedQuestionIds,
    currentTurnPlayerId: null,
    winnerId: null,
    winReason: null,
    history: [],
    seqCounter: 0,
  };
}

export function syncFtpParticipants(
  state: FtpRoomState,
  roomPlayers: Array<{ id: string; name: string }>
): void {
  // Update display names for active participants
  for (const p of roomPlayers) {
    if (state.participantIds.includes(p.id)) {
      state.participantNames[p.id] = p.name;
    }
  }

  // If waiting for 2nd player, fill slot when another joins
  if (state.phase === "waiting_players") {
    const active = roomPlayers.slice(0, 2);
    state.participantIds = active.map((p) => p.id);
    for (const p of active) {
      state.participantNames[p.id] = p.name;
      if (!state.eliminatedIds[p.id]) state.eliminatedIds[p.id] = [];
      if (!state.undoStacks[p.id]) state.undoStacks[p.id] = [];
      if (!state.askedQuestionIds[p.id]) state.askedQuestionIds[p.id] = [];
    }
    if (active.length >= 2) {
      state.phase = "selecting";
    }
    return;
  }

  // Handle participant departure mid-match cleanly
  const presentSet = new Set(roomPlayers.map((p) => p.id));
  const missingId = state.participantIds.find((id) => !presentSet.has(id));
  if (missingId && (state.phase === "selecting" || state.phase === "playing")) {
    const remainingId = state.participantIds.find((id) => id !== missingId) ?? null;
    if (state.phase === "playing" && remainingId) {
      state.phase = "finished";
      state.winnerId = remainingId;
      state.winReason = "opponent_left";
    } else if (roomPlayers.length < 2) {
      const reset = createFtpRoomState(roomPlayers);
      Object.assign(state, reset);
    }
  }
}

export function toFtpPlayerView(
  state: FtpRoomState,
  viewerPlayerId: string
): FtpClientView {
  const isParticipant = state.participantIds.includes(viewerPlayerId);
  const totalCount = FIND_THE_PERSON_CHARACTERS.length;

  const players: FtpPlayerSummary[] = state.participantIds.map((id) => ({
    id,
    name: state.participantNames[id] || "Player",
    selected: Boolean(state.selections[id]),
    remainingCount: Math.max(0, totalCount - (state.eliminatedIds[id]?.length ?? 0)),
    askedCount: state.askedQuestionIds[id]?.length ?? 0,
  }));

  // Secret selection privacy: strictly never expose opponent's character ID or any secret to spectators until finished
  const myCharacterId = isParticipant
    ? state.selections[viewerPlayerId] ?? null
    : null;

  const revealedCharacters =
    state.phase === "finished" ? { ...state.selections } : null;

  return {
    phase: state.phase,
    isParticipant,
    isSpectator: !isParticipant,
    myCharacterId,
    myEliminatedIds: isParticipant
      ? [...(state.eliminatedIds[viewerPlayerId] ?? [])]
      : [],
    myAskedQuestionIds: isParticipant
      ? [...(state.askedQuestionIds[viewerPlayerId] ?? [])]
      : [],
    canUndoElimination: isParticipant
      ? (state.undoStacks[viewerPlayerId]?.length ?? 0) > 0
      : false,
    currentTurnPlayerId: state.currentTurnPlayerId,
    winnerId: state.winnerId,
    winReason: state.winReason,
    players,
    history: state.history,
    revealedCharacters,
  };
}

export type FtpActionPayload =
  | { type: "select_character"; characterId: string }
  | { type: "ask_question"; questionId: string }
  | { type: "toggle_eliminate"; characterId: string }
  | { type: "eliminate_many"; characterIds: string[] }
  | { type: "undo_eliminate" }
  | { type: "make_guess"; characterId: string }
  | { type: "new_match" };

export function handleFtpAction(
  state: FtpRoomState,
  actorId: string,
  roomPlayers: Array<{ id: string; name: string }>,
  action: FtpActionPayload
): { ok: boolean; error?: string } {
  if (!state.participantIds.includes(actorId)) {
    return {
      ok: false,
      error: "Spectators cannot participate or modify secret match state.",
    };
  }

  const opponentId = state.participantIds.find((id) => id !== actorId);

  switch (action.type) {
    case "select_character": {
      if (state.phase !== "selecting") {
        return { ok: false, error: "Character selection is not currently active." };
      }
      if (!VALID_CHARACTER_IDS.has(action.characterId)) {
        return { ok: false, error: "Invalid character selection." };
      }
      if (state.selections[actorId]) {
        return { ok: false, error: "Your secret character is already locked in." };
      }

      state.selections[actorId] = action.characterId;

      if (
        state.participantIds.length === 2 &&
        state.participantIds.every((id) => Boolean(state.selections[id]))
      ) {
        state.phase = "playing";
        const firstIdx = crypto.randomInt(0, 2);
        state.currentTurnPlayerId = state.participantIds[firstIdx];
      }
      return { ok: true };
    }

    case "ask_question": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Match is not in active turn phase." };
      }
      if (state.currentTurnPlayerId !== actorId) {
        return { ok: false, error: "Wait for your turn before asking a question." };
      }
      if (!opponentId || !state.selections[opponentId]) {
        return { ok: false, error: "Opponent secret character is unavailable." };
      }

      const question = getQuestionById(action.questionId);
      if (!question) {
        return { ok: false, error: "Only predefined Yes/No questions are allowed." };
      }

      const alreadyAsked = state.askedQuestionIds[actorId] ?? [];
      if (alreadyAsked.includes(question.id)) {
        return { ok: false, error: "You have already asked that question." };
      }

      const answer = computeQuestionAnswer(state.selections[opponentId], question.id);
      if (answer === null) {
        return { ok: false, error: "Could not evaluate question." };
      }

      alreadyAsked.push(question.id);
      state.askedQuestionIds[actorId] = alreadyAsked;
      state.seqCounter += 1;
      state.history.push({
        seq: state.seqCounter,
        actorId,
        actorName: state.participantNames[actorId] || "Player",
        type: "question",
        questionId: question.id,
        questionText: question.text,
        answer,
        timestamp: Date.now(),
      });
      state.currentTurnPlayerId = opponentId;
      return { ok: true };
    }

    case "toggle_eliminate": {
      if (state.phase !== "playing") {
        return { ok: false, error: "You can only flip cards during an active match." };
      }
      if (!VALID_CHARACTER_IDS.has(action.characterId)) {
        return { ok: false, error: "Invalid character card." };
      }

      const current = state.eliminatedIds[actorId] ?? [];
      const stack = state.undoStacks[actorId] ?? [];
      stack.push([...current]);
      if (stack.length > 40) stack.shift();
      state.undoStacks[actorId] = stack;

      if (current.includes(action.characterId)) {
        state.eliminatedIds[actorId] = current.filter(
          (id) => id !== action.characterId
        );
      } else {
        state.eliminatedIds[actorId] = [...current, action.characterId];
      }
      return { ok: true };
    }

    case "eliminate_many": {
      if (state.phase !== "playing") {
        return { ok: false, error: "You can only eliminate cards during an active match." };
      }
      const validAdditions = Array.isArray(action.characterIds)
        ? action.characterIds.filter((id) => VALID_CHARACTER_IDS.has(id))
        : [];
      const current = state.eliminatedIds[actorId] ?? [];
      const nextSet = new Set(current);
      let added = false;
      for (const id of validAdditions) {
        if (!nextSet.has(id)) {
          nextSet.add(id);
          added = true;
        }
      }
      if (!added) return { ok: true };

      const stack = state.undoStacks[actorId] ?? [];
      stack.push([...current]);
      if (stack.length > 40) stack.shift();
      state.undoStacks[actorId] = stack;
      state.eliminatedIds[actorId] = Array.from(nextSet);
      return { ok: true };
    }

    case "undo_eliminate": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Undo is only available during active gameplay." };
      }
      const stack = state.undoStacks[actorId] ?? [];
      const previous = stack.pop();
      if (!previous) {
        return { ok: false, error: "Nothing to undo." };
      }
      state.eliminatedIds[actorId] = previous;
      return { ok: true };
    }

    case "make_guess": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Final guesses are only allowed during active play." };
      }
      if (state.currentTurnPlayerId !== actorId) {
        return { ok: false, error: "You can only make a final guess on your turn." };
      }
      if (!opponentId || !state.selections[opponentId]) {
        return { ok: false, error: "Opponent secret character is unavailable." };
      }
      const guessedChar = getCharacterById(action.characterId);
      if (!guessedChar) {
        return { ok: false, error: "Invalid guessed character." };
      }

      const correct = action.characterId === state.selections[opponentId];
      state.seqCounter += 1;
      state.history.push({
        seq: state.seqCounter,
        actorId,
        actorName: state.participantNames[actorId] || "Player",
        type: "guess",
        targetCharacterId: guessedChar.id,
        targetCharacterName: guessedChar.name,
        correct,
        timestamp: Date.now(),
      });
      state.phase = "finished";
      state.winnerId = correct ? actorId : opponentId;
      state.winReason = correct ? "correct_guess" : "wrong_guess";
      return { ok: true };
    }

    case "new_match": {
      const fresh = createFtpRoomState(roomPlayers);
      Object.assign(state, fresh);
      return { ok: true };
    }

    default:
      return { ok: false, error: "Unknown Find the Person action." };
  }
}
