import crypto from "crypto";
import {
  CardRank,
  CardSuit,
  DonkeyActionPayload,
  DonkeyActivityItem,
  DonkeyCard,
  DonkeyClientView,
  DonkeyPhase,
  DonkeyPlayerSummary,
  SUIT_ORDER,
  TablePlay,
  formatCardShort,
} from "../game/donkey-master/types";

export const MIN_DONKEY_PLAYERS = 3;
export const MAX_DONKEY_PLAYERS = 7;

const SUITS: CardSuit[] = ["spades", "hearts", "clubs", "diamonds"];
const RANKS: CardRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export interface DonkeyRoomState {
  participantIds: string[];
  participantNames: Record<string, string>;
  hostId: string;
  phase: DonkeyPhase;
  hands: Record<string, DonkeyCard[]>;
  tablePile: TablePlay[];
  leadSuit: CardSuit | null;
  trickNumber: number;
  trickActivePlayerIds: string[];
  playedInTrickIds: string[];
  currentTurnPlayerId: string | null;
  discardedCount: number;
  safeOrder: string[];
  winnerId: string | null;
  donkeyId: string | null;
  departedIds: string[];
  activities: DonkeyActivityItem[];
  lastEventText: string | null;
  seqCounter: number;
}

export function createStandardDeck(): DonkeyCard[] {
  const deck: DonkeyCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
      });
    }
  }
  return deck;
}

export function shuffleDeck(cards: DonkeyCard[]): DonkeyCard[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sortHand(hand: DonkeyCard[]): DonkeyCard[] {
  return [...hand].sort((a, b) => {
    const suitDiff = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    if (suitDiff !== 0) return suitDiff;
    return a.rank - b.rank;
  });
}

export function dealCards(playerIds: string[]): Record<string, DonkeyCard[]> {
  const hands: Record<string, DonkeyCard[]> = {};
  for (const id of playerIds) {
    hands[id] = [];
  }
  const deck = shuffleDeck(createStandardDeck());
  for (let i = 0; i < deck.length; i += 1) {
    const targetId = playerIds[i % playerIds.length];
    hands[targetId].push(deck[i]);
  }
  for (const id of playerIds) {
    hands[id] = sortHand(hands[id]);
  }
  return hands;
}

function pushActivity(
  state: DonkeyRoomState,
  message: string,
  tone: DonkeyActivityItem["tone"] = "info"
) {
  state.seqCounter += 1;
  state.lastEventText = message;
  state.activities.push({
    seq: state.seqCounter,
    message,
    tone,
    timestamp: Date.now(),
  });
  if (state.activities.length > 30) {
    state.activities = state.activities.slice(-30);
  }
}

export function createDonkeyRoomState(
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>
): DonkeyRoomState {
  const active = roomPlayers.slice(0, MAX_DONKEY_PLAYERS);
  const participantIds = active.map((p) => p.id);
  const participantNames: Record<string, string> = {};
  for (const p of active) {
    participantNames[p.id] = p.name;
  }
  const host = active.find((p) => p.isHost) ?? active[0];

  if (active.length < MIN_DONKEY_PLAYERS) {
    return {
      participantIds,
      participantNames,
      hostId: host?.id ?? "",
      phase: "waiting_players",
      hands: {},
      tablePile: [],
      leadSuit: null,
      trickNumber: 0,
      trickActivePlayerIds: [],
      playedInTrickIds: [],
      currentTurnPlayerId: null,
      discardedCount: 0,
      safeOrder: [],
      winnerId: null,
      donkeyId: null,
      departedIds: [],
      activities: [],
      lastEventText: null,
      seqCounter: 0,
    };
  }

  const hands = dealCards(participantIds);
  const aceHolder =
    participantIds.find((id) =>
      hands[id].some((card) => card.id === "spades-14")
    ) ?? participantIds[0];

  const state: DonkeyRoomState = {
    participantIds,
    participantNames,
    hostId: host?.id ?? participantIds[0],
    phase: "playing",
    hands,
    tablePile: [],
    leadSuit: null,
    trickNumber: 1,
    trickActivePlayerIds: [...participantIds],
    playedInTrickIds: [],
    currentTurnPlayerId: aceHolder,
    discardedCount: 0,
    safeOrder: [],
    winnerId: null,
    donkeyId: null,
    departedIds: [],
    activities: [],
    lastEventText: null,
    seqCounter: 0,
  };

  pushActivity(
    state,
    `52 cards dealt! ${participantNames[aceHolder]} holds A♠ and leads Trick 1.`,
    "info"
  );

  return state;
}

export function getPlayableCardIds(
  state: DonkeyRoomState,
  playerId: string
): string[] {
  if (state.phase !== "playing") return [];
  if (state.currentTurnPlayerId !== playerId) return [];

  const hand = state.hands[playerId] ?? [];
  if (hand.length === 0) return [];

  // Opening move of Trick 1 MUST be the Ace of Spades
  if (state.trickNumber === 1 && state.tablePile.length === 0) {
    const hasAceSpades = hand.some((c) => c.id === "spades-14");
    return hasAceSpades ? ["spades-14"] : hand.map((c) => c.id);
  }

  // Leading a new trick: any card in hand is legal
  if (state.tablePile.length === 0 || !state.leadSuit) {
    return hand.map((c) => c.id);
  }

  // Following in an existing trick: MUST follow leadSuit if holding any
  const matchingSuit = hand.filter((c) => c.suit === state.leadSuit);
  if (matchingSuit.length > 0) {
    return matchingSuit.map((c) => c.id);
  }

  // Out of leadSuit -> any card may be played to cut (Vettu / Thulla)
  return hand.map((c) => c.id);
}

function findNextActiveAfter(
  participantIds: string[],
  hands: Record<string, DonkeyCard[]>,
  departedSet: Set<string>,
  anchorId: string
): string | null {
  const n = participantIds.length;
  if (n === 0) return null;
  const startIdx = Math.max(0, participantIds.indexOf(anchorId));
  for (let offset = 1; offset <= n; offset += 1) {
    const candidate = participantIds[(startIdx + offset) % n];
    if (!departedSet.has(candidate) && (hands[candidate]?.length ?? 0) > 0) {
      return candidate;
    }
  }
  return null;
}

function finalizeTrickAndCheckOutcome(
  state: DonkeyRoomState,
  candidateNextLeader: string,
  justFinishedCandidates: string[]
): void {
  const departedSet = new Set(state.departedIds);

  // Mark anyone who has 0 cards now as Safe (and not previously marked)
  for (const id of justFinishedCandidates) {
    if (
      !departedSet.has(id) &&
      (state.hands[id]?.length ?? 0) === 0 &&
      !state.safeOrder.includes(id)
    ) {
      state.safeOrder.push(id);
      const rankNum = state.safeOrder.length;
      pushActivity(
        state,
        `${state.participantNames[id]} emptied their hand and is SAFE (#${rankNum})!`,
        "safe"
      );
    }
  }

  const remainingActive = state.participantIds.filter(
    (id) => !departedSet.has(id) && (state.hands[id]?.length ?? 0) > 0
  );

  if (remainingActive.length === 1) {
    const loserId = remainingActive[0];
    state.phase = "finished";
    state.donkeyId = loserId;
    state.winnerId = state.safeOrder[0] ?? null;
    state.currentTurnPlayerId = null;
    pushActivity(
      state,
      `Match Over! ${state.participantNames[loserId]} is stuck with ${state.hands[loserId].length} card(s) — crowned the DONKEY!`,
      "win"
    );
    return;
  }

  if (remainingActive.length === 0) {
    state.phase = "finished";
    state.donkeyId = null;
    state.winnerId = state.safeOrder[0] ?? candidateNextLeader;
    state.currentTurnPlayerId = null;
    pushActivity(state, "All players cleared their hands cleanly!", "win");
    return;
  }

  // Advance to next trick
  state.trickNumber += 1;
  state.trickActivePlayerIds = remainingActive;
  state.playedInTrickIds = [];

  if (
    !departedSet.has(candidateNextLeader) &&
    (state.hands[candidateNextLeader]?.length ?? 0) > 0
  ) {
    state.currentTurnPlayerId = candidateNextLeader;
  } else {
    state.currentTurnPlayerId = findNextActiveAfter(
      state.participantIds,
      state.hands,
      departedSet,
      candidateNextLeader
    );
  }
}

export function syncDonkeyParticipants(
  state: DonkeyRoomState,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>
): void {
  const host = roomPlayers.find((p) => p.isHost);
  if (host) state.hostId = host.id;

  for (const p of roomPlayers) {
    if (state.participantIds.includes(p.id)) {
      state.participantNames[p.id] = p.name;
    }
  }

  if (state.phase === "waiting_players") {
    const fresh = createDonkeyRoomState(roomPlayers);
    Object.assign(state, fresh);
    return;
  }

  if (state.phase !== "playing") return;

  const presentSet = new Set(roomPlayers.map((p) => p.id));
  let changed = false;

  for (const id of state.participantIds) {
    if (!presentSet.has(id) && !state.departedIds.includes(id)) {
      state.departedIds.push(id);
      const droppedCount = state.hands[id]?.length ?? 0;
      state.discardedCount += droppedCount;
      state.hands[id] = [];
      state.trickActivePlayerIds = state.trickActivePlayerIds.filter(
        (pid) => pid !== id
      );
      changed = true;
      pushActivity(
        state,
        `${state.participantNames[id]} left the table (${droppedCount} card(s) discarded).`,
        "cut"
      );
    }
  }

  if (!changed) return;

  const departedSet = new Set(state.departedIds);
  const remainingActive = state.participantIds.filter(
    (id) => !departedSet.has(id) && (state.hands[id]?.length ?? 0) > 0
  );

  if (remainingActive.length <= 1) {
    state.phase = "finished";
    state.donkeyId = remainingActive.length === 1 ? remainingActive[0] : null;
    state.winnerId = state.safeOrder[0] ?? null;
    state.currentTurnPlayerId = null;
    if (state.donkeyId) {
      pushActivity(
        state,
        `${state.participantNames[state.donkeyId]} is the last player holding cards — DONKEY!`,
        "win"
      );
    }
    return;
  }

  // If current turn belonged to the departed player, advance or resolve trick
  if (state.currentTurnPlayerId && departedSet.has(state.currentTurnPlayerId)) {
    const pendingInTrick = state.trickActivePlayerIds.filter(
      (id) => !state.playedInTrickIds.includes(id)
    );
    if (pendingInTrick.length === 0 && state.tablePile.length > 0) {
      // Everyone still in the trick has played cleanly
      let highest = state.tablePile[0];
      for (const play of state.tablePile) {
        if (
          play.card.suit === state.leadSuit &&
          (highest.card.suit !== state.leadSuit ||
            play.card.rank > highest.card.rank)
        ) {
          highest = play;
        }
      }
      state.discardedCount += state.tablePile.length;
      const trickPlayers = state.tablePile.map((p) => p.playerId);
      state.tablePile = [];
      state.leadSuit = null;
      finalizeTrickAndCheckOutcome(state, highest.playerId, trickPlayers);
    } else {
      state.currentTurnPlayerId =
        pendingInTrick[0] ??
        findNextActiveAfter(
          state.participantIds,
          state.hands,
          departedSet,
          state.currentTurnPlayerId
        );
    }
  }
}

export function handleDonkeyAction(
  state: DonkeyRoomState,
  actorId: string,
  roomPlayers: Array<{ id: string; name: string; isHost?: boolean }>,
  action: DonkeyActionPayload
): { ok: boolean; error?: string } {
  if (!state.participantIds.includes(actorId)) {
    return {
      ok: false,
      error: "Spectators cannot perform card actions.",
    };
  }

  if (action.type === "new_match") {
    const actor = roomPlayers.find((p) => p.id === actorId);
    if (!actor?.isHost && state.phase !== "finished") {
      return {
        ok: false,
        error: "Only the host can restart an active match.",
      };
    }
    const fresh = createDonkeyRoomState(roomPlayers);
    Object.assign(state, fresh);
    return { ok: true };
  }

  if (action.type !== "play_card") {
    return { ok: false, error: "Unsupported Donkey Master action." };
  }

  if (state.phase !== "playing") {
    return { ok: false, error: "Game is not currently in active play." };
  }

  if (state.currentTurnPlayerId !== actorId) {
    return { ok: false, error: "Wait for your turn before playing a card." };
  }

  const hand = state.hands[actorId] ?? [];
  const cardIndex = hand.findIndex((c) => c.id === action.cardId);
  if (cardIndex === -1) {
    return { ok: false, error: "Card is not in your hand." };
  }

  const legalIds = getPlayableCardIds(state, actorId);
  if (!legalIds.includes(action.cardId)) {
    if (state.trickNumber === 1 && state.tablePile.length === 0) {
      return { ok: false, error: "First trick must open with the Ace of Spades (A♠)." };
    }
    return {
      ok: false,
      error: `You must follow the led suit (${state.leadSuit}).`,
    };
  }

  const playedCard = hand[cardIndex];
  state.hands[actorId] = [
    ...hand.slice(0, cardIndex),
    ...hand.slice(cardIndex + 1),
  ];

  const actorName = state.participantNames[actorId] || "Player";
  const isFirstInTrick = state.tablePile.length === 0;
  if (isFirstInTrick) {
    state.leadSuit = playedCard.suit;
  }

  state.tablePile.push({
    playerId: actorId,
    playerName: actorName,
    card: playedCard,
  });
  state.playedInTrickIds.push(actorId);

  const departedSet = new Set(state.departedIds);

  // Check Cut (Vettu / Thulla) when playing off-suit
  if (state.leadSuit && playedCard.suit !== state.leadSuit) {
    const leadPlays = state.tablePile.filter(
      (p) => p.card.suit === state.leadSuit
    );
    let highestPlay = leadPlays[0] ?? state.tablePile[0];
    for (const p of leadPlays) {
      if (p.card.rank > highestPlay.card.rank) {
        highestPlay = p;
      }
    }

    const victimId = highestPlay.playerId;
    const pickupCards = state.tablePile.map((p) => p.card);
    const victimHand = state.hands[victimId] ?? [];
    state.hands[victimId] = sortHand([...victimHand, ...pickupCards]);

    const trickParticipants = state.tablePile
      .map((p) => p.playerId)
      .filter((id) => id !== victimId);

    state.tablePile = [];
    state.leadSuit = null;

    pushActivity(
      state,
      `VETTU! ${actorName} cut with ${formatCardShort(playedCard)} — ${state.participantNames[victimId]} (${formatCardShort(highestPlay.card)}) picks up ${pickupCards.length} cards!`,
      "cut"
    );

    finalizeTrickAndCheckOutcome(state, victimId, trickParticipants);
    return { ok: true };
  }

  // Followed suit — check if trick still has pending active players
  const remainingInTrick = state.trickActivePlayerIds.filter(
    (id) => !departedSet.has(id) && !state.playedInTrickIds.includes(id)
  );

  if (remainingInTrick.length > 0) {
    const n = state.trickActivePlayerIds.length;
    const idx = Math.max(0, state.trickActivePlayerIds.indexOf(actorId));
    let nextTurn: string | null = null;
    for (let offset = 1; offset <= n; offset += 1) {
      const candidate = state.trickActivePlayerIds[(idx + offset) % n];
      if (!departedSet.has(candidate) && !state.playedInTrickIds.includes(candidate)) {
        nextTurn = candidate;
        break;
      }
    }
    state.currentTurnPlayerId = nextTurn ?? remainingInTrick[0];
    pushActivity(
      state,
      `${actorName} played ${formatCardShort(playedCard)}.`,
      "info"
    );
    return { ok: true };
  }

  // Clean trick finished (all active players followed leadSuit)
  let highestPlay = state.tablePile[0];
  for (const p of state.tablePile) {
    if (p.card.rank > highestPlay.card.rank) {
      highestPlay = p;
    }
  }

  const clearedCount = state.tablePile.length;
  state.discardedCount += clearedCount;
  const trickPlayers = state.tablePile.map((p) => p.playerId);
  state.tablePile = [];
  state.leadSuit = null;

  pushActivity(
    state,
    `${state.participantNames[highestPlay.playerId]} won Trick #${state.trickNumber} with ${formatCardShort(highestPlay.card)} (${clearedCount} cards cleared).`,
    "info"
  );

  finalizeTrickAndCheckOutcome(state, highestPlay.playerId, trickPlayers);
  return { ok: true };
}

export function toDonkeyPlayerView(
  state: DonkeyRoomState,
  viewerPlayerId: string
): DonkeyClientView {
  const isParticipant = state.participantIds.includes(viewerPlayerId);
  const departedSet = new Set(state.departedIds);

  const players: DonkeyPlayerSummary[] = state.participantIds.map((id) => {
    const safeIdx = state.safeOrder.indexOf(id);
    return {
      id,
      name: state.participantNames[id] || "Player",
      isHost: state.hostId === id,
      cardCount: state.hands[id]?.length ?? 0,
      isSafe: safeIdx !== -1,
      safeRank: safeIdx !== -1 ? safeIdx + 1 : null,
      isDonkey: state.donkeyId === id,
      disconnected: departedSet.has(id),
    };
  });

  // Strict privacy: send ONLY viewer's own cards; opponents & spectators never see other hands
  const myHand = isParticipant ? [...(state.hands[viewerPlayerId] ?? [])] : [];
  const playableCardIds = isParticipant
    ? getPlayableCardIds(state, viewerPlayerId)
    : [];

  return {
    phase: state.phase,
    isParticipant,
    isSpectator: !isParticipant,
    myHand,
    playableCardIds,
    players,
    currentTurnPlayerId: state.currentTurnPlayerId,
    leadSuit: state.leadSuit,
    tablePile: [...state.tablePile],
    trickNumber: state.trickNumber,
    discardedCount: state.discardedCount,
    winnerId: state.winnerId,
    donkeyId: state.donkeyId,
    safeOrder: [...state.safeOrder],
    activities: [...state.activities],
    lastEventText: state.lastEventText,
  };
}
