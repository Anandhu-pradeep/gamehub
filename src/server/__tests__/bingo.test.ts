import assert from "node:assert/strict";
import {
  BINGO_LINE_PATTERNS,
  createBingoRoomState,
  detectCompletedLineIndices,
  generateShuffledBingoGrid,
  handleBingoAction,
  syncBingoParticipants,
  toBingoPlayerView,
  validateBingoGrid,
} from "../bingo-engine";

function makePlayers(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    isHost: i === 0,
  }));
}

function sequentialGrid(): number[] {
  return Array.from({ length: 25 }, (_, i) => i + 1);
}

function reversedGrid(): number[] {
  return Array.from({ length: 25 }, (_, i) => 25 - i);
}

function testGridGenerationAndManualValidation() {
  const auto1 = generateShuffledBingoGrid();
  const auto2 = generateShuffledBingoGrid();
  assert.equal(auto1.length, 25);
  assert.equal(new Set(auto1).size, 25);
  assert.equal(validateBingoGrid(auto1).ok, true);
  assert.equal(validateBingoGrid(auto2).ok, true);

  // Reject duplicates
  const dup = sequentialGrid();
  dup[24] = 1;
  assert.equal(validateBingoGrid(dup).ok, false);

  // Reject out-of-range / incomplete
  assert.equal(validateBingoGrid([1, 2, 3]).ok, false);
  const oob = sequentialGrid();
  oob[0] = 26;
  assert.equal(validateBingoGrid(oob).ok, false);
}

function testLineDetectionsHorizontalVerticalDiagonal() {
  // Horizontal row 0: cells [0..4]
  const hCross = Array(25).fill(false);
  [0, 1, 2, 3, 4].forEach((i) => (hCross[i] = true));
  const hLines = detectCompletedLineIndices(hCross, []);
  assert.deepEqual(hLines, [0]);
  // Re-checking never duplicates same line
  assert.deepEqual(detectCompletedLineIndices(hCross, hLines), [0]);

  // Vertical col 2: cells [2, 7, 12, 17, 22]
  const vCross = Array(25).fill(false);
  [2, 7, 12, 17, 22].forEach((i) => (vCross[i] = true));
  assert.deepEqual(detectCompletedLineIndices(vCross, []), [7]);

  // Main diagonal [0, 6, 12, 18, 24]
  const d1Cross = Array(25).fill(false);
  BINGO_LINE_PATTERNS[10].forEach((i) => (d1Cross[i] = true));
  assert.deepEqual(detectCompletedLineIndices(d1Cross, []), [10]);

  // Anti-diagonal [4, 8, 12, 16, 20]
  const d2Cross = Array(25).fill(false);
  BINGO_LINE_PATTERNS[11].forEach((i) => (d2Cross[i] = true));
  assert.deepEqual(detectCompletedLineIndices(d2Cross, []), [11]);

  // All 25 crossed = max 12 lines
  assert.equal(detectCompletedLineIndices(Array(25).fill(true), []).length, 12);
}

function testSetupReadyCallingLineUnlockAndManualCuttingOrder() {
  const players = makePlayers(3);
  const state = createBingoRoomState(players);
  assert.equal(state.phase, "setup");

  // Cannot call before all players submit cards
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "call_number", number: 1 }).ok,
    false
  );

  // p1 and p2 submit cards -> still setup until p3 submits
  assert.equal(
    handleBingoAction(state, "p1", players, {
      type: "submit_card",
      grid: sequentialGrid(),
    }).ok,
    true
  );
  // Locked card cannot be edited
  assert.equal(
    handleBingoAction(state, "p1", players, {
      type: "submit_card",
      grid: reversedGrid(),
    }).ok,
    false
  );
  assert.equal(
    handleBingoAction(state, "p2", players, {
      type: "submit_card",
      grid: reversedGrid(),
    }).ok,
    true
  );
  assert.equal(state.phase, "setup");

  // p3 submits -> game automatically starts with p1 as Game 1 caller
  assert.equal(
    handleBingoAction(state, "p3", players, {
      type: "submit_card",
      grid: sequentialGrid(),
    }).ok,
    true
  );
  assert.equal(state.phase, "playing");
  assert.equal(state.currentCallerId, "p1");

  // Privacy check: players cannot see others' uncrossed secret boards
  const p1View = toBingoPlayerView(state, "p1");
  assert.equal(p1View.myGrid?.length, 25);
  assert.equal(JSON.stringify(p1View).includes("[25,24,23"), false);

  // Cannot cut B before completing a line
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: 0 }).ok,
    false
  );

  // Non-caller cannot call
  assert.equal(
    handleBingoAction(state, "p2", players, { type: "call_number", number: 5 }).ok,
    false
  );

  // Call numbers to complete Row 1 for p1 (1, 2, 3, 4, 5)
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "call_number", number: 1 }).ok,
    true
  );
  // Only caller (p1) gets 1 crossed automatically; p2 & p3 still have 1 uncrossed
  assert.equal(toBingoPlayerView(state, "p1").myCrossedCells[0], true);
  assert.equal(toBingoPlayerView(state, "p2").myCrossedCells[0], false);
  assert.equal(toBingoPlayerView(state, "p3").myCrossedCells[0], false);

  // Uncalled number cannot be manually marked
  assert.equal(
    handleBingoAction(state, "p2", players, { type: "mark_number", number: 2 }).ok,
    false
  );

  // Duplicate call rejected even on next turn
  assert.equal(
    handleBingoAction(state, "p2", players, { type: "call_number", number: 1 }).ok,
    false
  );

  // p2 & p3 manually mark called number 1 on their own grids without consuming turns
  assert.equal(
    handleBingoAction(state, "p2", players, { type: "mark_number", number: 1 }).ok,
    true
  );
  assert.equal(
    handleBingoAction(state, "p3", players, { type: "mark_number", number: 1 }).ok,
    true
  );
  assert.equal(state.currentCallerId, "p2");

  // p2 calls 2, p3 calls 3, p1 calls 4, p2 calls 5 (each auto-crosses only caller's cell)
  assert.equal(
    handleBingoAction(state, "p2", players, { type: "call_number", number: 2 }).ok,
    true
  );
  assert.equal(
    handleBingoAction(state, "p3", players, { type: "call_number", number: 3 }).ok,
    true
  );
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "call_number", number: 4 }).ok,
    true
  );
  assert.equal(
    handleBingoAction(state, "p2", players, { type: "call_number", number: 5 }).ok,
    true
  );

  // Nobody has Row 1 completed yet until they manually cross the remaining called numbers
  assert.equal(state.playersById.p1.completedLineIndices.length, 0);
  assert.equal(state.playersById.p2.completedLineIndices.length, 0);
  assert.equal(state.playersById.p3.completedLineIndices.length, 0);

  // Each player manually finds & cuts the remaining numbers from 1..5
  for (const num of [2, 3, 5]) {
    assert.equal(
      handleBingoAction(state, "p1", players, { type: "mark_number", number: num }).ok,
      true
    );
  }
  for (const num of [3, 4]) {
    assert.equal(
      handleBingoAction(state, "p2", players, { type: "mark_number", number: num }).ok,
      true
    );
  }
  for (const num of [2, 4, 5]) {
    assert.equal(
      handleBingoAction(state, "p3", players, { type: "mark_number", number: num }).ok,
      true
    );
  }

  // All 3 players now have 1 completed line
  assert.equal(state.playersById.p1.completedLineIndices.length, 1);
  assert.equal(state.playersById.p2.completedLineIndices.length, 1);
  assert.equal(state.playersById.p3.completedLineIndices.length, 1);

  // Cannot cut I (index 1) or O (index 4) out of order before B (index 0)
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: 1 }).ok,
    false
  );
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: 4 }).ok,
    false
  );

  // Manually cut B (index 0) -> succeeds, cannot cut B twice
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: 0 }).ok,
    true
  );
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: 0 }).ok,
    false
  );

  // Complete 4 more lines for p1, p2 & p3 by calling 6..21 and manually marking for non-callers
  const numbersToFinish = [
    6, 7, 8, 9, 10,
    11, 12, 13, 14, 15,
    16, 17, 18, 19, 20,
    21,
  ];
  for (const num of numbersToFinish) {
    const caller: string = state.currentCallerId!;
    assert.equal(
      handleBingoAction(state, caller, players, { type: "call_number", number: num }).ok,
      true
    );
    for (const pid of ["p1", "p2", "p3"]) {
      if (pid !== caller) {
        assert.equal(
          handleBingoAction(state, pid, players, { type: "mark_number", number: num }).ok,
          true
        );
      }
    }
  }

  // p1 now has >=5 lines -> cut I, N, G, O strictly in order
  for (let idx = 1; idx <= 4; idx += 1) {
    assert.equal(
      handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: idx }).ok,
      true
    );
  }
  assert.equal(state.playersById.p1.rank, 1);
  assert.deepEqual(state.rankings, ["p1"]);
  // Duplicate finish cut rejected
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "cut_letter", letterIndex: 4 }).ok,
    false
  );

  // Finished p1 can no longer call numbers; game continues for p2 & p3
  assert.equal(state.phase, "playing");
  assert.notEqual(state.currentCallerId, "p1");
  assert.equal(
    handleBingoAction(state, "p1", players, { type: "call_number", number: 22 }).ok,
    false
  );

  // p2 finishes second -> Rank 2
  for (let idx = 0; idx <= 4; idx += 1) {
    assert.equal(
      handleBingoAction(state, "p2", players, { type: "cut_letter", letterIndex: idx }).ok,
      true
    );
  }
  assert.equal(state.playersById.p2.rank, 2);

  // p3 finishes third -> Rank 3 -> phase finishes automatically
  for (let idx = 0; idx <= 4; idx += 1) {
    assert.equal(
      handleBingoAction(state, "p3", players, { type: "cut_letter", letterIndex: idx }).ok,
      true
    );
  }
  assert.equal(state.playersById.p3.rank, 3);
  assert.equal(state.phase, "finished");
}

function testCallerRotationBetweenGamesAndDisconnection() {
  const players = makePlayers(4);
  const state = createBingoRoomState(players);

  const lockAll = (roster: ReturnType<typeof makePlayers>) => {
    for (const p of roster) {
      assert.equal(
        handleBingoAction(state, p.id, roster, {
          type: "submit_card",
          grid: sequentialGrid(),
        }).ok,
        true
      );
    }
  };

  // Game 1 -> p1 starts
  lockAll(players);
  assert.equal(state.currentCallerId, "p1");
  assert.equal(handleBingoAction(state, "p1", players, { type: "end_game" }).ok, true);

  // Game 2 -> p2 starts
  assert.equal(handleBingoAction(state, "p1", players, { type: "play_again" }).ok, true);
  assert.equal(state.calledNumbers.length, 0);
  lockAll(players);
  assert.equal(state.currentCallerId, "p2");
  assert.equal(handleBingoAction(state, "p1", players, { type: "end_game" }).ok, true);

  // Game 3 -> p3 starts
  assert.equal(handleBingoAction(state, "p1", players, { type: "play_again" }).ok, true);
  lockAll(players);
  assert.equal(state.currentCallerId, "p3");

  // Disconnect p3 mid-game -> turn automatically rotates without corrupting state
  const withoutP3 = players.filter((p) => p.id !== "p3");
  syncBingoParticipants(state, withoutP3);
  assert.equal(state.playersById.p3.disconnected, true);
  assert.equal(state.currentCallerId, "p4");

  assert.equal(handleBingoAction(state, "p1", withoutP3, { type: "end_game" }).ok, true);

  // Game 4 -> since p3 left, next eligible after p3 is p4!
  assert.equal(handleBingoAction(state, "p1", withoutP3, { type: "play_again" }).ok, true);
  lockAll(withoutP3);
  assert.equal(state.currentCallerId, "p4");
  assert.equal(handleBingoAction(state, "p1", withoutP3, { type: "end_game" }).ok, true);

  // Game 5 -> wraps around back to p1!
  assert.equal(handleBingoAction(state, "p1", withoutP3, { type: "play_again" }).ok, true);
  lockAll(withoutP3);
  assert.equal(state.currentCallerId, "p1");
}

testGridGenerationAndManualValidation();
testLineDetectionsHorizontalVerticalDiagonal();
testSetupReadyCallingLineUnlockAndManualCuttingOrder();
testCallerRotationBetweenGamesAndDisconnection();

console.log("BINGO_UNIT_TESTS=PASS");
