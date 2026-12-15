import assert from "node:assert/strict";
import {
  advanceImposterDrawingTimer,
  createImposterDrawingState,
  handleImposterDrawingAction,
  syncImposterDrawingParticipants,
  toImposterDrawingView,
} from "../imposter-drawing-engine";

const SAMPLE_IMG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";

function makePlayers(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    isHost: i === 0,
  }));
}

function testRoleAndSecretWordDistribution() {
  const players = makePlayers(4);
  const state = createImposterDrawingState(players, "room-100", 1000, {
    word: "ROCKET",
    category: "Vehicles",
  });

  assert.equal(state.phase, "WORD_DISTRIBUTION");
  assert.equal(state.participantIds.length, 4);
  assert.equal(state.turnOrder.length, 4);
  assert.equal(new Set(state.turnOrder).size, 4);

  let imposterCount = 0;
  let crewWordCount = 0;

  for (const p of players) {
    const view = toImposterDrawingView(state, p.id);
    if (view.myRole === "imposter") {
      imposterCount += 1;
      assert.equal(view.secretWord, null, "Imposter must NEVER receive secret word");
    } else {
      assert.equal(view.myRole, "crewmate");
      assert.equal(view.secretWord, "ROCKET");
      crewWordCount += 1;
    }
    assert.equal(view.results, null, "Results/imposter must remain hidden before reveal");
  }

  assert.equal(imposterCount, 1);
  assert.equal(crewWordCount, 3);

  // Spectator view never sees secret word or imposter
  const specView = toImposterDrawingView(state, "spectator-1");
  assert.equal(specView.secretWord, null);
  assert.equal(specView.myRole, null);

  // Every player has a unique assigned pen color and color name
  const penColors = new Set(specView.players.map((p) => p.penColor));
  const penColorNames = new Set(specView.players.map((p) => p.penColorName));
  assert.equal(penColors.size, players.length);
  assert.equal(penColorNames.size, players.length);
}

function testTwoDrawingRoundsAndVotingAndImposterReveal() {
  const players = makePlayers(4);
  const state = createImposterDrawingState(players, "room-200", 1000, {
    word: "PIZZA",
    category: "Food",
  });

  // Only host can begin round 1 early
  assert.equal(
    handleImposterDrawingAction(state, "p2", players, { type: "begin_round_1" }).ok,
    false
  );
  assert.equal(
    handleImposterDrawingAction(state, "p1", players, { type: "begin_round_1" }).ok,
    true
  );
  assert.equal(state.phase, "ROUND_1");
  assert.equal(state.currentRound, 1);

  const expectedOrder = [...state.turnOrder];

  // During drawing phases, secret word is hidden from all players
  for (const pid of expectedOrder) {
    assert.equal(toImposterDrawingView(state, pid).secretWord, null);
  }

  // Non-active player cannot draw; invalid/empty image rejected
  const nonActive = expectedOrder[1];
  assert.equal(
    handleImposterDrawingAction(state, nonActive, players, {
      type: "submit_drawing",
      imageData: SAMPLE_IMG,
    }).ok,
    false
  );
  assert.equal(
    handleImposterDrawingAction(state, expectedOrder[0], players, {
      type: "submit_drawing",
      imageData: "javascript:alert(1)",
    }).ok,
    false
  );

  assert.equal(toImposterDrawingView(state, expectedOrder[0]).currentCanvasImage, null);

  // Round 1 turns follow randomized order cleanly & share cumulative canvas
  for (let i = 0; i < expectedOrder.length; i += 1) {
    const pid = expectedOrder[i];
    assert.equal(state.currentDrawingPlayerId, pid);
    if (i > 0) {
      assert.equal(toImposterDrawingView(state, pid).currentCanvasImage, SAMPLE_IMG);
    }
    assert.equal(
      handleImposterDrawingAction(state, pid, players, {
        type: "submit_drawing",
        imageData: SAMPLE_IMG,
      }).ok,
      true
    );
    // Duplicate submission in same round rejected
    assert.equal(
      handleImposterDrawingAction(state, pid, players, {
        type: "submit_drawing",
        imageData: SAMPLE_IMG,
      }).ok,
      false
    );
  }

  assert.equal(state.phase, "ROUND_1_COMPLETED");
  assert.equal(state.drawings.length, 4);

  // Start Round 2 -> preserves EXACT same randomized turnOrder
  assert.equal(
    handleImposterDrawingAction(state, "p1", players, { type: "begin_round_2" }).ok,
    true
  );
  assert.equal(state.phase, "ROUND_2");
  assert.equal(state.currentRound, 2);

  for (const pid of expectedOrder) {
    assert.equal(state.currentDrawingPlayerId, pid);
    assert.equal(
      handleImposterDrawingAction(state, pid, players, {
        type: "submit_drawing",
        imageData: SAMPLE_IMG,
      }).ok,
      true
    );
  }

  assert.equal(state.phase, "ROUND_2_COMPLETED");
  assert.equal(state.drawings.length, 8);

  // Transition to Voting
  assert.equal(
    handleImposterDrawingAction(state, "p1", players, { type: "begin_voting" }).ok,
    true
  );
  assert.equal(state.phase, "VOTING");

  const imposterId = state.imposterPlayerId;
  const crewIds = players.map((p) => p.id).filter((id) => id !== imposterId);

  // Self-vote rejected
  assert.equal(
    handleImposterDrawingAction(state, imposterId, players, {
      type: "submit_vote",
      targetPlayerId: imposterId,
    }).ok,
    false
  );

  // All 3 crewmates vote for imposter; imposter votes for crewIds[0]
  assert.equal(
    handleImposterDrawingAction(state, crewIds[0], players, {
      type: "submit_vote",
      targetPlayerId: imposterId,
    }).ok,
    true
  );
  // Double vote rejected; results stay hidden before voting closes
  assert.equal(
    handleImposterDrawingAction(state, crewIds[0], players, {
      type: "submit_vote",
      targetPlayerId: crewIds[1],
    }).ok,
    false
  );
  assert.equal(toImposterDrawingView(state, crewIds[1]).results, null);

  for (const voter of [crewIds[1], crewIds[2]]) {
    assert.equal(
      handleImposterDrawingAction(state, voter, players, {
        type: "submit_vote",
        targetPlayerId: imposterId,
      }).ok,
      true
    );
  }
  assert.equal(
    handleImposterDrawingAction(state, imposterId, players, {
      type: "submit_vote",
      targetPlayerId: crewIds[0],
    }).ok,
    true
  );

  // Auto-closed once all 4 voted
  assert.equal(state.phase, "RESULTS");
  const finalView = toImposterDrawingView(state, "p1");
  assert.equal(finalView.results?.imposterPlayerId, imposterId);
  assert.equal(finalView.results?.imposterVotesReceived, 3);
  assert.equal(finalView.results?.crewWon, true);
  assert.equal(finalView.results?.secretWord, "PIZZA");

  // Finish & Play Again
  assert.equal(
    handleImposterDrawingAction(state, "p1", players, { type: "finish_game" }).ok,
    true
  );
  assert.equal(state.phase, "FINISHED");
  assert.equal(
    handleImposterDrawingAction(state, "p1", players, { type: "play_again" }).ok,
    true
  );
  assert.equal(state.phase, "WORD_DISTRIBUTION");
  assert.equal(state.drawings.length, 0);
}

function testTieHandlingTurnTimeoutAndDisconnectRecovery() {
  const players = makePlayers(4);
  const state = createImposterDrawingState(players, "room-300", 1000, {
    word: "GUITAR",
    category: "Objects",
  });

  // Timer auto-advances WORD_DISTRIBUTION -> ROUND_1
  assert.equal(advanceImposterDrawingTimer(state, state.phaseEndsAt! + 1), true);
  assert.equal(state.phase, "ROUND_1");

  // Simulate current drawer timing out -> records timedOut entry and advances turn
  const timedOutDrawer = state.currentDrawingPlayerId!;
  assert.equal(
    advanceImposterDrawingTimer(state, state.phaseEndsAt! + 1),
    true
  );
  assert.notEqual(state.currentDrawingPlayerId, timedOutDrawer);
  assert.equal(state.drawings[0].timedOut, true);

  // Simulate next drawer disconnecting -> skipped cleanly, then reconnects
  const droppedDrawer = state.currentDrawingPlayerId!;
  syncImposterDrawingParticipants(
    state,
    players.filter((p) => p.id !== droppedDrawer),
    200_000
  );
  assert.notEqual(state.currentDrawingPlayerId, droppedDrawer);
  syncImposterDrawingParticipants(state, players, 205_000);
  assert.equal(state.disconnectedIds.length, 0);

  // Finish remaining drawings and test exact 2-vs-2 vote tie
  state.phase = "VOTING";
  state.phaseEndsAt = 500_000;
  state.votes = {};
  const imp = state.imposterPlayerId;
  const others = players.map((p) => p.id).filter((id) => id !== imp);

  handleImposterDrawingAction(state, others[0], players, {
    type: "submit_vote",
    targetPlayerId: imp,
  });
  handleImposterDrawingAction(state, others[1], players, {
    type: "submit_vote",
    targetPlayerId: imp,
  });
  handleImposterDrawingAction(state, others[2], players, {
    type: "submit_vote",
    targetPlayerId: others[0],
  });
  handleImposterDrawingAction(state, imp, players, {
    type: "submit_vote",
    targetPlayerId: others[0],
  });

  assert.equal(state.phase, "RESULTS");
  assert.equal(state.results?.isTie, true);
  assert.equal(state.results?.topVotedPlayerIds.length, 2);
  assert.equal(state.results?.imposterAmongTopVoted, true);
  assert.equal(state.results?.crewWon, false);
}

testRoleAndSecretWordDistribution();
testTwoDrawingRoundsAndVotingAndImposterReveal();
testTieHandlingTurnTimeoutAndDisconnectRecovery();
console.log("IMPOSTER_DRAWING_UNIT_TESTS=PASS");
