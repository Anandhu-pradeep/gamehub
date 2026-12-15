import crypto from "crypto";
import {
  DRAWING_IMPOSTER_WORDS,
  DrawingWordCategory,
  DrawingWordEntry,
} from "../game/imposter-drawing/words";
import type {
  DrawingSubmission,
  ImposterDrawingActionPayload,
  ImposterDrawingClientView,
  ImposterDrawingPhase,
  ImposterDrawingPlayerSummary,
  ImposterDrawingResults,
  VoteResultBreakdown,
} from "../game/imposter-drawing/types";

export const MIN_IMP_DRAW_PLAYERS = 3;
export const MAX_IMP_DRAW_PLAYERS = 8;
export const WORD_DISTRIBUTION_MS = 10_000;
export const TURN_TIMEOUT_MS = 75_000;
export const ROUND_BREAK_MS = 8_000;
export const VOTING_TIMEOUT_MS = 60_000;
const MAX_DRAWING_DATA_LENGTH = 350_000;

export const PLAYER_PEN_PALETTE = [
  { hex: "#F97316", name: "Orange" },
  { hex: "#2563EB", name: "Blue" },
  { hex: "#10B981", name: "Emerald" },
  { hex: "#EF4444", name: "Crimson" },
  { hex: "#8B5CF6", name: "Violet" },
  { hex: "#EC4899", name: "Pink" },
  { hex: "#0891B2", name: "Cyan" },
  { hex: "#CA8A04", name: "Amber" },
] as const;

export interface ImposterDrawingRoomState {
  gameId: string;
  roomId: string;
  hostId: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  participantPenColors: Record<string, { hex: string; name: string }>;
  disconnectedIds: string[];
  connectedPlayerIds: string[];
  phase: ImposterDrawingPhase;
  secretWord: string;
  secretCategory: DrawingWordCategory;
  imposterPlayerId: string;
  currentRound: 0 | 1 | 2;
  turnOrder: string[];
  currentTurnIndex: number;
  currentDrawingPlayerId: string | null;
  phaseEndsAt: number | null;
  drawings: DrawingSubmission[];
  votes: Record<string, string>;
  results: ImposterDrawingResults | null;
  createdAt: number;
}

export interface HandleDrawingActionResult {
  ok: boolean;
  error?: string;
  persistedSubmission?: DrawingSubmission;
  persistedVote?: {
    gameId: string;
    voterId: string;
    selectedPlayerId: string;
    submittedAt: number;
  };
  sessionUpdated?: boolean;
}

function shuffleInPlace<T>(items: T[]): void {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
}

function hasSubmittedForRound(
  state: ImposterDrawingRoomState,
  playerId: string,
  roundNumber: 1 | 2
): boolean {
  return state.drawings.some(
    (d) => d.playerId === playerId && d.roundNumber === roundNumber
  );
}

export function validateDrawingImageData(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "Invalid drawing payload." };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Cannot submit an empty drawing payload." };
  }
  if (trimmed.length > MAX_DRAWING_DATA_LENGTH) {
    return { ok: false, error: "Drawing exceeds maximum allowed image size." };
  }
  if (!/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return { ok: false, error: "Unsupported drawing image encoding." };
  }
  return { ok: true, value: trimmed };
}

function beginRound1(state: ImposterDrawingRoomState, now: number): void {
  state.phase = "ROUND_1";
  state.currentRound = 1;
  state.currentTurnIndex = -1;
  advanceTurnOrCompleteRound(state, now);
}

function beginRound2(state: ImposterDrawingRoomState, now: number): void {
  state.phase = "ROUND_2";
  state.currentRound = 2;
  state.currentTurnIndex = -1;
  advanceTurnOrCompleteRound(state, now);
}

function beginVoting(state: ImposterDrawingRoomState, now: number): void {
  state.phase = "VOTING";
  state.currentRound = 2;
  state.currentDrawingPlayerId = null;
  state.phaseEndsAt = now + VOTING_TIMEOUT_MS;
}

function advanceTurnOrCompleteRound(
  state: ImposterDrawingRoomState,
  now: number
): void {
  if (state.currentRound !== 1 && state.currentRound !== 2) return;
  const round = state.currentRound;
  const disconnectedSet = new Set(state.disconnectedIds);

  for (let i = state.currentTurnIndex + 1; i < state.turnOrder.length; i += 1) {
    const candidateId = state.turnOrder[i];
    if (
      !disconnectedSet.has(candidateId) &&
      !hasSubmittedForRound(state, candidateId, round)
    ) {
      state.currentTurnIndex = i;
      state.currentDrawingPlayerId = candidateId;
      state.phaseEndsAt = now + TURN_TIMEOUT_MS;
      return;
    }
  }

  // Everyone active in this round has completed their turn
  state.currentDrawingPlayerId = null;
  state.phaseEndsAt = now + ROUND_BREAK_MS;
  state.phase = round === 1 ? "ROUND_1_COMPLETED" : "ROUND_2_COMPLETED";
}

function finalizeVoting(state: ImposterDrawingRoomState): void {
  const counts: Record<string, number> = {};
  for (const id of state.participantIds) {
    counts[id] = 0;
  }

  let totalVotesCast = 0;
  for (const targetId of Object.values(state.votes)) {
    if (Object.prototype.hasOwnProperty.call(counts, targetId)) {
      counts[targetId] += 1;
      totalVotesCast += 1;
    }
  }

  let maxVotes = 0;
  for (const id of state.participantIds) {
    if (counts[id] > maxVotes) {
      maxVotes = counts[id];
    }
  }

  const topVotedPlayerIds =
    maxVotes > 0
      ? state.participantIds.filter((id) => counts[id] === maxVotes)
      : [];
  const isTie = topVotedPlayerIds.length > 1;
  const imposterAmongTopVoted = topVotedPlayerIds.includes(
    state.imposterPlayerId
  );
  const crewWon = !isTie && imposterAmongTopVoted;
  const imposterName =
    state.participantNames[state.imposterPlayerId] || "Unknown";

  const breakdown: VoteResultBreakdown[] = state.participantIds
    .map((id) => {
      const votesReceived = counts[id] ?? 0;
      return {
        playerId: id,
        playerName: state.participantNames[id] || "Player",
        penColor: state.participantPenColors[id]?.hex || "#F97316",
        votesReceived,
        percentage:
          totalVotesCast > 0
            ? Math.round((votesReceived / totalVotesCast) * 100)
            : 0,
        isTopVoted: topVotedPlayerIds.includes(id),
        isImposter: id === state.imposterPlayerId,
      };
    })
    .sort((a, b) => b.votesReceived - a.votesReceived);

  let headline = `The Imposter was ${imposterName}!`;
  let summary = "";

  if (totalVotesCast === 0) {
    headline = `No Votes Cast — ${imposterName} Escaped!`;
    summary = `Nobody voted before time ran out. The secret word was ${state.secretWord}.`;
  } else if (isTie) {
    const tiedNames = topVotedPlayerIds
      .map((id) => state.participantNames[id] || "Player")
      .join(" & ");
    headline = `Vote Tied Between ${tiedNames}!`;
    summary = imposterAmongTopVoted
      ? `${imposterName} (the Imposter) tied for the most votes and slipped away! Secret word: ${state.secretWord}.`
      : `The tie spared everyone, and the real Imposter ${imposterName} escaped! Secret word: ${state.secretWord}.`;
  } else if (crewWon) {
    headline = `Crewmates Caught ${imposterName}!`;
    summary = `${imposterName} received the most votes (${counts[state.imposterPlayerId]}/${totalVotesCast}). Secret word: ${state.secretWord}.`;
  } else {
    const accusedName =
      state.participantNames[topVotedPlayerIds[0]] || "a Crewmate";
    headline = `${imposterName} Fooled the Group!`;
    summary = `The group voted for ${accusedName}, letting Imposter ${imposterName} escape! Secret word: ${state.secretWord}.`;
  }

  state.results = {
    secretWord: state.secretWord,
    secretCategory: state.secretCategory,
    imposterPlayerId: state.imposterPlayerId,
    imposterPlayerName: imposterName,
    totalVotesCast,
    imposterVotesReceived: counts[state.imposterPlayerId] ?? 0,
    topVotedPlayerIds,
    isTie,
    imposterAmongTopVoted,
    crewWon,
    breakdown,
    headline,
    summary,
  };
  state.phase = "RESULTS";
  state.currentDrawingPlayerId = null;
  state.phaseEndsAt = null;
}

export function createImposterDrawingState(
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  roomId = "room",
  now = Date.now(),
  overrideWord?: DrawingWordEntry
): ImposterDrawingRoomState {
  const active = roomPlayers.slice(0, MAX_IMP_DRAW_PLAYERS);
  const participantIds = active.map((p) => p.id);
  const participantNames: Record<string, string> = {};
  const participantPenColors: Record<string, { hex: string; name: string }> = {};
  for (let i = 0; i < active.length; i += 1) {
    const p = active[i];
    participantNames[p.id] = p.name;
    participantPenColors[p.id] =
      PLAYER_PEN_PALETTE[i % PLAYER_PEN_PALETTE.length];
  }
  const host = active.find((p) => p.isHost) ?? active[0];
  const wordEntry =
    overrideWord ??
    DRAWING_IMPOSTER_WORDS[crypto.randomInt(0, DRAWING_IMPOSTER_WORDS.length)];
  const gameId = `impdraw-${crypto.randomBytes(6).toString("hex")}`;

  if (active.length < MIN_IMP_DRAW_PLAYERS) {
    return {
      gameId,
      roomId,
      hostId: host?.id ?? "",
      participantIds,
      participantNames,
      participantPenColors,
      disconnectedIds: [],
      connectedPlayerIds: [...participantIds],
      phase: "WAITING_FOR_PLAYERS",
      secretWord: wordEntry.word,
      secretCategory: wordEntry.category,
      imposterPlayerId: participantIds[0] ?? "",
      currentRound: 0,
      turnOrder: [...participantIds],
      currentTurnIndex: -1,
      currentDrawingPlayerId: null,
      phaseEndsAt: null,
      drawings: [],
      votes: {},
      results: null,
      createdAt: now,
    };
  }

  const imposterPlayerId =
    participantIds[crypto.randomInt(0, participantIds.length)];
  const turnOrder = [...participantIds];
  shuffleInPlace(turnOrder);

  // Assign distinct pen colors aligned nicely with turn order so 1..N each have unique colors
  for (let i = 0; i < turnOrder.length; i += 1) {
    participantPenColors[turnOrder[i]] =
      PLAYER_PEN_PALETTE[i % PLAYER_PEN_PALETTE.length];
  }

  return {
    gameId,
    roomId,
    hostId: host?.id ?? participantIds[0],
    participantIds,
    participantNames,
    participantPenColors,
    disconnectedIds: [],
    connectedPlayerIds: [...participantIds],
    phase: "WORD_DISTRIBUTION",
    secretWord: wordEntry.word,
    secretCategory: wordEntry.category,
    imposterPlayerId,
    currentRound: 0,
    turnOrder,
    currentTurnIndex: -1,
    currentDrawingPlayerId: null,
    phaseEndsAt: now + WORD_DISTRIBUTION_MS,
    drawings: [],
    votes: {},
    results: null,
    createdAt: now,
  };
}

export function advanceImposterDrawingTimer(
  state: ImposterDrawingRoomState,
  now = Date.now()
): boolean {
  if (state.phaseEndsAt === null || now < state.phaseEndsAt) {
    return false;
  }

  switch (state.phase) {
    case "WORD_DISTRIBUTION":
      beginRound1(state, now);
      return true;

    case "ROUND_1":
    case "ROUND_2": {
      const round = state.phase === "ROUND_1" ? 1 : 2;
      const activeDrawer = state.currentDrawingPlayerId;
      if (
        activeDrawer &&
        !hasSubmittedForRound(state, activeDrawer, round)
      ) {
        state.drawings.push({
          submissionId: `sub-${crypto.randomBytes(6).toString("hex")}`,
          playerId: activeDrawer,
          playerName: state.participantNames[activeDrawer] || "Player",
          roundNumber: round,
          imageData: "",
          timedOut: true,
          submittedAt: now,
        });
      }
      advanceTurnOrCompleteRound(state, now);
      return true;
    }

    case "ROUND_1_COMPLETED":
      beginRound2(state, now);
      return true;

    case "ROUND_2_COMPLETED":
      beginVoting(state, now);
      return true;

    case "VOTING":
      finalizeVoting(state);
      return true;

    default:
      return false;
  }
}

export function syncImposterDrawingParticipants(
  state: ImposterDrawingRoomState,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  now = Date.now()
): void {
  const host = roomPlayers.find((p) => p.isHost);
  if (host) state.hostId = host.id;
  state.connectedPlayerIds = roomPlayers.map((p) => p.id);

  for (const p of roomPlayers) {
    if (state.participantIds.includes(p.id)) {
      state.participantNames[p.id] = p.name;
    }
  }

  if (state.phase === "WAITING_FOR_PLAYERS") {
    const fresh = createImposterDrawingState(roomPlayers, state.roomId, now);
    Object.assign(state, fresh);
    return;
  }

  const presentSet = new Set(roomPlayers.map((p) => p.id));
  const nextDisconnected: string[] = [];
  for (const id of state.participantIds) {
    if (!presentSet.has(id)) {
      nextDisconnected.push(id);
    }
  }
  state.disconnectedIds = nextDisconnected;

  if (state.phase === "RESULTS" || state.phase === "FINISHED") {
    return;
  }

  const activeRemaining = state.participantIds.filter(
    (id) => !nextDisconnected.includes(id)
  );

  // If fewer than 2 connected participants remain mid-match, end safely cleanly
  if (activeRemaining.length < 2) {
    finalizeVoting(state);
    return;
  }

  // If current drawer disconnected, advance cleanly to the next eligible drawer
  if (
    (state.phase === "ROUND_1" || state.phase === "ROUND_2") &&
    state.currentDrawingPlayerId &&
    nextDisconnected.includes(state.currentDrawingPlayerId)
  ) {
    advanceTurnOrCompleteRound(state, now);
  }

  // If in voting and all connected active players have already voted, close voting
  if (state.phase === "VOTING") {
    const allConnectedVoted = activeRemaining.every((id) =>
      Boolean(state.votes[id])
    );
    if (allConnectedVoted) {
      finalizeVoting(state);
    }
  }
}

export function handleImposterDrawingAction(
  state: ImposterDrawingRoomState,
  actorId: string,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  action: ImposterDrawingActionPayload,
  now = Date.now()
): HandleDrawingActionResult {
  if (!state.participantIds.includes(actorId)) {
    return {
      ok: false,
      error: "Only participants in this round can perform game actions.",
    };
  }

  const actorRoom = roomPlayers.find((p) => p.id === actorId);
  const isActorHost = Boolean(actorRoom?.isHost || state.hostId === actorId);

  switch (action.type) {
    case "begin_round_1": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start Round 1 early." };
      }
      if (state.phase !== "WORD_DISTRIBUTION") {
        return { ok: false, error: "Word reveal phase is already over." };
      }
      beginRound1(state, now);
      return { ok: true, sessionUpdated: true };
    }

    case "submit_drawing": {
      if (state.phase !== "ROUND_1" && state.phase !== "ROUND_2") {
        return { ok: false, error: "Drawings can only be submitted during a drawing round." };
      }
      const round = state.phase === "ROUND_1" ? 1 : 2;
      if (state.currentDrawingPlayerId !== actorId) {
        return { ok: false, error: "Wait for your drawing turn." };
      }
      if (hasSubmittedForRound(state, actorId, round)) {
        return {
          ok: false,
          error: `You have already submitted your Round ${round} drawing.`,
        };
      }
      if (state.phaseEndsAt !== null && now > state.phaseEndsAt + 1000) {
        return { ok: false, error: "Your drawing turn has expired." };
      }

      const imgValidation = validateDrawingImageData(action.imageData);
      if (!imgValidation.ok) {
        return { ok: false, error: imgValidation.error };
      }

      const submission: DrawingSubmission = {
        submissionId: `sub-${crypto.randomBytes(6).toString("hex")}`,
        playerId: actorId,
        playerName: state.participantNames[actorId] || actorRoom?.name || "Player",
        roundNumber: round,
        imageData: imgValidation.value,
        timedOut: false,
        submittedAt: now,
      };
      state.drawings.push(submission);
      advanceTurnOrCompleteRound(state, now);

      return {
        ok: true,
        persistedSubmission: submission,
        sessionUpdated: true,
      };
    }

    case "begin_round_2": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start Round 2 early." };
      }
      if (state.phase !== "ROUND_1_COMPLETED") {
        return { ok: false, error: "Round 1 is not completed yet." };
      }
      beginRound2(state, now);
      return { ok: true, sessionUpdated: true };
    }

    case "begin_voting": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start voting early." };
      }
      if (state.phase !== "ROUND_2_COMPLETED") {
        return { ok: false, error: "Round 2 is not completed yet." };
      }
      beginVoting(state, now);
      return { ok: true, sessionUpdated: true };
    }

    case "submit_vote": {
      if (state.phase !== "VOTING") {
        return { ok: false, error: "Voting is not currently open." };
      }
      if (state.votes[actorId]) {
        return { ok: false, error: "You have already submitted your vote." };
      }
      if (action.targetPlayerId === actorId) {
        return { ok: false, error: "You cannot vote for yourself." };
      }
      if (!state.participantIds.includes(action.targetPlayerId)) {
        return { ok: false, error: "Select a valid player to vote for." };
      }

      state.votes[actorId] = action.targetPlayerId;
      const persistedVote = {
        gameId: state.gameId,
        voterId: actorId,
        selectedPlayerId: action.targetPlayerId,
        submittedAt: now,
      };

      const disconnectedSet = new Set(state.disconnectedIds);
      const activeParticipants = state.participantIds.filter(
        (id) => !disconnectedSet.has(id)
      );
      if (activeParticipants.every((id) => Boolean(state.votes[id]))) {
        finalizeVoting(state);
      }

      return { ok: true, persistedVote, sessionUpdated: true };
    }

    case "finish_game": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can close the results screen." };
      }
      if (state.phase !== "RESULTS") {
        return { ok: false, error: "Match results are not ready yet." };
      }
      state.phase = "FINISHED";
      return { ok: true, sessionUpdated: true };
    }

    case "play_again": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start a new match." };
      }
      const fresh = createImposterDrawingState(roomPlayers, state.roomId, now);
      Object.assign(state, fresh);
      return { ok: true, sessionUpdated: true };
    }

    default:
      return { ok: false, error: "Unknown action." };
  }
}

export function toImposterDrawingView(
  state: ImposterDrawingRoomState,
  viewerPlayerId: string
): ImposterDrawingClientView {
  const isParticipant = state.participantIds.includes(viewerPlayerId);
  const disconnectedSet = new Set(state.disconnectedIds);
  const waitingForNextMatch = Boolean(
    !isParticipant && state.connectedPlayerIds.includes(viewerPlayerId)
  );

  const isImposter =
    isParticipant && state.imposterPlayerId === viewerPlayerId;
  const myRole: "crewmate" | "imposter" | null = isParticipant
    ? isImposter
      ? "imposter"
      : "crewmate"
    : null;

  const isRevealPhase =
    state.phase === "RESULTS" || state.phase === "FINISHED";
  const showWordOnWordScreen =
    state.phase === "WORD_DISTRIBUTION" && isParticipant && !isImposter;

  const players: ImposterDrawingPlayerSummary[] = state.participantIds.map(
    (id) => ({
      id,
      name: state.participantNames[id] || "Player",
      penColor: state.participantPenColors[id]?.hex || "#F97316",
      penColorName: state.participantPenColors[id]?.name || "Orange",
      isHost: state.hostId === id,
      disconnected: disconnectedSet.has(id),
      hasDrawnRound1: hasSubmittedForRound(state, id, 1),
      hasDrawnRound2: hasSubmittedForRound(state, id, 2),
      hasVoted: Boolean(state.votes[id]),
    })
  );

  let currentCanvasImage: string | null = null;
  for (let i = state.drawings.length - 1; i >= 0; i -= 1) {
    const d = state.drawings[i];
    if (!d.timedOut && d.imageData) {
      currentCanvasImage = d.imageData;
      break;
    }
  }

  return {
    gameId: state.gameId,
    phase: state.phase,
    isParticipant,
    isSpectator: !isParticipant,
    waitingForNextMatch,
    currentRound: state.currentRound,
    turnOrder: [...state.turnOrder],
    currentDrawingPlayerId: state.currentDrawingPlayerId,
    phaseEndsAt: state.phaseEndsAt,
    myRole,
    // Strictly hide secretWord during drawing/voting phases AND never expose to Imposter before reveal
    secretWord:
      isRevealPhase || showWordOnWordScreen ? state.secretWord : null,
    secretCategory:
      isRevealPhase || (state.phase === "WORD_DISTRIBUTION" && isParticipant)
        ? state.secretCategory
        : null,
    players,
    drawings: [...state.drawings],
    currentCanvasImage,
    votedPlayerIds: Object.keys(state.votes),
    myVoteTargetId: isParticipant ? state.votes[viewerPlayerId] ?? null : null,
    results: isRevealPhase ? state.results : null,
  };
}
