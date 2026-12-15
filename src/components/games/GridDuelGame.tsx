"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RotateCcw, Users, Cpu, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

const ROWS = 5;
const COLS = 6;

type CellValue = 0 | 1 | 2; // 0 = empty, 1 = Red, 2 = Green

function createEmptyBoard(): CellValue[][] {
  return Array.from({ length: ROWS }, () => Array<CellValue>(COLS).fill(0));
}

function checkWinner(board: CellValue[][]): CellValue | "draw" | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const player = board[r][c];
      if (!player) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let step = 1; step < 4; step += 1) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (
            nr >= 0 &&
            nr < ROWS &&
            nc >= 0 &&
            nc < COLS &&
            board[nr][nc] === player
          ) {
            count += 1;
          } else {
            break;
          }
        }
        if (count >= 4) return player;
      }
    }
  }

  const isFull = board[0].every((cell) => cell !== 0);
  return isFull ? "draw" : null;
}

function findDropRow(board: CellValue[][], col: number): number {
  for (let r = ROWS - 1; r >= 0; r -= 1) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function chooseAiColumn(board: CellValue[][]): number {
  const validCols: number[] = [];
  for (let c = 0; c < COLS; c += 1) {
    if (findDropRow(board, c) !== -1) validCols.push(c);
  }
  if (validCols.length === 0) return -1;

  // Check winning move for AI (2) or block for player (1)
  for (const target of [2, 1] as const) {
    for (const col of validCols) {
      const row = findDropRow(board, col);
      const clone = board.map((r) => [...r]);
      clone[row][col] = target;
      if (checkWinner(clone) === target) return col;
    }
  }

  // Prefer center columns
  const centerOrder = [2, 3, 1, 4, 0, 5];
  for (const c of centerOrder) {
    if (validCols.includes(c) && Math.random() > 0.25) return c;
  }
  return validCols[Math.floor(Math.random() * validCols.length)];
}

export function GridDuelGame({
  onOpenFriends,
}: {
  onOpenFriends: () => void;
}) {
  const {
    room,
    playerId,
    isHost,
    otherPlayers,
    emitGameEvent,
    subscribeGameEvents,
  } = useMultiplayer();

  const isMultiplayer = Boolean(room && room.players.length >= 2);
  const p1 = room?.players[0];
  const p2 = room?.players[1];

  const mySeat: CellValue = useMemo(() => {
    if (!room || !playerId) return 1;
    if (p1?.id === playerId) return 1;
    if (p2?.id === playerId) return 2;
    return 0; // Spectator if >2 players in room
  }, [room, playerId, p1, p2]);

  const [board, setBoard] = useState<CellValue[][]>(createEmptyBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<CellValue | "draw" | null>(null);

  const applyMove = useCallback((col: number, seat: 1 | 2) => {
    setBoard((prev) => {
      if (checkWinner(prev) !== null) return prev;
      const row = findDropRow(prev, col);
      if (row === -1) return prev;
      const next = prev.map((r) => [...r]);
      next[row][col] = seat;
      const outcome = checkWinner(next);
      setWinner(outcome);
      if (!outcome) {
        setTurn(seat === 1 ? 2 : 1);
      }
      return next;
    });
  }, []);

  // Subscribe to Socket.IO multiplayer events
  useEffect(() => {
    if (!room) return;
    return subscribeGameEvents(({ event, payload }) => {
      if (event === "grid_duel:move" && payload && typeof payload === "object") {
        const data = payload as { col?: number; seat?: 1 | 2 };
        if (typeof data.col === "number" && (data.seat === 1 || data.seat === 2)) {
          applyMove(data.col, data.seat);
        }
      } else if (event === "grid_duel:reset") {
        setBoard(createEmptyBoard());
        setTurn(1);
        setWinner(null);
      }
    });
  }, [room, subscribeGameEvents, applyMove]);

  // Solo AI turn
  useEffect(() => {
    if (isMultiplayer || winner !== null || turn !== 2) return;
    const timer = setTimeout(() => {
      const col = chooseAiColumn(board);
      if (col !== -1) applyMove(col, 2);
    }, 420);
    return () => clearTimeout(timer);
  }, [isMultiplayer, winner, turn, board, applyMove]);

  const handleColumnClick = (col: number) => {
    if (winner !== null) return;
    if (findDropRow(board, col) === -1) return;

    if (isMultiplayer) {
      if (mySeat !== turn) return;
      emitGameEvent("grid_duel:move", { col, seat: mySeat });
    } else {
      if (turn !== 1) return;
      applyMove(col, 1);
    }
  };

  const handleReset = () => {
    if (isMultiplayer) {
      if (!isHost) return;
      emitGameEvent("grid_duel:reset", {});
    } else {
      setBoard(createEmptyBoard());
      setTurn(1);
      setWinner(null);
    }
  };

  const p1Label = isMultiplayer ? p1?.name || "Player 1" : "You";
  const p2Label = isMultiplayer ? p2?.name || "Player 2" : "Overdrive AI";

  return (
    <div className="rounded-2xl border border-[#1E334D] bg-[#101B2B] p-5 sm:p-6 space-y-5">
      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E334D] pb-4">
        <div className="flex items-center gap-2.5">
          {isMultiplayer ? (
            <Badge variant="green" className="gap-1.5">
              <Users className="h-3 w-3" />
              Room {room?.roomCode} · {room?.players.length} Connected
            </Badge>
          ) : (
            <Badge variant="muted" className="gap-1.5">
              <Cpu className="h-3 w-3" />
              Solo vs Overdrive AI
            </Badge>
          )}
          {isMultiplayer && mySeat === 0 && (
            <Badge variant="default">Spectating ({otherPlayers.length} others)</Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isMultiplayer && (
            <Button variant="secondary" size="sm" onClick={onOpenFriends}>
              <Users className="h-3.5 w-3.5 text-[#70F0C4]" />
              <span>Play With Friends</span>
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={handleReset}
            disabled={isMultiplayer && !isHost}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isMultiplayer && !isHost ? "Host Resets" : "New Round"}</span>
          </Button>
        </div>
      </div>

      {/* Turn / Outcome Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E334D] bg-[#080D16] px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`h-3 w-3 rounded-full ${
              turn === 1 ? "bg-[#00D6A0]" : "bg-[#70F0C4]"
            }`}
          />
          {winner ? (
            <div className="flex items-center gap-2 text-sm font-bold text-[#F4F7FA]">
              <Trophy className="h-4 w-4 text-[#70F0C4]" />
              <span>
                {winner === "draw"
                  ? "Match Draw — Grid Full!"
                  : winner === 1
                    ? `${p1Label} Wins the Grid!`
                    : `${p2Label} Wins the Grid!`}
              </span>
            </div>
          ) : (
            <p className="text-sm font-semibold text-[#F4F7FA]">
              Turn:{" "}
              <span
                className={turn === 1 ? "text-[#00D6A0]" : "text-[#70F0C4]"}
              >
                {turn === 1 ? p1Label : p2Label}
              </span>
              {isMultiplayer && mySeat === turn && " (Your Move)"}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-[#A6B3C5]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00D6A0]" />
            {p1Label}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#70F0C4]" />
            {p2Label}
          </span>
        </div>
      </div>

      {/* 6x5 Tactical Grid */}
      <div className="mx-auto max-w-md">
        <div className="grid grid-cols-6 gap-2 rounded-xl border border-[#1E334D] bg-[#080D16] p-3">
          {board.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              const canPlay =
                winner === null &&
                findDropRow(board, cIdx) !== -1 &&
                (isMultiplayer ? mySeat === turn : turn === 1);
              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  type="button"
                  onClick={() => handleColumnClick(cIdx)}
                  disabled={!canPlay}
                  aria-label={`Column ${cIdx + 1}, Row ${rIdx + 1}`}
                  className={`aspect-square rounded-lg border transition-all duration-150 flex items-center justify-center ${
                    canPlay
                      ? "border-[#1E334D] hover:border-[#00D6A0]/70 cursor-pointer"
                      : "border-[#1E334D]/60 cursor-default"
                  } bg-[#101B2B]`}
                >
                  {cell !== 0 && (
                    <span
                      className={`h-7 w-7 sm:h-9 sm:w-9 rounded-full shadow-inner transition-transform ${
                        cell === 1
                          ? "bg-[#00D6A0] shadow-red-950"
                          : "bg-[#70F0C4] shadow-emerald-950"
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
        <p className="mt-2.5 text-center text-xs text-[#A6B3C5]">
          Connect 4 nodes horizontally, vertically, or diagonally to capture the grid.
        </p>
      </div>
    </div>
  );
}
