"use client";

import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  RotateCcw,
  Trophy,
  Users,
  Monitor,
  Send,
  MessageCircle,
  LogOut,
  Handshake,
  X as CloseIcon,
} from "lucide-react";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Cell = "X" | "O" | null;

interface BubblePayload {
  id: string;
  senderSlot: "X" | "O" | "spectator";
  senderName: string;
  text: string;
}

interface GameState {
  board: Cell[];
  turn: "X" | "O";
  scores: { X: number; O: number; draws: number };
  resultDismissed: boolean;
}

type GameAction =
  | { type: "MOVE"; index: number; symbol: "X" | "O" }
  | { type: "RESET_BOARD" }
  | { type: "DISMISS_RESULT" };

const WIN_LINES: ReadonlyArray<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const QUICK_PHRASES = ["GG!", "Nice move!", "Your turn!", "Rematch?"];

function evaluateBoard(board: Cell[]): {
  winner: "X" | "O" | "draw" | null;
  line: [number, number, number] | null;
} {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: "draw", line: null };
  }
  return { winner: null, line: null };
}

function createInitialGameState(): GameState {
  return {
    board: Array(9).fill(null),
    turn: "X",
    scores: { X: 0, O: 0, draws: 0 },
    resultDismissed: false,
  };
}

/**
 * Pure reducer guarantees React 19 Strict Mode never double-counts scores.
 */
function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "MOVE": {
      if (state.board[action.index] !== null) return state;
      if (evaluateBoard(state.board).winner !== null) return state;

      const nextBoard = [...state.board];
      nextBoard[action.index] = action.symbol;
      const outcome = evaluateBoard(nextBoard);

      if (outcome.winner === "X") {
        return {
          board: nextBoard,
          turn: state.turn,
          scores: { ...state.scores, X: state.scores.X + 1 },
          resultDismissed: false,
        };
      }
      if (outcome.winner === "O") {
        return {
          board: nextBoard,
          turn: state.turn,
          scores: { ...state.scores, O: state.scores.O + 1 },
          resultDismissed: false,
        };
      }
      if (outcome.winner === "draw") {
        return {
          board: nextBoard,
          turn: state.turn,
          scores: { ...state.scores, draws: state.scores.draws + 1 },
          resultDismissed: false,
        };
      }
      return {
        board: nextBoard,
        turn: action.symbol === "X" ? "O" : "X",
        scores: state.scores,
        resultDismissed: false,
      };
    }
    case "RESET_BOARD":
      return {
        ...state,
        board: Array(9).fill(null),
        turn: "X",
        resultDismissed: false,
      };
    case "DISMISS_RESULT":
      return {
        ...state,
        resultDismissed: true,
      };
    default:
      return state;
  }
}

function SymbolMark({
  symbol,
  ghost = false,
}: {
  symbol: "X" | "O";
  ghost?: boolean;
}) {
  if (symbol === "X") {
    return (
      <svg
        viewBox="0 0 64 64"
        className={`h-11 w-11 sm:h-12 sm:w-12 ${ghost ? "opacity-25" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      >
        <path d="M16 16L48 48M48 16L16 48" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      className={`h-11 w-11 sm:h-12 sm:w-12 ${ghost ? "opacity-25" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
    >
      <circle cx="32" cy="32" r="18" />
    </svg>
  );
}

interface TicTacGameProps {
  mode?: "local" | "multiplayer";
  p1Name?: string;
  p2Name?: string;
  onExitGame: () => void;
}

export function TicTacGame({
  mode = "local",
  p1Name = "Player 1",
  p2Name = "Player 2",
  onExitGame,
}: TicTacGameProps) {
  const {
    room,
    playerId,
    playerName: mpSelfName,
    isHost,
    emitGameEvent,
    subscribeGameEvents,
  } = useMultiplayer();

  const isMp = mode === "multiplayer" && Boolean(room);

  // Pure session state (zero storage persistence; erased on exit)
  const [game, dispatch] = useReducer(gameReducer, undefined, createInitialGameState);
  const { board, turn, scores, resultDismissed } = game;

  // Floating 5-second ephemeral chat bubbles above player name cards
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [localSender, setLocalSender] = useState<"X" | "O">("X");
  const [bubbleX, setBubbleX] = useState<BubblePayload | null>(null);
  const [bubbleO, setBubbleO] = useState<BubblePayload | null>(null);
  const [bubbleSpectator, setBubbleSpectator] = useState<BubblePayload | null>(null);

  const timerXRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerORef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerSpecRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgSeqRef = useRef(0);

  const showBubble = useCallback((msg: BubblePayload) => {
    if (msg.senderSlot === "X") {
      if (timerXRef.current) clearTimeout(timerXRef.current);
      setBubbleX(msg);
      timerXRef.current = setTimeout(() => setBubbleX(null), 5000);
    } else if (msg.senderSlot === "O") {
      if (timerORef.current) clearTimeout(timerORef.current);
      setBubbleO(msg);
      timerORef.current = setTimeout(() => setBubbleO(null), 5000);
    } else {
      if (timerSpecRef.current) clearTimeout(timerSpecRef.current);
      setBubbleSpectator(msg);
      timerSpecRef.current = setTimeout(() => setBubbleSpectator(null), 5000);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerXRef.current) clearTimeout(timerXRef.current);
      if (timerORef.current) clearTimeout(timerORef.current);
      if (timerSpecRef.current) clearTimeout(timerSpecRef.current);
    };
  }, []);

  const { winner, line: winningLine } = useMemo(() => evaluateBoard(board), [board]);

  useEffect(() => {
    if (!isMp || !isHost) return;
    if (winner !== null) {
      emitGameEvent("tictac:round_break", {});
    }
  }, [isMp, isHost, winner, emitGameEvent]);

  useEffect(() => {
    if (!isMp) return;
    return subscribeGameEvents(({ event, payload }) => {
      if (event === "tictac:move" && payload && typeof payload === "object") {
        const data = payload as { index?: number; symbol?: "X" | "O" };
        if (
          typeof data.index === "number" &&
          data.index >= 0 &&
          data.index < 9 &&
          (data.symbol === "X" || data.symbol === "O")
        ) {
          dispatch({ type: "MOVE", index: data.index, symbol: data.symbol });
        }
      } else if (event === "tictac:reset") {
        dispatch({ type: "RESET_BOARD" });
      } else if (event === "chat:message" && payload && typeof payload === "object") {
        const msg = payload as BubblePayload;
        if (msg.id && msg.text && msg.senderSlot) {
          showBubble(msg);
        }
      }
    });
  }, [isMp, subscribeGameEvents, showBubble]);

  const p1 = room?.players[0];
  const p2 = room?.players[1];
  const mySymbol: "X" | "O" | null = useMemo(() => {
    if (!isMp || !playerId) return null;
    if (p1?.id === playerId) return "X";
    if (p2?.id === playerId) return "O";
    return null;
  }, [isMp, playerId, p1, p2]);

  const xLabel = isMp ? p1?.name || "Player X" : p1Name;
  const oLabel = isMp ? p2?.name || "Player O" : p2Name;

  const canInteract =
    winner === null &&
    (!isMp || (Boolean(room && room.players.length >= 2) && mySymbol === turn));

  const handleCellClick = (idx: number) => {
    if (winner !== null || board[idx] !== null) return;
    if (!isMp) {
      dispatch({ type: "MOVE", index: idx, symbol: turn });
      return;
    }
    if (!room || room.players.length < 2 || mySymbol !== turn) return;
    emitGameEvent("tictac:move", { index: idx, symbol: mySymbol });
  };

  const handlePlayAgain = () => {
    if (!isMp) {
      dispatch({ type: "RESET_BOARD" });
    } else if (isHost) {
      emitGameEvent("tictac:reset", {});
    }
  };

  const dispatchChatText = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    const senderSlot: "X" | "O" | "spectator" = isMp
      ? mySymbol ?? "spectator"
      : localSender;

    const senderName = isMp
      ? mpSelfName || room?.players.find((p) => p.id === playerId)?.name || "Player"
      : localSender === "X"
        ? xLabel
        : oLabel;

    msgSeqRef.current += 1;
    const payload: BubblePayload = {
      id: `bubble-${msgSeqRef.current}`,
      senderSlot,
      senderName,
      text: text.slice(0, 120),
    };

    setChatInput("");
    setChatOpen(false);

    if (isMp) {
      emitGameEvent("chat:message", payload);
    } else {
      showBubble(payload);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchChatText(chatInput);
  };

  const resultHeadline = useMemo(() => {
    if (!winner) return "";
    if (winner === "draw") return "It's a Draw!";
    if (isMp && mySymbol) {
      return winner === mySymbol ? "Victory!" : "You Lost";
    }
    return winner === "X" ? `${xLabel} Wins!` : `${oLabel} Wins!`;
  }, [winner, isMp, mySymbol, xLabel, oLabel]);

  const resultSubtitle = useMemo(() => {
    if (!winner) return "";
    if (winner === "draw") return "Every square claimed — evenly matched round.";
    const winnerName = winner === "X" ? xLabel : oLabel;
    if (isMp && mySymbol) {
      return winner === mySymbol
        ? `You won this round as ${winner}.`
        : `${winnerName} (${winner}) took this round.`;
    }
    return `${winnerName} completed a 3-in-a-row line as ${winner}.`;
  }, [winner, isMp, mySymbol, xLabel, oLabel]);

  // Never fall back to Single Play when launched in multiplayer mode
  if (mode === "multiplayer" && !room) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      {/* Midnight Emerald Arena Card */}
      <div className="rounded-2xl border border-[#1E334D] bg-[#101B2B] p-5 sm:p-7 shadow-2xl shadow-black/60 space-y-6">
        {/* Top Row: Mode Pill + Play Again */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#1E334D] bg-[#0D1523] px-3.5 py-1.5 text-xs font-semibold text-[#A6B3C5]">
            {isMp ? (
              <>
                <Users className="h-3.5 w-3.5 text-[#00D6A0]" />
                <span>
                  Room {room?.roomCode} · {room?.players.length} Connected
                </span>
              </>
            ) : (
              <>
                <Monitor className="h-3.5 w-3.5 text-[#70F0C4]" />
                <span>Single Play · 2 Players (One Device)</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={handlePlayAgain}
            disabled={isMp && !isHost}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3.5 py-2 text-xs font-semibold text-[#080D16] transition-all hover:brightness-110 disabled:opacity-45 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isMp && !isHost ? "Host Resets" : "Play Again"}</span>
          </button>
        </div>

        {/* Scoreboard with 5-second Speech Bubbles above Player Name Area */}
        <div className="grid grid-cols-3 gap-3 text-center pt-4">
          {/* Player X Card */}
          <div className="relative">
            {bubbleX && (
              <div
                key={bubbleX.id}
                className="absolute bottom-full mb-2.5 left-0 md:bottom-auto md:mb-0 md:left-auto md:right-full md:mr-7 md:top-1/2 md:-translate-y-1/2 z-30 w-56 sm:w-64 rounded-xl border border-[#00D6A0]/70 bg-[#121E2E] px-3.5 py-2.5 text-left text-xs text-[#F4F7FA] shadow-xl"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#70F0C4] mb-0.5">
                  {xLabel}
                </p>
                <p className="whitespace-normal break-words leading-relaxed">
                  {bubbleX.text}
                </p>
                <span className="md:hidden absolute -bottom-1.5 left-5 h-3 w-3 rotate-45 border-r border-b border-[#00D6A0]/70 bg-[#121E2E]" />
                <span className="hidden md:block absolute top-1/2 -translate-y-1/2 -right-1.5 h-3 w-3 rotate-45 border-t border-r border-[#00D6A0]/70 bg-[#121E2E]" />
              </div>
            )}
            <div
              className={`rounded-xl border px-3 py-3 transition-all ${
                winner === null && turn === "X"
                  ? "border-[#00D6A0] bg-[#00D6A0]/15"
                  : "border-[#1E334D] bg-[#0D1523]"
              }`}
            >
              <p className="truncate text-xs font-bold text-[#70F0C4]">
                X · {xLabel}
              </p>
              <p className="text-2xl font-black mt-0.5 text-[#F4F7FA]">
                {scores.X}
              </p>
            </div>
          </div>

          {/* Draws Card */}
          <div className="rounded-xl border border-[#1E334D] bg-[#0D1523] px-3 py-3">
            <p className="text-xs font-semibold text-[#A6B3C5]">Draws</p>
            <p className="text-2xl font-black mt-0.5 text-[#F4F7FA]">
              {scores.draws}
            </p>
          </div>

          {/* Player O Card */}
          <div className="relative">
            {bubbleO && (
              <div
                key={bubbleO.id}
                className="absolute bottom-full mb-2.5 right-0 md:bottom-auto md:mb-0 md:right-auto md:left-full md:ml-7 md:top-1/2 md:-translate-y-1/2 z-30 w-56 sm:w-64 rounded-xl border border-[#38BDF8]/70 bg-[#121E2E] px-3.5 py-2.5 text-left text-xs text-[#F4F7FA] shadow-xl"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] mb-0.5">
                  {oLabel}
                </p>
                <p className="whitespace-normal break-words leading-relaxed">
                  {bubbleO.text}
                </p>
                <span className="md:hidden absolute -bottom-1.5 right-5 h-3 w-3 rotate-45 border-r border-b border-[#38BDF8]/70 bg-[#121E2E]" />
                <span className="hidden md:block absolute top-1/2 -translate-y-1/2 -left-1.5 h-3 w-3 rotate-45 border-b border-l border-[#38BDF8]/70 bg-[#121E2E]" />
              </div>
            )}
            <div
              className={`rounded-xl border px-3 py-3 transition-all ${
                winner === null && turn === "O"
                  ? "border-[#38BDF8] bg-[#38BDF8]/15"
                  : "border-[#1E334D] bg-[#0D1523]"
              }`}
            >
              <p className="truncate text-xs font-bold text-[#38BDF8]">
                O · {oLabel}
              </p>
              <p className="text-2xl font-black mt-0.5 text-[#F4F7FA]">
                {scores.O}
              </p>
            </div>
          </div>
        </div>

        {/* Spectator 5s Bubble if applicable */}
        {bubbleSpectator && (
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E334D] bg-[#121E2E] px-3.5 py-1 text-xs text-[#F4F7FA] shadow">
              <strong className="text-[#70F0C4]">
                {bubbleSpectator.senderName}:
              </strong>
              <span>{bubbleSpectator.text}</span>
            </span>
          </div>
        )}

        {/* Active Turn Prompt */}
        <div className="text-center">
          <p className="text-sm font-medium text-[#A6B3C5]">
            {winner ? (
              <span className="font-bold text-[#F4F7FA]">{resultHeadline}</span>
            ) : (
              <>
                Turn:{" "}
                <span
                  className={`font-bold ${
                    turn === "X" ? "text-[#70F0C4]" : "text-[#38BDF8]"
                  }`}
                >
                  {turn === "X" ? `${xLabel} (X)` : `${oLabel} (O)`}
                </span>
                {isMp && mySymbol === turn && " · Your move"}
                {isMp && mySymbol !== null && mySymbol !== turn && " · Waiting..."}
              </>
            )}
          </p>
        </div>

        {/* 3x3 Board */}
        <div className="mx-auto max-w-[330px]">
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#1E334D] bg-[#0D1523] p-3.5">
            {board.map((cell, idx) => {
              const isWinCell = winningLine?.includes(idx) ?? false;
              const clickable = canInteract && cell === null;
              const previewSymbol = !isMp ? turn : mySymbol;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCellClick(idx)}
                  disabled={!clickable}
                  aria-label={`Square ${idx + 1}`}
                  className={`group/tile aspect-square rounded-xl border-2 flex items-center justify-center transition-all duration-150 ${
                    isWinCell
                      ? "border-[#00D6A0] bg-[#00D6A0]/15"
                      : clickable
                        ? "border-[#1E334D] bg-[#121E2E] hover:border-[#00D6A0] hover:bg-[#142638] cursor-pointer active:scale-95"
                        : "border-[#1E334D]/80 bg-[#101B2B] cursor-default"
                  }`}
                >
                  {cell === "X" ? (
                    <span className="text-[#70F0C4]">
                      <SymbolMark symbol="X" />
                    </span>
                  ) : cell === "O" ? (
                    <span className="text-[#38BDF8]">
                      <SymbolMark symbol="O" />
                    </span>
                  ) : clickable && previewSymbol ? (
                    <span
                      className={`opacity-0 group-hover/tile:opacity-100 transition-opacity ${
                        previewSymbol === "X" ? "text-[#70F0C4]" : "text-[#38BDF8]"
                      }`}
                    >
                      <SymbolMark symbol={previewSymbol} ghost />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Connected Room Roster when Multiplayer */}
        {isMp && room && (
          <div className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-3.5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A6B3C5]">
              Room {room.roomCode} Players
            </p>
            <div className="flex flex-wrap gap-2">
              {room.players.map((p, idx) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E334D] bg-[#101B2B] px-2.5 py-1 text-xs font-semibold text-[#F4F7FA]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#00D6A0]" />
                  <span>{p.name}</span>
                  {idx === 0 && <span className="text-[#70F0C4]">(X)</span>}
                  {idx === 1 && <span className="text-[#38BDF8]">(O)</span>}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Right Floating Chat Button & Quick Composer (Single Play only; Multiplayer uses global MultiplayerChatWidget) */}
      {!isMp && (
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
        {chatOpen && (
          <div className="w-72 rounded-2xl border border-[#1E334D] bg-[#101B2B] p-3.5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F4F7FA]">
                Quick Chat (5s)
              </span>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close chat"
                className="rounded p-0.5 text-[#A6B3C5] hover:text-[#F4F7FA] cursor-pointer"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            {!isMp && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-[#A6B3C5]">As:</span>
                <button
                  type="button"
                  onClick={() => setLocalSender("X")}
                  className={`rounded px-2 py-0.5 font-semibold border cursor-pointer ${
                    localSender === "X"
                      ? "border-[#00D6A0] bg-[#00D6A0]/20 text-[#70F0C4]"
                      : "border-[#1E334D] text-[#A6B3C5]"
                  }`}
                >
                  {xLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setLocalSender("O")}
                  className={`rounded px-2 py-0.5 font-semibold border cursor-pointer ${
                    localSender === "O"
                      ? "border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]"
                      : "border-[#1E334D] text-[#A6B3C5]"
                  }`}
                >
                  {oLabel}
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => dispatchChatText(phrase)}
                  className="rounded-md border border-[#1E334D] bg-[#0D1523] px-2 py-1 text-[11px] font-medium text-[#F4F7FA] hover:border-[#00D6A0]/60 hover:bg-[#121E2E] cursor-pointer"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="flex items-center gap-2">
              <input
                autoFocus
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                maxLength={120}
                placeholder="Type message..."
                className="h-9 flex-1 rounded-lg border border-[#1E334D] bg-[#080D16] px-3 text-xs text-[#F4F7FA] placeholder:text-[#718096] focus:border-[#00D6A0] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00D6A0] text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}

        <button
          type="button"
          onClick={() => setChatOpen((v) => !v)}
          aria-label="Open quick chat"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-4 text-xs font-bold text-[#080D16] shadow-lg shadow-[#00D6A0]/25 transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Chat</span>
        </button>
      </div>
      )}

      {/* Win / Loss / Draw Result Dialog Box */}
      <Dialog
        open={winner !== null && !resultDismissed}
        onOpenChange={(open) => {
          if (!open) dispatch({ type: "DISMISS_RESULT" });
        }}
      >
        <DialogContent className="max-w-sm border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#70F0C4]">
            {winner === "draw" ? (
              <Handshake className="h-7 w-7" />
            ) : (
              <Trophy className="h-7 w-7 text-[#00D6A0]" />
            )}
          </div>

          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <DialogTitle className="text-2xl font-black text-center text-[#F4F7FA]">
              {resultHeadline}
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-[#A6B3C5]">
              {resultSubtitle}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#1E334D] bg-[#0D1523] p-3 text-center">
            <div>
              <p className="truncate text-[11px] font-semibold text-[#70F0C4]">
                {xLabel}
              </p>
              <p className="text-lg font-black text-[#F4F7FA]">{scores.X}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#718096]">Draws</p>
              <p className="text-lg font-black text-[#F4F7FA]">{scores.draws}</p>
            </div>
            <div>
              <p className="truncate text-[11px] font-semibold text-[#38BDF8]">
                {oLabel}
              </p>
              <p className="text-lg font-black text-[#F4F7FA]">{scores.O}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handlePlayAgain}
              disabled={isMp && !isHost}
              className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#00D6A0] px-4 text-sm font-semibold text-[#080D16] hover:bg-[#00C8D7] disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isMp && !isHost ? "Waiting Host" : "Play Again"}</span>
            </button>

            <button
              type="button"
              onClick={onExitGame}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#1E334D] bg-[#0D1523] px-4 text-sm font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Exit</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
