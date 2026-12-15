import crypto from "crypto";
import {
  PAR_ROLES,
  ParActionPayload,
  ParClientView,
  ParPhase,
  ParPlayerSummary,
  ParRoleId,
  ParRoundPlayerOutcome,
  ParRoundSummary,
} from "../game/police-and-robber/types";

export const MIN_PAR_PLAYERS = 3;
export const MAX_PAR_PLAYERS = 8;
export const AUTO_NEXT_ROUND_DELAY_MS = 9000;

const OPTIONAL_ROLE_ORDER: ParRoleId[] = [
  "queen",
  "minister",
  "soldier",
  "worker",
  "beggar",
];

export interface ParRoomState {
  participantIds: string[];
  participantNames: Record<string, string>;
  hostId: string;
  phase: ParPhase;
  roundNumber: number;
  rolesByPlayer: Record<string, ParRoleId>;
  policePlayerId: string | null;
  robberPlayerId: string | null;
  guessLocked: boolean;
  cumulativeScores: Record<string, number>;
  roundHistory: ParRoundSummary[];
  latestRoundResult: ParRoundSummary | null;
  departedIds: string[];
  connectedPlayerIds?: string[];
  autoAdvanceAt: number | null;
}

/**
 * Builds the exact role pool for N players (3 to 8):
 * Mandatory: King, Police, Robber.
 * Remaining slots filled cleanly in order: Queen, Minister, Soldier, Worker, Beggar.
 */
export function buildRolesForPlayerCount(playerCount: number): ParRoleId[] {
  const clamped = Math.max(MIN_PAR_PLAYERS, Math.min(MAX_PAR_PLAYERS, playerCount));
  const pool: ParRoleId[] = ["king", "police", "robber"];
  const extraNeeded = clamped - pool.length;
  for (let i = 0; i < extraNeeded; i += 1) {
    pool.push(OPTIONAL_ROLE_ORDER[i]);
  }
  return pool;
}

function shuffleInPlace<T>(items: T[]): void {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
}

/**
 * Cryptographically assigns unique roles to each participating player.
 * When previousPolicePlayerId is supplied (and more than one player exists),
 * guarantees a different player is assigned as Police in consecutive rounds.
 */
export function assignRolesForPlayers(
  playerIds: string[],
  previousPolicePlayerId?: string | null
): Record<string, ParRoleId> {
  const roles = buildRolesForPlayerCount(playerIds.length);
  const assignment: Record<string, ParRoleId> = {};

  const canRotatePolice =
    Boolean(previousPolicePlayerId) &&
    playerIds.length > 1 &&
    playerIds.includes(previousPolicePlayerId as string);

  if (canRotatePolice) {
    const eligiblePolice = playerIds.filter(
      (id) => id !== previousPolicePlayerId
    );
    const chosenPoliceId =
      eligiblePolice[crypto.randomInt(0, eligiblePolice.length)];
    assignment[chosenPoliceId] = "police";

    const remainingPlayers = playerIds.filter((id) => id !== chosenPoliceId);
    const remainingRoles = roles.filter((r) => r !== "police");
    shuffleInPlace(remainingRoles);
    for (let i = 0; i < remainingPlayers.length; i += 1) {
      assignment[remainingPlayers[i]] = remainingRoles[i];
    }
    return assignment;
  }

  shuffleInPlace(roles);
  for (let i = 0; i < playerIds.length; i += 1) {
    assignment[playerIds[i]] = roles[i];
  }
  return assignment;
}

/**
 * Computes consistent competition rankings (1, 1, 3 on ties).
 */
export function computeRanks(
  entries: Array<{ id: string; score: number }>
): Record<string, number> {
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  const ranks: Record<string, number> = {};
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i].score < sorted[i - 1].score) {
      currentRank = i + 1;
    }
    ranks[sorted[i].id] = currentRank;
  }
  return ranks;
}

function dealNextRound(state: ParRoomState, activeIds: string[]): void {
  const previousPoliceId = state.policePlayerId;
  state.roundNumber += 1;
  state.guessLocked = false;
  state.latestRoundResult = null;
  state.autoAdvanceAt = null;
  state.departedIds = state.departedIds.filter((id) => !activeIds.includes(id));

  const assignment = assignRolesForPlayers(activeIds, previousPoliceId);
  state.rolesByPlayer = assignment;

  let policeId: string | null = null;
  let robberId: string | null = null;
  for (const id of activeIds) {
    if (assignment[id] === "police") policeId = id;
    if (assignment[id] === "robber") robberId = id;
  }
  state.policePlayerId = policeId;
  state.robberPlayerId = robberId;
  state.phase = "playing";
}

export function createParRoomState(
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  previousPolicePlayerId?: string | null
): ParRoomState {
  const active = roomPlayers.slice(0, MAX_PAR_PLAYERS);
  const participantIds = active.map((p) => p.id);
  const participantNames: Record<string, string> = {};
  const cumulativeScores: Record<string, number> = {};

  for (const p of active) {
    participantNames[p.id] = p.name;
    cumulativeScores[p.id] = 0;
  }

  const host = active.find((p) => p.isHost) ?? active[0];

  if (active.length < MIN_PAR_PLAYERS) {
    return {
      participantIds,
      participantNames,
      hostId: host?.id ?? "",
      phase: "waiting_players",
      roundNumber: 0,
      rolesByPlayer: {},
      policePlayerId: null,
      robberPlayerId: null,
      guessLocked: false,
      cumulativeScores,
      roundHistory: [],
      latestRoundResult: null,
      departedIds: [],
      connectedPlayerIds: [...participantIds],
      autoAdvanceAt: null,
    };
  }

  const state: ParRoomState = {
    participantIds,
    participantNames,
    hostId: host?.id ?? participantIds[0],
    phase: "playing",
    roundNumber: 0,
    rolesByPlayer: {},
    policePlayerId: previousPolicePlayerId ?? null,
    robberPlayerId: null,
    guessLocked: false,
    cumulativeScores,
    roundHistory: [],
    latestRoundResult: null,
    departedIds: [],
    connectedPlayerIds: [...participantIds],
    autoAdvanceAt: null,
  };

  dealNextRound(state, participantIds);
  return state;
}

export function syncParParticipants(
  state: ParRoomState,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>
): void {
  const host = roomPlayers.find((p) => p.isHost);
  if (host) state.hostId = host.id;
  state.connectedPlayerIds = roomPlayers.map((p) => p.id);

  for (const p of roomPlayers) {
    if (state.participantIds.includes(p.id)) {
      state.participantNames[p.id] = p.name;
    }
  }

  if (state.phase === "waiting_players") {
    const fresh = createParRoomState(roomPlayers);
    Object.assign(state, fresh);
    return;
  }

  if (state.phase === "game_over") return;

  const presentSet = new Set(roomPlayers.map((p) => p.id));

  // Admit newly joined or returning players cleanly at round boundaries
  if (state.phase === "round_result") {
    for (const p of roomPlayers) {
      if (!state.participantIds.includes(p.id) && state.participantIds.length < MAX_PAR_PLAYERS) {
        state.participantIds.push(p.id);
        state.participantNames[p.id] = p.name;
        state.cumulativeScores[p.id] = state.cumulativeScores[p.id] ?? 0;
      }
      state.departedIds = state.departedIds.filter((id) => !presentSet.has(id));
    }
    for (const id of state.participantIds) {
      if (!presentSet.has(id) && !state.departedIds.includes(id)) {
        state.departedIds.push(id);
      }
    }
    return;
  }

  // While a round is actively in progress, keep returning/newly-admitted players queued until next round
  for (const p of roomPlayers) {
    if (!state.participantIds.includes(p.id) && state.participantIds.length < MAX_PAR_PLAYERS) {
      state.participantIds.push(p.id);
      state.participantNames[p.id] = p.name;
      state.cumulativeScores[p.id] = state.cumulativeScores[p.id] ?? 0;
      if (!state.departedIds.includes(p.id)) {
        state.departedIds.push(p.id);
      }
    }
  }

  for (const id of state.participantIds) {
    if (!presentSet.has(id) && !state.departedIds.includes(id)) {
      state.departedIds.push(id);
    }
  }

  const activeRemaining = state.participantIds.filter(
    (id) => !state.departedIds.includes(id)
  );

  // If fewer than 3 players remain active, stop match cleanly & preserve cumulative scores
  if (activeRemaining.length < MIN_PAR_PLAYERS) {
    state.phase = "game_over";
    state.autoAdvanceAt = null;
    return;
  }

  // If Police or Robber left mid-round before guess was made, auto-redeal round among remaining active players
  if (
    state.phase === "playing" &&
    ((state.policePlayerId && state.departedIds.includes(state.policePlayerId)) ||
      (state.robberPlayerId && state.departedIds.includes(state.robberPlayerId)))
  ) {
    state.roundNumber = Math.max(0, state.roundNumber - 1);
    dealNextRound(state, activeRemaining);
  }
}

export function handleParAction(
  state: ParRoomState,
  actorId: string,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  action: ParActionPayload
): { ok: boolean; error?: string } {
  if (!state.participantIds.includes(actorId)) {
    return { ok: false, error: "Spectators cannot perform game actions." };
  }

  const actor = roomPlayers.find((p) => p.id === actorId);
  const isActorHost = Boolean(actor?.isHost || state.hostId === actorId);
  const activeIds = state.participantIds.filter(
    (id) => !state.departedIds.includes(id)
  );

  switch (action.type) {
    case "submit_guess": {
      if (state.phase !== "playing") {
        return { ok: false, error: "Guesses can only be submitted during active play." };
      }
      if (state.guessLocked) {
        return { ok: false, error: "A guess has already been submitted for this round." };
      }
      if (actorId !== state.policePlayerId) {
        return { ok: false, error: "Only the Police player can submit a guess." };
      }
      if (
        !activeIds.includes(action.suspectPlayerId) ||
        action.suspectPlayerId === actorId
      ) {
        return { ok: false, error: "Select a valid suspect player." };
      }

      state.guessLocked = true;
      const policeCorrect = action.suspectPlayerId === state.robberPlayerId;

      const outcomes: ParRoundPlayerOutcome[] = [];
      for (const id of activeIds) {
        const role = state.rolesByPlayer[id];
        if (!role) continue;
        let roundScore = PAR_ROLES[role].baseScore;
        if (role === "police") {
          roundScore = policeCorrect ? 500 : 0;
        } else if (role === "robber") {
          roundScore = policeCorrect ? 0 : 500;
        }
        state.cumulativeScores[id] =
          (state.cumulativeScores[id] ?? 0) + roundScore;

        outcomes.push({
          playerId: id,
          playerName: state.participantNames[id] || "Player",
          role,
          roundScore,
          totalScore: state.cumulativeScores[id],
        });
      }

      const summary: ParRoundSummary = {
        roundNumber: state.roundNumber,
        policePlayerId: actorId,
        policePlayerName: state.participantNames[actorId] || "Police",
        robberPlayerId: state.robberPlayerId || "",
        robberPlayerName: state.robberPlayerId
          ? state.participantNames[state.robberPlayerId] || "Robber"
          : "Robber",
        guessedPlayerId: action.suspectPlayerId,
        guessedPlayerName:
          state.participantNames[action.suspectPlayerId] || "Player",
        policeCorrect,
        outcomes,
        timestamp: Date.now(),
      };

      state.latestRoundResult = summary;
      state.roundHistory.push(summary);
      state.phase = "round_result";
      // Any player who already rejoined mid-round becomes ready for the upcoming round
      if (state.connectedPlayerIds && state.connectedPlayerIds.length > 0) {
        const connectedSet = new Set(state.connectedPlayerIds);
        state.departedIds = state.departedIds.filter((id) => !connectedSet.has(id));
      }
      state.autoAdvanceAt = Date.now() + AUTO_NEXT_ROUND_DELAY_MS;
      return { ok: true };
    }

    case "next_round": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start the next round." };
      }
      if (state.phase !== "round_result") {
        return { ok: false, error: "Current round is not finished yet." };
      }
      if (activeIds.length < MIN_PAR_PLAYERS) {
        state.phase = "game_over";
        state.autoAdvanceAt = null;
        return { ok: false, error: "Need at least 3 active players to continue." };
      }
      dealNextRound(state, activeIds);
      return { ok: true };
    }

    case "stop_game": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can stop the game." };
      }
      if (state.phase === "game_over") {
        return { ok: true };
      }
      state.phase = "game_over";
      state.autoAdvanceAt = null;
      return { ok: true };
    }

    case "new_game": {
      if (!isActorHost) {
        return { ok: false, error: "Only the host can start a new match." };
      }
      const fresh = createParRoomState(roomPlayers, state.policePlayerId);
      Object.assign(state, fresh);
      return { ok: true };
    }

    default:
      return { ok: false, error: "Unknown Police and Robber action." };
  }
}

export function advanceParAutoRound(state: ParRoomState): boolean {
  if (state.phase !== "round_result") return false;
  const activeIds = state.participantIds.filter(
    (id) => !state.departedIds.includes(id)
  );
  if (activeIds.length < MIN_PAR_PLAYERS) {
    state.phase = "game_over";
    state.autoAdvanceAt = null;
    return true;
  }
  dealNextRound(state, activeIds);
  return true;
}

export function toParPlayerView(
  state: ParRoomState,
  viewerPlayerId: string
): ParClientView {
  const isParticipant = state.participantIds.includes(viewerPlayerId);
  const departedSet = new Set(state.departedIds);

  const scoreEntries = state.participantIds.map((id) => ({
    id,
    score: state.cumulativeScores[id] ?? 0,
  }));
  const ranks = computeRanks(scoreEntries);

  const players: ParPlayerSummary[] = state.participantIds
    .map((id) => ({
      id,
      name: state.participantNames[id] || "Player",
      isHost: state.hostId === id,
      totalScore: state.cumulativeScores[id] ?? 0,
      rank: ranks[id] ?? 1,
      isPolice: state.policePlayerId === id,
      disconnected: departedSet.has(id),
    }))
    .sort((a, b) => a.rank - b.rank || b.totalScore - a.totalScore);

  const waitingForNextRound = Boolean(
    isParticipant &&
      state.phase === "playing" &&
      departedSet.has(viewerPlayerId) &&
      state.connectedPlayerIds?.includes(viewerPlayerId)
  );

  // Strictly send ONLY viewer's own secret role; spectators & queued returners never see active round roles
  const myRole =
    isParticipant && !waitingForNextRound
      ? state.rolesByPlayer[viewerPlayerId] ?? null
      : null;

  return {
    phase: state.phase,
    roundNumber: state.roundNumber,
    isParticipant,
    isSpectator: !isParticipant,
    waitingForNextRound,
    myRole,
    policePlayerId: state.policePlayerId,
    players,
    latestRoundResult:
      state.phase === "round_result" || state.phase === "game_over"
        ? state.latestRoundResult
        : null,
    roundHistory: [...state.roundHistory],
    autoAdvanceAt: state.autoAdvanceAt,
  };
}
