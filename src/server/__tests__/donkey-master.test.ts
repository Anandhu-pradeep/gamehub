import assert from "node:assert/strict";
import {
  createDonkeyRoomState,
  dealCards,
  DonkeyRoomState,
  getPlayableCardIds,
  handleDonkeyAction,
  syncDonkeyParticipants,
  toDonkeyPlayerView,
} from "../donkey-master-engine";

function makePlayers(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    isHost: i === 0,
  }));
}

function testCardDistribution() {
  for (let n = 3; n <= 7; n += 1) {
    const ids = makePlayers(n).map((p) => p.id);
    const hands = dealCards(ids);
    const seen = new Set<string>();
    const sizes: number[] = [];

    for (const id of ids) {
      sizes.push(hands[id].length);
      for (const c of hands[id]) {
        assert.equal(seen.has(c.id), false, `Duplicate card ${c.id}`);
        seen.add(c.id);
      }
    }

    assert.equal(seen.size, 52, `Expected 52 unique cards for ${n} players`);
    const min = Math.min(...sizes);
    const max = Math.max(...sizes);
    assert.ok(max - min <= 1, `Uneven deal for ${n} players: ${sizes}`);
  }
}

function testOpeningLeadAndFollowSuit() {
  const players = makePlayers(4);
  const state = createDonkeyRoomState(players);
  assert.equal(state.phase, "playing");
  assert.equal(state.trickNumber, 1);

  const starterId = state.currentTurnPlayerId!;
  assert.ok(
    state.hands[starterId].some((c) => c.id === "spades-14"),
    "Ace of Spades holder must lead Trick 1"
  );

  const nonAce = state.hands[starterId].find((c) => c.id !== "spades-14");
  assert.ok(nonAce);
  const badOpen = handleDonkeyAction(state, starterId, players, {
    type: "play_card",
    cardId: nonAce.id,
  });
  assert.equal(badOpen.ok, false, "Should reject non-Ace-of-Spades on Trick 1");

  // Out-of-turn must fail
  const otherId = players.find((p) => p.id !== starterId)!.id;
  const outOfTurn = handleDonkeyAction(state, otherId, players, {
    type: "play_card",
    cardId: state.hands[otherId][0].id,
  });
  assert.equal(outOfTurn.ok, false, "Out-of-turn play must fail");

  // Play Ace of Spades
  const okOpen = handleDonkeyAction(state, starterId, players, {
    type: "play_card",
    cardId: "spades-14",
  });
  assert.equal(okOpen.ok, true);
  assert.equal(state.leadSuit, "spades");

  // Verify privacy: next player view only sees their own hand
  const p2View = toDonkeyPlayerView(state, otherId);
  assert.equal(p2View.myHand.length, state.hands[otherId].length);
  const specView = toDonkeyPlayerView(state, "spectator-99");
  assert.equal(specView.isSpectator, true);
  assert.equal(specView.myHand.length, 0);
}

function testCleanTrickAndCutVettuEdgeCase() {
  const players = makePlayers(3);
  const state: DonkeyRoomState = {
    participantIds: ["p1", "p2", "p3"],
    participantNames: { p1: "P1", p2: "P2", p3: "P3" },
    hostId: "p1",
    phase: "playing",
    hands: {
      // p1 has only K♠; p2 has 5♠, 4♦; p3 has 9♥ (void in spades!)
      p1: [{ id: "spades-13", suit: "spades", rank: 13 }],
      p2: [
        { id: "spades-5", suit: "spades", rank: 5 },
        { id: "diamonds-4", suit: "diamonds", rank: 4 },
      ],
      p3: [{ id: "hearts-9", suit: "hearts", rank: 9 }],
    },
    tablePile: [],
    leadSuit: null,
    trickNumber: 2,
    trickActivePlayerIds: ["p1", "p2", "p3"],
    playedInTrickIds: [],
    currentTurnPlayerId: "p1",
    discardedCount: 48,
    safeOrder: [],
    winnerId: null,
    donkeyId: null,
    departedIds: [],
    activities: [],
    lastEventText: null,
    seqCounter: 0,
  };

  // p2 tries playing diamonds-4 when still holding spades-5 -> should wait turn, then reject off-suit
  assert.equal(handleDonkeyAction(state, "p1", players, { type: "play_card", cardId: "spades-13" }).ok, true);
  assert.equal(state.hands.p1.length, 0);
  // p1 is NOT safe yet until trick resolves!
  assert.equal(state.safeOrder.length, 0);

  const offSuitAttempt = handleDonkeyAction(state, "p2", players, {
    type: "play_card",
    cardId: "diamonds-4",
  });
  assert.equal(offSuitAttempt.ok, false, "Must follow spades when holding spades-5");

  assert.equal(handleDonkeyAction(state, "p2", players, { type: "play_card", cardId: "spades-5" }).ok, true);

  // p3 has only hearts-9 -> plays off-suit CUT (Vettu)!
  assert.deepEqual(getPlayableCardIds(state, "p3"), ["hearts-9"]);
  assert.equal(handleDonkeyAction(state, "p3", players, { type: "play_card", cardId: "hearts-9" }).ok, true);

  // Highest spades was p1 (K♠), so p1 MUST pick up all 3 cards (even though hand was temporarily 0!)
  // Meanwhile p3 emptied hand and WAS NOT the cut victim -> p3 becomes SAFE!
  assert.equal(state.hands.p1.length, 3);
  assert.equal(state.safeOrder.includes("p3"), true);
  assert.equal(state.safeOrder.includes("p1"), false);
  assert.equal(state.currentTurnPlayerId, "p1");
}

function testWinnerAndDonkeyDetection() {
  const players = makePlayers(3);
  const state: DonkeyRoomState = {
    participantIds: ["p1", "p2", "p3"],
    participantNames: { p1: "P1", p2: "P2", p3: "P3" },
    hostId: "p1",
    phase: "playing",
    hands: {
      p1: [{ id: "hearts-10", suit: "hearts", rank: 10 }],
      p2: [
        { id: "hearts-2", suit: "hearts", rank: 2 },
        { id: "clubs-7", suit: "clubs", rank: 7 },
      ],
      p3: [{ id: "hearts-12", suit: "hearts", rank: 12 }],
    },
    tablePile: [],
    leadSuit: null,
    trickNumber: 5,
    trickActivePlayerIds: ["p1", "p2", "p3"],
    playedInTrickIds: [],
    currentTurnPlayerId: "p1",
    discardedCount: 48,
    safeOrder: [],
    winnerId: null,
    donkeyId: null,
    departedIds: [],
    activities: [],
    lastEventText: null,
    seqCounter: 0,
  };

  assert.equal(handleDonkeyAction(state, "p1", players, { type: "play_card", cardId: "hearts-10" }).ok, true);
  assert.equal(handleDonkeyAction(state, "p2", players, { type: "play_card", cardId: "hearts-2" }).ok, true);
  assert.equal(handleDonkeyAction(state, "p3", players, { type: "play_card", cardId: "hearts-12" }).ok, true);

  // Clean trick resolves: p1 & p3 both emptied their hands; p2 still has clubs-7 -> p2 is the Donkey!
  assert.equal(state.phase, "finished");
  assert.equal(state.donkeyId, "p2");
  assert.equal(state.winnerId, "p1");
  assert.deepEqual(state.safeOrder, ["p1", "p3"]);

  // Verify departure sync helper compiles & handles disconnects cleanly
  const activeState = createDonkeyRoomState(makePlayers(3));
  syncDonkeyParticipants(activeState, makePlayers(3).slice(0, 2));
  assert.equal(activeState.departedIds.length, 1);
}

testCardDistribution();
testOpeningLeadAndFollowSuit();
testCleanTrickAndCutVettuEdgeCase();
testWinnerAndDonkeyDetection();

console.log("DONKEY_MASTER_UNIT_TESTS=PASS");
