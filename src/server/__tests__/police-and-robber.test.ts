import assert from "node:assert/strict";
import { PAR_ROLES } from "../../game/police-and-robber/types";
import {
  advanceParAutoRound,
  buildRolesForPlayerCount,
  computeRanks,
  createParRoomState,
  handleParAction,
  syncParParticipants,
  toParPlayerView,
} from "../police-and-robber-engine";

function makePlayers(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    isHost: i === 0,
  }));
}

function testRoleAssignmentAllCounts() {
  for (let n = 3; n <= 8; n += 1) {
    const players = makePlayers(n);
    const state = createParRoomState(players);
    assert.equal(state.phase, "playing");
    assert.equal(state.roundNumber, 1);

    const assigned = Object.values(state.rolesByPlayer);
    assert.equal(assigned.length, n, `Expected ${n} roles for ${n} players`);
    assert.equal(new Set(assigned).size, n, "Roles must be unique per round");
    assert.ok(assigned.includes("king"), "King is mandatory");
    assert.ok(assigned.includes("police"), "Police is mandatory");
    assert.ok(assigned.includes("robber"), "Robber is mandatory");

    const expectedPool = new Set(buildRolesForPlayerCount(n));
    for (const r of assigned) {
      assert.ok(expectedPool.has(r), `Unexpected role ${r} for ${n} players`);
    }
  }
}

function testScoringAndPrivacy() {
  const players = makePlayers(5);
  const state = createParRoomState(players);
  const policeId = state.policePlayerId!;
  const robberId = state.robberPlayerId!;
  const innocentId = players.find((p) => p.id !== policeId && p.id !== robberId)!.id;

  // Verify privacy: Police and Innocent only see own role during active round
  const policeView = toParPlayerView(state, policeId);
  assert.equal(policeView.myRole, "police");
  assert.equal(policeView.latestRoundResult, null);
  assert.equal(JSON.stringify(policeView).includes(robberId), true); // id is in players list
  assert.equal(JSON.stringify(policeView).includes('"robber"'), false, "Robber role string must NOT leak");
  assert.equal(JSON.stringify(policeView).includes('"king"'), false, "Other secret roles must NOT leak");

  const specView = toParPlayerView(state, "spectator-1");
  assert.equal(specView.isSpectator, true);
  assert.equal(specView.myRole, null);

  // Non-police cannot submit guess
  const badGuesser = handleParAction(state, innocentId, players, {
    type: "submit_guess",
    suspectPlayerId: robberId,
  });
  assert.equal(badGuesser.ok, false);

  // Police cannot guess themselves
  const selfGuess = handleParAction(state, policeId, players, {
    type: "submit_guess",
    suspectPlayerId: policeId,
  });
  assert.equal(selfGuess.ok, false);

  // Correct guess in Round 1
  const goodGuess = handleParAction(state, policeId, players, {
    type: "submit_guess",
    suspectPlayerId: robberId,
  });
  assert.equal(goodGuess.ok, true);
  assert.equal(state.phase, "round_result");

  // Duplicate guess rejected
  const dupGuess = handleParAction(state, policeId, players, {
    type: "submit_guess",
    suspectPlayerId: robberId,
  });
  assert.equal(dupGuess.ok, false);

  // Verify Round 1 exact scores
  assert.equal(state.cumulativeScores[policeId], 500);
  assert.equal(state.cumulativeScores[robberId], 0);
  for (const p of players) {
    const r = state.rolesByPlayer[p.id];
    if (r !== "police" && r !== "robber") {
      assert.equal(state.cumulativeScores[p.id], PAR_ROLES[r].baseScore);
    }
  }
}

function testMultipleRoundsWrongGuessHostControlsAndTies() {
  const players = makePlayers(4);
  const state = createParRoomState(players);

  // Round 1: Correct guess
  const r1Police = state.policePlayerId!;
  const r1Robber = state.robberPlayerId!;
  const r1BeforeTotals = { ...state.cumulativeScores };
  assert.equal(
    handleParAction(state, r1Police, players, {
      type: "submit_guess",
      suspectPlayerId: r1Robber,
    }).ok,
    true
  );

  // Non-host cannot trigger next_round or stop_game
  assert.equal(
    handleParAction(state, "p2", players, { type: "next_round" }).ok,
    false
  );
  assert.equal(
    handleParAction(state, "p2", players, { type: "stop_game" }).ok,
    false
  );

  // Host starts Round 2 (also check autoAdvance works on Round 2 -> Round 3)
  assert.equal(
    handleParAction(state, "p1", players, { type: "next_round" }).ok,
    true
  );
  assert.equal(state.roundNumber, 2);
  assert.equal(state.phase, "playing");

  // Cumulative scores preserved across rounds
  for (const p of players) {
    assert.ok(state.cumulativeScores[p.id] >= r1BeforeTotals[p.id]);
  }

  // Round 2: Incorrect guess -> Robber gets 500, Police gets 0
  const r2Police = state.policePlayerId!;
  assert.notEqual(r2Police, r1Police, "Police must rotate to a different player on Round 2");
  const r2Robber = state.robberPlayerId!;
  const wrongSuspect = players.find(
    (p) => p.id !== r2Police && p.id !== r2Robber
  )!.id;
  const beforeWrong = { ...state.cumulativeScores };
  assert.equal(
    handleParAction(state, r2Police, players, {
      type: "submit_guess",
      suspectPlayerId: wrongSuspect,
    }).ok,
    true
  );
  assert.equal(state.cumulativeScores[r2Police], beforeWrong[r2Police] + 0);
  assert.equal(state.cumulativeScores[r2Robber], beforeWrong[r2Robber] + 500);

  // Auto-advance starts Round 3 cleanly
  assert.equal(advanceParAutoRound(state), true);
  assert.equal(state.roundNumber, 3);
  assert.equal(state.phase, "playing");

  // Host stops game -> Final Leaderboard, no further guesses allowed
  assert.equal(
    handleParAction(state, "p1", players, { type: "stop_game" }).ok,
    true
  );
  assert.equal(state.phase, "game_over");
  assert.equal(
    handleParAction(state, state.policePlayerId!, players, {
      type: "submit_guess",
      suspectPlayerId: state.robberPlayerId!,
    }).ok,
    false
  );

  const finalView = toParPlayerView(state, "p1");
  assert.equal(finalView.roundHistory.length, 2);
  assert.equal(finalView.players.length, 4);

  // Test consistent tie ranking: two players tied for 1st -> ranks [1, 1, 3, 4]
  const tieRanks = computeRanks([
    { id: "a", score: 5000 },
    { id: "b", score: 5000 },
    { id: "c", score: 3000 },
    { id: "d", score: 500 },
  ]);
  assert.equal(tieRanks.a, 1);
  assert.equal(tieRanks.b, 1);
  assert.equal(tieRanks.c, 3);
  assert.equal(tieRanks.d, 4);

  // Test host transfer / disconnect sync with 4 -> 3 active players (keeps game running)
  const activeState = createParRoomState(makePlayers(4));
  const promotedPlayers = makePlayers(4)
    .slice(1)
    .map((p, idx) => ({ ...p, isHost: idx === 0 }));
  syncParParticipants(activeState, promotedPlayers);
  assert.equal(activeState.hostId, "p2");
  assert.notEqual(activeState.phase, "game_over");
}

function testPoliceNeverRepeatsConsecutiveRounds() {
  for (const count of [3, 5, 8]) {
    const players = makePlayers(count);
    const state = createParRoomState(players);
    let prevPolice = state.policePlayerId!;

    for (let round = 2; round <= 40; round += 1) {
      assert.equal(
        handleParAction(state, prevPolice, players, {
          type: "submit_guess",
          suspectPlayerId: state.robberPlayerId!,
        }).ok,
        true
      );
      assert.equal(
        handleParAction(state, "p1", players, { type: "next_round" }).ok,
        true
      );
      assert.equal(state.roundNumber, round);
      assert.notEqual(
        state.policePlayerId,
        prevPolice,
        `Round ${round} (${count} players) assigned Police to the same player (${prevPolice}) consecutively`
      );
      const roles = Object.values(state.rolesByPlayer);
      assert.equal(new Set(roles).size, count);
      prevPolice = state.policePlayerId!;
    }
  }
}

testRoleAssignmentAllCounts();
testScoringAndPrivacy();
testMultipleRoundsWrongGuessHostControlsAndTies();
testPoliceNeverRepeatsConsecutiveRounds();

console.log("POLICE_AND_ROBBER_UNIT_TESTS=PASS");
