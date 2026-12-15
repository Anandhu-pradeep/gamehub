import crypto from "crypto";
import {
  BingoActionPayload,
  BingoClientView,
  BingoPhase,
  BingoPlayerSummary,
} from "../game/bingo/types";

export const MIN_BINGO_PLAYERS = 2;
export const MAX_BINGO_PLAYERS = 8;

/**
 * All 12 winning line patterns on a 5x5 row-major Bingo grid:
 * 0..4 = 5 horizontal rows
 * 5..9 = 5 vertical columns
 * 10   = top-left to bottom-right diagonal
 * 11   = top-right to bottom-left diagonal
 */
export const BINGO_LINE_PATTERNS: ReadonlyArray<readonly [number, number, number, number, number]> =
  [
    // Horizontal rows
    [0, 1, 2, 3, 4],
    [5, 6, 7, 8, 9],
    [10, 11, 12, 13, 14],
    [15, 16, 17, 18, 19],
    [20, 21, 22, 23, 24],
    // Vertical columns
    [0, 5, 10, 15, 20],
    [1, 6, 11, 16, 21],
    [2, 7, 12, 17, 22],
    [3, 8, 13, 18, 23],
    [4, 9, 14, 19, 24],
    // Two diagonals
    [0, 6, 12, 18, 24],
    [4, 8, 12, 16, 20],
  ];

export interface BingoPlayerState {
  id: string;
  name: string;
  isHost: boolean;
  grid: number[] | null;
  setupReady: boolean;
  crossedCells: boolean[];
  completedLineIndices: number[];
  cutLettersCount: number;
  rank: number | null;
  finishedAt: number | null;
  disconnected: boolean;
}

export interface BingoRoomState {
  participantIds: string[];
  playersById: Record<string, BingoPlayerState>;
  hostId: string;
  phase: BingoPhase;
  gameNumber: number;
  /** Persistent rotation history across consecutive games in the same room */
  previousGameRosterIds: string[];
  previousStarterId: string | null;
  scheduledStarterId: string | null;
  currentCallerId: string | null;
  calledNumbers: number[];
  rankings: string[];
}

export function generateShuffledBingoGrid(): number[] {
  const nums = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

export function validateBingoGrid(
  grid: unknown
): { ok: true; grid: number[] } | { ok: false; error: string } {
  if (!Array.isArray(grid) || grid.length !== 25) {
    return { ok: false, error: "Bingo card must contain exactly 25 slots." };
  }

  const normalized: number[] = [];
  const seen = new Set<number>();

  for (let i = 0; i < grid.length; i += 1) {
    const val = Number(grid[i]);
    if (!Number.isInteger(val) || val < 1 || val > 25) {
      return {
        ok: false,
        error: "All 25 slots must be whole numbers between 1 and 25.",
      };
    }
    if (seen.has(val)) {
      return {
        ok: false,
        error: `Duplicate number ${val} is not allowed. Each number 1–25 must appear once.`,
      };
    }
    seen.add(val);
    normalized.push(val);
  }

  return { ok: true, grid: normalized };
}

export function detectCompletedLineIndices(
  crossedCells: boolean[],
  alreadyCompleted: number[]
): number[] {
  const existing = new Set(alreadyCompleted);
  const updated = [...alreadyCompleted];

  for (let lineIdx = 0; lineIdx < BINGO_LINE_PATTERNS.length; lineIdx += 1) {
    if (existing.has(lineIdx)) continue;
    const pattern = BINGO_LINE_PATTERNS[lineIdx];
    if (pattern.every((cellIdx) => crossedCells[cellIdx])) {
      existing.add(lineIdx);
      updated.push(lineIdx);
    }
  }

  return updated;
}

/**
 * Selects the deterministic starting player for the current game:
 * - Game 1: first eligible player in the room order.
 * - Consecutive games: advances clockwise after the previous starting player
 *   (skipping any player who left), wrapping around to the start.
 */
function selectNextStarterId(
  eligibleIds: string[],
  previousRosterIds: string[],
  previousStarterId: string | null
): string | null {
  if (eligibleIds.length === 0) return null;

  if (!previousStarterId) {
    return eligibleIds[0];
  }

  const eligibleSet = new Set(eligibleIds);
  const roster =
    previousRosterIds.length > 0 ? previousRosterIds : eligibleIds;
  const prevIdx = roster.indexOf(previousStarterId);

  if (prevIdx !== -1) {
    for (let offset = 1; offset <= roster.length; offset += 1) {
      const candidate = roster[(prevIdx + offset) % roster.length];
      if (eligibleSet.has(candidate)) {
        return candidate;
      }
    }
  }

  return eligibleIds[0];
}

function getNextActiveCallerId(
  state: BingoRoomState,
  afterPlayerId: string | null
): string | null {
  const ids = state.participantIds;
  if (ids.length === 0) return null;

  const isEligibleCaller = (id: string): boolean => {
    const p = state.playersById[id];
    return Boolean(p && !p.disconnected && p.rank === null);
  };

  const startIdx = afterPlayerId ? ids.indexOf(afterPlayerId) : -1;
  for (let offset = 1; offset <= ids.length; offset += 1) {
    const candidate = ids[(Math.max(-1, startIdx) + offset) % ids.length];
    if (isEligibleCaller(candidate)) {
      return candidate;
    }
  }

  return null;
}

function maybeBeginPlayingFromSetup(state: BingoRoomState): void {
  if (state.phase !== "setup") return;

  const activeIds = state.participantIds.filter(
    (id) => !state.playersById[id]?.disconnected
  );
  if (activeIds.length < MIN_BINGO_PLAYERS) return;

  const allReady = activeIds.every((id) => state.playersById[id]?.setupReady);
  if (!allReady) return;

  // Ensure scheduled starter is still present & eligible; otherwise rotate forward
  let starter = state.scheduledStarterId;
  if (!starter || !activeIds.includes(starter)) {
    starter = selectNextStarterId(
      activeIds,
      state.previousGameRosterIds,
      state.previousStarterId
    );
  }

  state.phase = "playing";
  state.scheduledStarterId = starter;
  state.currentCallerId = starter;
  if (starter) {
    state.previousStarterId = starter;
    state.previousGameRosterIds = [...state.participantIds];
  }
}

export function createBingoRoomState(
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  rotationState?: {
    gameNumber: number;
    previousGameRosterIds: string[];
    previousStarterId: string | null;
  }
): BingoRoomState {
  const active = roomPlayers.slice(0, MAX_BINGO_PLAYERS);
  const participantIds = active.map((p) => p.id);
  const playersById: Record<string, BingoPlayerState> = {};

  for (const p of active) {
    playersById[p.id] = {
      id: p.id,
      name: p.name,
      isHost: Boolean(p.isHost),
      grid: null,
      setupReady: false,
      crossedCells: Array<boolean>(25).fill(false),
      completedLineIndices: [],
      cutLettersCount: 0,
      rank: null,
      finishedAt: null,
      disconnected: false,
    };
  }

  const host = active.find((p) => p.isHost) ?? active[0];
  const gameNumber = rotationState ? rotationState.gameNumber + 1 : 1;
  const previousRoster = rotationState?.previousGameRosterIds ?? [];
  const previousStarter = rotationState?.previousStarterId ?? null;
  const scheduledStarterId = selectNextStarterId(
    participantIds,
    previousRoster,
    previousStarter
  );

  return {
    participantIds,
    playersById,
    hostId: host?.id ?? "",
    phase: "setup",
    gameNumber,
    previousGameRosterIds: previousRoster,
    previousStarterId: previousStarter,
    scheduledStarterId,
    currentCallerId: null,
    calledNumbers: [],
    rankings: [],
  };
}

export function syncBingoParticipants(
  state: BingoRoomState,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>
): void {
  const host = roomPlayers.find((p) => p.isHost);
  if (host) state.hostId = host.id;

  const presentMap = new Map(roomPlayers.map((p) => [p.id, p]));

  for (const id of state.participantIds) {
    const pState = state.playersById[id];
    if (!pState) continue;
    const roomPlayer = presentMap.get(id);
    if (roomPlayer) {
      pState.name = roomPlayer.name;
      pState.isHost = Boolean(roomPlayer.isHost || state.hostId === id);
      pState.disconnected = false;
    } else {
      pState.isHost = false;
      pState.disconnected = true;
    }
  }

  const activeIds = state.participantIds.filter(
    (id) => !state.playersById[id]?.disconnected
  );

  if (state.phase === "setup") {
    // Allow newly admitted players during pre-game setup before match starts
    for (const p of roomPlayers) {
      if (
        !state.participantIds.includes(p.id) &&
        state.participantIds.length < MAX_BINGO_PLAYERS
      ) {
        state.participantIds.push(p.id);
        state.playersById[p.id] = {
          id: p.id,
          name: p.name,
          isHost: Boolean(p.isHost),
          grid: null,
          setupReady: false,
          crossedCells: Array<boolean>(25).fill(false),
          completedLineIndices: [],
          cutLettersCount: 0,
          rank: null,
          finishedAt: null,
          disconnected: false,
        };
      }
    }

    // Allow players who left during pre-game setup to drop cleanly if needed
    if (
      state.scheduledStarterId &&
      state.playersById[state.scheduledStarterId]?.disconnected
    ) {
      state.scheduledStarterId = selectNextStarterId(
        activeIds,
        state.previousGameRosterIds,
        state.previousStarterId
      );
    }
    maybeBeginPlayingFromSetup(state);
    return;
  }

  if (state.phase === "playing") {
    if (activeIds.length === 0) {
      state.phase = "finished";
      state.currentCallerId = null;
      return;
    }

    const activeUnfinished = activeIds.filter(
      (id) => state.playersById[id]?.rank === null
    );
    if (activeUnfinished.length === 0) {
      state.phase = "finished";
      state.currentCallerId = null;
      return;
    }

    if (
      state.calledNumbers.length < 25 &&
      (!state.currentCallerId ||
        state.playersById[state.currentCallerId]?.disconnected ||
        state.playersById[state.currentCallerId]?.rank !== null)
    ) {
      state.currentCallerId = getNextActiveCallerId(
        state,
        state.currentCallerId
      );
    }
  }
}

export function handleBingoAction(
  state: BingoRoomState,
  actorId: string,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  action: BingoActionPayload
): { ok: boolean; error?: string } {
  if (!state.participantIds.includes(actorId)) {
    return { ok: false, error: "Only locked room participants can play this match." };
  }

  const actorState = state.playersById[actorId];
  const actorRoom = roomPlayers.find((p) => p.id === actorId);
  const isActorHost = Boolean(actorRoom?.isHost || state.hostId === actorId);

  if (!actorState) {
    return { ok: false, error: "Player state not found." };
  }

  switch (action.type) {
    case "submit_card": {
      if (state.phase !== "setup") {
        return { ok: false, error: "Cards can only be submitted before the game starts." };
      }
      if (actorState.setupReady) {
        return { ok: false, error: "Your Bingo card is already locked." };
      }

      const validated = validateBingoGrid(action.grid);
      if (!validated.ok) {
        return { ok: false, error: validated.error };
      }

      actorState.grid = validated.grid;
      actorState.crossedCells = Array<boolean>(25).fill(false);
      actorState.completedLineIndices = [];
      actorState.cutLettersCount = 0;
      actorState.rank = null;
      actorState.finishedAt = null;
      actorState.setupReady = true;

      maybeBeginPlayingFromSetup(state);
      return { ok: true };
    }

    case "call_number": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Numbers can only be called while the game is active." };
      }
      if (actorState.rank !== null) {
        return { ok: false, error: "Finished players cannot call numbers." };
      }
      if (state.currentCallerId !== actorId) {
        return { ok: false, error: "Wait for your turn to call a number." };
      }

      const num = Number(action.number);
      if (!Number.isInteger(num) || num < 1 || num > 25) {
        return { ok: false, error: "Select a valid number from 1 to 25." };
      }
      if (state.calledNumbers.includes(num)) {
        return { ok: false, error: `Number ${num} has already been called.` };
      }
      if (!actorState.grid || !actorState.grid.includes(num)) {
        return { ok: false, error: "That number is not on your Bingo grid." };
      }

      // 1. Record called number globally
      state.calledNumbers.push(num);

      // 2. Automatically cross out ONLY on the caller's own grid & detect new lines
      const cellIdx = actorState.grid.indexOf(num);
      if (cellIdx !== -1) {
        actorState.crossedCells[cellIdx] = true;
        actorState.completedLineIndices = detectCompletedLineIndices(
          actorState.crossedCells,
          actorState.completedLineIndices
        );
      }

      // 3. Advance caller turn (or clear caller if all 25 called)
      if (state.calledNumbers.length >= 25) {
        state.currentCallerId = null;
      } else {
        state.currentCallerId = getNextActiveCallerId(state, actorId);
      }

      return { ok: true };
    }

    case "mark_number": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Numbers can only be cut while the game is active." };
      }
      if (actorState.rank !== null) {
        return { ok: false, error: "Finished players cannot modify their grid." };
      }
      if (!actorState.grid || actorState.grid.length !== 25) {
        return { ok: false, error: "Your Bingo grid is not ready." };
      }

      const num = Number(action.number);
      if (!Number.isInteger(num) || num < 1 || num > 25) {
        return { ok: false, error: "Select a valid number from 1 to 25." };
      }
      if (!state.calledNumbers.includes(num)) {
        return { ok: false, error: `Number ${num} has not been called yet.` };
      }

      const cellIdx = actorState.grid.indexOf(num);
      if (cellIdx === -1) {
        return { ok: false, error: "That number is not on your Bingo grid." };
      }
      if (actorState.crossedCells[cellIdx]) {
        return { ok: false, error: `Number ${num} is already cut on your grid.` };
      }

      actorState.crossedCells[cellIdx] = true;
      actorState.completedLineIndices = detectCompletedLineIndices(
        actorState.crossedCells,
        actorState.completedLineIndices
      );
      return { ok: true };
    }

    case "cut_letter": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Letters can only be cut while the game is active." };
      }
      if (actorState.rank !== null) {
        return { ok: false, error: "You have already completed BINGO." };
      }

      const idx = Number(action.letterIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 4) {
        return { ok: false, error: "Invalid BINGO letter." };
      }
      if (idx < actorState.cutLettersCount) {
        return { ok: false, error: "This BINGO letter has already been cut." };
      }
      if (idx !== actorState.cutLettersCount) {
        return {
          ok: false,
          error: "Letters must be cut strictly in B-I-N-G-O order without skipping.",
        };
      }
      if (actorState.completedLineIndices.length < idx + 1) {
        return {
          ok: false,
          error: `Complete ${idx + 1} line${idx === 0 ? "" : "s"} before cutting this letter.`,
        };
      }

      actorState.cutLettersCount = idx + 1;

      if (actorState.cutLettersCount === 5) {
        if (actorState.completedLineIndices.length < 5) {
          actorState.cutLettersCount = 4;
          return { ok: false, error: "Need 5 completed lines to complete BINGO." };
        }
        if (!state.rankings.includes(actorId)) {
          state.rankings.push(actorId);
          actorState.rank = state.rankings.length;
          actorState.finishedAt = Date.now();
        }

        // Advance caller if the finisher was currently supposed to call
        const remainingUnfinished = state.participantIds.filter((id) => {
          const p = state.playersById[id];
          return p && !p.disconnected && p.rank === null;
        });

        if (remainingUnfinished.length === 0) {
          state.phase = "finished";
          state.currentCallerId = null;
        } else if (state.currentCallerId === actorId) {
          state.currentCallerId =
            state.calledNumbers.length >= 25
              ? null
              : getNextActiveCallerId(state, actorId);
        }
      }

      return { ok: true };
    }

    case "skip_turn": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can skip the current caller." };
      }
      if (state.phase !== "playing" || state.calledNumbers.length >= 25) {
        return { ok: false, error: "No active turn to skip." };
      }
      state.currentCallerId = getNextActiveCallerId(
        state,
        state.currentCallerId
      );
      return { ok: true };
    }

    case "end_game": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can end the game." };
      }
      if (state.phase === "finished") {
        return { ok: true };
      }
      state.phase = "finished";
      state.currentCallerId = null;
      return { ok: true };
    }

    case "play_again": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start a rematch." };
      }
      const presentParticipants = roomPlayers.filter(
        (p) => state.participantIds.includes(p.id) || state.phase === "finished"
      );
      if (presentParticipants.length < MIN_BINGO_PLAYERS) {
        return { ok: false, error: "Need at least 2 players to play again." };
      }

      const fresh = createBingoRoomState(presentParticipants, {
        gameNumber: state.gameNumber,
        previousGameRosterIds:
          state.previousGameRosterIds.length > 0
            ? state.previousGameRosterIds
            : state.participantIds,
        previousStarterId: state.previousStarterId ?? state.scheduledStarterId,
      });
      Object.assign(state, fresh);
      return { ok: true };
    }

    default:
      return { ok: false, error: "Unknown Bingo action." };
  }
}

export function toBingoPlayerView(
  state: BingoRoomState,
  viewerPlayerId: string
): BingoClientView {
  const isParticipant = state.participantIds.includes(viewerPlayerId);
  const me = isParticipant ? state.playersById[viewerPlayerId] : null;

  const players: BingoPlayerSummary[] = state.participantIds
    .map((id) => state.playersById[id])
    .filter((p): p is BingoPlayerState => Boolean(p))
    .map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      setupReady: p.setupReady,
      completedLinesCount: p.completedLineIndices.length,
      cutLettersCount: p.cutLettersCount,
      rank: p.rank,
      disconnected: p.disconnected,
    }));

  const myCrossed =
    me?.grid && me.grid.length === 25
      ? me.crossedCells.map((crossed) => Boolean(crossed))
      : Array<boolean>(25).fill(false);

  return {
    phase: state.phase,
    gameNumber: state.gameNumber,
    isParticipant,
    isSpectator: !isParticipant,
    scheduledStarterId: state.scheduledStarterId,
    currentCallerId: state.currentCallerId,
    calledNumbers: [...state.calledNumbers],
    lastCalledNumber:
      state.calledNumbers.length > 0
        ? state.calledNumbers[state.calledNumbers.length - 1]
        : null,
    players,
    rankings: [...state.rankings],
    myGrid: me?.grid ? [...me.grid] : null,
    myCrossedCells: myCrossed,
    myCompletedLineIndices: me ? [...me.completedLineIndices] : [],
    myCutLettersCount: me?.cutLettersCount ?? 0,
    myRank: me?.rank ?? null,
    mySetupReady: Boolean(me?.setupReady),
  };
}
