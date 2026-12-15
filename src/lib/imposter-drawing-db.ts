import crypto from "crypto";
import { getPool } from "./db";
import type { DrawingSubmission, ImposterDrawingPhase } from "../game/imposter-drawing/types";

declare global {
  var __gamehubDrawingTablesPromise: Promise<void> | undefined;
  var __gamehubDrawingDbFailedUntil: number | undefined;
}

async function ensureDrawingTables(): Promise<void> {
  if (global.__gamehubDrawingTablesPromise) {
    return global.__gamehubDrawingTablesPromise;
  }

  global.__gamehubDrawingTablesPromise = (async () => {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS imposter_drawing_sessions (
        game_id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        secret_word TEXT NOT NULL,
        imposter_player_id TEXT NOT NULL,
        current_round INTEGER NOT NULL DEFAULT 0,
        current_drawing_player_id TEXT,
        game_status TEXT NOT NULL,
        turn_order TEXT[] NOT NULL DEFAULT '{}',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS imposter_drawing_submissions (
        submission_id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        round_number INTEGER NOT NULL CHECK (round_number IN (1, 2)),
        drawing_data TEXT NOT NULL,
        submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (game_id, player_id, round_number)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS imposter_drawing_votes (
        vote_id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        voter_id TEXT NOT NULL,
        selected_player_id TEXT NOT NULL,
        submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (game_id, voter_id)
      );
    `);
  })().catch((err) => {
    global.__gamehubDrawingTablesPromise = undefined;
    throw err;
  });

  return global.__gamehubDrawingTablesPromise;
}

function canAttemptDbWrite(): boolean {
  if (process.env.NODE_ENV === "test") return false;
  if (
    global.__gamehubDrawingDbFailedUntil &&
    Date.now() < global.__gamehubDrawingDbFailedUntil
  ) {
    return false;
  }
  return true;
}

export async function persistDrawingSession(params: {
  gameId: string;
  roomId: string;
  secretWord: string;
  imposterPlayerId: string;
  currentRound: number;
  currentDrawingPlayerId: string | null;
  status: ImposterDrawingPhase;
  turnOrder: string[];
}): Promise<void> {
  if (!canAttemptDbWrite()) return;
  try {
    await ensureDrawingTables();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO imposter_drawing_sessions (
        game_id, room_id, secret_word, imposter_player_id,
        current_round, current_drawing_player_id, game_status, turn_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (game_id) DO UPDATE SET
        current_round = EXCLUDED.current_round,
        current_drawing_player_id = EXCLUDED.current_drawing_player_id,
        game_status = EXCLUDED.game_status,
        turn_order = EXCLUDED.turn_order,
        updated_at = NOW()
      `,
      [
        params.gameId,
        params.roomId,
        params.secretWord,
        params.imposterPlayerId,
        params.currentRound,
        params.currentDrawingPlayerId,
        params.status,
        params.turnOrder,
      ]
    );
    global.__gamehubDrawingDbFailedUntil = undefined;
  } catch {
    global.__gamehubDrawingDbFailedUntil = Date.now() + 60_000;
  }
}

export async function persistDrawingSubmission(
  gameId: string,
  submission: DrawingSubmission
): Promise<void> {
  if (!canAttemptDbWrite()) return;
  try {
    await ensureDrawingTables();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO imposter_drawing_submissions (
        submission_id, game_id, player_id, round_number, drawing_data, submitted_at
      ) VALUES ($1, $2, $3, $4, $5, TO_TIMESTAMP($6 / 1000.0))
      ON CONFLICT (game_id, player_id, round_number) DO NOTHING
      `,
      [
        submission.submissionId,
        gameId,
        submission.playerId,
        submission.roundNumber,
        submission.imageData,
        submission.submittedAt,
      ]
    );
    global.__gamehubDrawingDbFailedUntil = undefined;
  } catch {
    global.__gamehubDrawingDbFailedUntil = Date.now() + 60_000;
  }
}

export async function persistDrawingVote(params: {
  gameId: string;
  voterId: string;
  selectedPlayerId: string;
  submittedAt: number;
}): Promise<void> {
  if (!canAttemptDbWrite()) return;
  try {
    await ensureDrawingTables();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO imposter_drawing_votes (
        vote_id, game_id, voter_id, selected_player_id, submitted_at
      ) VALUES ($1, $2, $3, $4, TO_TIMESTAMP($5 / 1000.0))
      ON CONFLICT (game_id, voter_id) DO NOTHING
      `,
      [
        `vote-${crypto.randomBytes(6).toString("hex")}`,
        params.gameId,
        params.voterId,
        params.selectedPlayerId,
        params.submittedAt,
      ]
    );
    global.__gamehubDrawingDbFailedUntil = undefined;
  } catch {
    global.__gamehubDrawingDbFailedUntil = Date.now() + 60_000;
  }
}
