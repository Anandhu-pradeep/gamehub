"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Crown,
  Eraser,
  Hash,
  History,
  Loader2,
  Lock,
  LogOut,
  RotateCcw,
  Scissors,
  Shuffle,
  SkipForward,
  Sparkles,
  Square,
  Trophy,
  Users,
  Wand2,
} from "lucide-react";
import {
  BINGO_LETTERS,
  BingoActionPayload,
  BingoClientView,
} from "@/game/bingo/types";
import { BINGO_LINE_PATTERNS } from "@/server/bingo-engine";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BingoGameProps {
  onExitGame: () => void;
}

function cryptoRandomInt(maxExclusive: number): number {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function generateLocalRandom25(): number[] {
  const arr = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = cryptoRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function BingoGame({ onExitGame }: BingoGameProps) {
  const {
    room,
    playerId,
    isHost,
    returnToLobby,
    sendServerAction,
    subscribeServerChannel,
  } = useMultiplayer();

  const [view, setView] = useState<BingoClientView | null>(null);
  const [setupMode, setSetupMode] = useState<"auto" | "manual">("auto");
  const [draftCells, setDraftCells] = useState<Array<number | null>>(() =>
    Array<number | null>(25).fill(null)
  );
  const [setupError, setSetupError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mobileModal, setMobileModal] = useState<"players" | "history" | null>(
    null
  );
  const setupModeRef = useRef(setupMode);
  const lastGameResetRef = useRef<number>(0);

  useEffect(() => {
    setupModeRef.current = setupMode;
  }, [setupMode]);

  useEffect(() => {
    if (!room) return;
    return subscribeServerChannel<BingoClientView>(
      "bingo:state",
      (nextView) => {
        setView(nextView);
        setActionError(null);

        if (nextView.phase === "setup" && !nextView.mySetupReady) {
          if (lastGameResetRef.current !== nextView.gameNumber) {
            lastGameResetRef.current = nextView.gameNumber;
            setDraftCells(
              setupModeRef.current === "auto"
                ? generateLocalRandom25()
                : Array<number | null>(25).fill(null)
            );
            setSetupError(null);
          }
        }
        if (nextView.phase !== "playing") {
          setMobileModal(null);
        }
      },
      "bingo:request_state"
    );
  }, [room, subscribeServerChannel]);

  useEffect(() => {
    queueMicrotask(() => {
      setDraftCells((prev) =>
        prev.every((v) => v === null) ? generateLocalRandom25() : prev
      );
    });
  }, []);

  const nextManualNumber = useMemo(() => {
    const used = new Set(draftCells.filter((v): v is number => v !== null));
    for (let n = 1; n <= 25; n += 1) {
      if (!used.has(n)) return n;
    }
    return null;
  }, [draftCells]);

  const completedCellSet = useMemo(() => {
    const set = new Set<number>();
    if (!view) return set;
    for (const lineIdx of view.myCompletedLineIndices) {
      const pattern = BINGO_LINE_PATTERNS[lineIdx];
      if (pattern) {
        for (const cellIdx of pattern) set.add(cellIdx);
      }
    }
    return set;
  }, [view]);

  if (!room) return null;

  const dispatchAction = async (action: BingoActionPayload) => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    const res = await sendServerAction<{ ok: boolean; error?: string }>(
      "bingo:action",
      action
    );
    setSubmitting(false);
    if (!res.ok && res.error) {
      setActionError(res.error);
    }
    return res;
  };

  if (!view) {
    return (
      <div className="mx-auto my-auto w-full max-w-md rounded-[22px] border border-white/10 bg-[#101B2B]/90 p-8 text-center space-y-3 shadow-2xl backdrop-blur-xl">
        <Loader2 className="h-7 w-7 animate-spin text-[#00D6A0] mx-auto" />
        <p className="font-heading text-sm font-semibold text-[#F4F7FA]">
          Syncing 5×5 Bingo room...
        </p>
      </div>
    );
  }

  const starterPlayer = view.players.find((p) => p.id === view.scheduledStarterId);
  const currentCaller = view.players.find((p) => p.id === view.currentCallerId);
  const isMyTurn =
    view.phase === "playing" &&
    view.isParticipant &&
    view.myRank === null &&
    view.currentCallerId === playerId;

  const filledCount = draftCells.filter((v) => v !== null).length;
  const allDraftFilled = filledCount === 25;

  const handleAutoGenerate = () => {
    setSetupMode("auto");
    setDraftCells(generateLocalRandom25());
    setSetupError(null);
  };

  const handleSwitchToManual = () => {
    setSetupMode("manual");
    setSetupError(null);
    if (filledCount === 25) {
      setDraftCells(Array<number | null>(25).fill(null));
    }
  };

  const handleTapManualSlot = (slotIdx: number) => {
    if (view.mySetupReady || setupMode !== "manual") return;
    setSetupError(null);
    const next = [...draftCells];
    if (next[slotIdx] !== null) {
      next[slotIdx] = null;
      setDraftCells(next);
      return;
    }
    if (nextManualNumber !== null) {
      next[slotIdx] = nextManualNumber;
      setDraftCells(next);
    }
  };

  const handleLockAndReady = async () => {
    if (!allDraftFilled) {
      setSetupError("Fill all 25 slots with unique numbers 1–25 before clicking Ready.");
      return;
    }
    const grid = draftCells.map((n) => Number(n));
    await dispatchAction({ type: "submit_card", grid });
  };

  // ==================== 1. SETUP PHASE (NON-SCROLLABLE 100DVH) ====================
  if (view.phase === "setup") {
    const lockedCount = view.players.filter((p) => p.setupReady).length;
    const displayGrid = view.mySetupReady && view.myGrid ? view.myGrid : draftCells;

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2 w-full max-w-6xl mx-auto">
        {/* Compact Setup Header */}
        <div className="shrink-0 rounded-[16px] border border-white/10 bg-[#101B2B]/90 px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <Badge variant="violet">Room {room.roomCode}</Badge>
            <Badge variant="green">Game #{view.gameNumber}</Badge>
            {starterPlayer && (
              <span className="hidden sm:inline-flex items-center rounded-full border border-[#00C8D7]/30 bg-[#00C8D7]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#70F0C4]">
                First caller: {starterPlayer.name}
              </span>
            )}
          </div>
          <span className="rounded-[10px] border border-white/10 bg-[#080D16] px-2.5 py-1 text-xs font-stats font-bold text-[#00D6A0]">
            {lockedCount}/{view.players.length} Ready
          </span>
        </div>

        {(setupError || actionError) && (
          <div className="shrink-0 rounded-[12px] border border-[#FB7185]/45 bg-[#FB7185]/12 px-3 py-1.5 text-xs font-medium text-[#FB7185]">
            {setupError || actionError}
          </div>
        )}

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Left: Non-Scrollable 5x5 Card Builder */}
          <div className="lg:col-span-7 min-h-0 flex flex-col justify-between gap-2 rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-3 sm:p-4 backdrop-blur-md">
            {/* Mode Switcher */}
            {!view.mySetupReady ? (
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-[10px] border border-white/10 bg-[#080D16] p-0.5 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSetupMode("auto");
                      setSetupError(null);
                      if (filledCount < 25) {
                        setDraftCells(generateLocalRandom25());
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      setupMode === "auto"
                        ? "bg-[#00D6A0] text-[#080D16]"
                        : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                    }`}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Auto Generate</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSwitchToManual}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      setupMode === "manual"
                        ? "bg-[#00C8D7] text-[#080D16]"
                        : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                    }`}
                  >
                    <Hash className="h-3.5 w-3.5" />
                    <span>Manual</span>
                  </button>
                </div>

                {setupMode === "auto" ? (
                  <button
                    type="button"
                    onClick={handleAutoGenerate}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[#00D6A0]/40 bg-[#00D6A0]/12 px-2.5 text-xs font-semibold text-[#00D6A0] hover:bg-[#00D6A0]/20 cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Shuffle</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {nextManualNumber !== null && (
                      <span className="inline-flex h-8 items-center rounded-[10px] border border-[#00C8D7]/35 bg-[#00C8D7]/12 px-2.5 font-stats text-xs font-bold text-[#70F0C4]">
                        Next: #{nextManualNumber}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDraftCells(Array<number | null>(25).fill(null));
                        setSetupError(null);
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-white/10 bg-[#0D1523] px-2.5 text-xs font-semibold text-[#A6B3C5] hover:text-[#F4F7FA] cursor-pointer"
                    >
                      <Eraser className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="shrink-0 flex items-center justify-between rounded-[12px] border border-[#00D6A0]/40 bg-[#00D6A0]/12 px-3 py-2 text-xs font-semibold text-[#00D6A0]">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Card locked! Waiting for players...</span>
                </span>
                <span className="font-stats">
                  {lockedCount}/{view.players.length}
                </span>
              </div>
            )}

            {/* Proportional 5x5 Grid fitting strictly inside remaining viewport height */}
            <div className="flex-1 min-h-0 flex items-center justify-center">
              <div className="h-full max-h-[min(100%,410px)] aspect-square max-w-full grid grid-cols-5 grid-rows-5 gap-1.5 sm:gap-2">
                {displayGrid.map((val, idx) => {
                  const isManualEditable = !view.mySetupReady && setupMode === "manual";
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!isManualEditable}
                      onClick={() => handleTapManualSlot(idx)}
                      aria-label={
                        val !== null
                          ? `Slot ${idx + 1}: ${val} (tap to erase)`
                          : `Empty slot ${idx + 1} (tap to place ${nextManualNumber ?? ""})`
                      }
                      className={`h-full w-full min-h-0 rounded-[10px] sm:rounded-[12px] border flex items-center justify-center transition-all select-none ${
                        view.mySetupReady
                          ? "border-[#00D6A0]/35 bg-[#0D1523] text-[#F4F7FA]"
                          : val !== null
                            ? isManualEditable
                              ? "border-[#00C8D7]/55 bg-[#142638] text-[#F4F7FA] hover:border-[#FB7185]/60 hover:bg-[#FB7185]/12 cursor-pointer active:scale-95"
                              : "border-white/15 bg-[#0D1523] text-[#F4F7FA]"
                            : isManualEditable
                              ? "border-dashed border-white/20 bg-[#080D16]/75 text-[#718096] hover:border-[#00D6A0] hover:bg-[#121E2E] cursor-pointer active:scale-95"
                              : "border-dashed border-white/15 bg-[#080D16]/75 text-[#718096]"
                      }`}
                    >
                      <span className="font-stats text-sm sm:text-lg font-bold">
                        {val ?? "·"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Ready Action Bar */}
            {!view.mySetupReady && view.isParticipant && (
              <div className="shrink-0 flex items-center justify-between gap-2.5 pt-0.5">
                <span className="text-xs text-[#A6B3C5] font-stats">
                  <strong className="text-[#00D6A0]">{filledCount}</strong>/25 filled
                </span>

                <button
                  type="button"
                  disabled={!allDraftFilled || submitting}
                  onClick={handleLockAndReady}
                  className="inline-flex h-10 min-h-[40px] items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-5 text-xs sm:text-sm font-bold text-[#080D16] shadow-md shadow-[#00D6A0]/15 transition-all hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Ready &amp; Lock Card</span>
                </button>
              </div>
            )}
          </div>

          {/* Desktop Right: Players Readiness */}
          <div className="hidden lg:flex lg:col-span-5 min-h-0 flex-col rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-5 gap-3 backdrop-blur-md">
            <div className="shrink-0 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-[#F4F7FA]">
                <Users className="h-3.5 w-3.5 text-[#00D6A0]" />
                Players ({view.players.length})
              </span>
              <span className="text-[11px] text-[#A6B3C5]">
                Starts when all are Ready
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {view.players.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-[12px] border px-3.5 py-2.5 text-xs ${
                    p.setupReady
                      ? "border-[#00D6A0]/35 bg-[#00D6A0]/10"
                      : "border-white/10 bg-[#0D1523]"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        p.disconnected
                          ? "bg-[#FB7185]"
                          : p.setupReady
                            ? "bg-[#00D6A0]"
                            : "bg-[#FBBF24]"
                      }`}
                    />
                    <span className="truncate font-bold text-[#F4F7FA]">
                      {p.name}
                      {p.id === playerId ? " (You)" : ""}
                    </span>
                    {p.isHost && (
                      <Crown className="h-3 w-3 text-[#00C8D7] shrink-0" />
                    )}
                  </div>
                  <Badge variant={p.setupReady ? "green" : "muted"}>
                    {p.setupReady ? "Ready" : "Arranging"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Players Trigger Bar */}
        <div className="lg:hidden shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileModal("players")}
            className="w-full inline-flex h-9 items-center justify-center gap-2 rounded-[12px] border border-white/10 bg-[#101B2B] px-3 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-[#00D6A0]" />
            <span>
              Players ({lockedCount}/{view.players.length} Ready)
            </span>
          </button>
        </div>

        <Dialog
          open={mobileModal === "players"}
          onOpenChange={(open) => {
            if (!open) setMobileModal(null);
          }}
        >
          <DialogContent className="max-w-sm border-white/12 bg-[#0D1523] text-[#F4F7FA] p-5 space-y-3">
            <DialogHeader>
              <DialogTitle className="font-heading text-base font-bold">
                Players ({lockedCount}/{view.players.length} Ready)
              </DialogTitle>
              <DialogDescription className="text-xs text-[#A6B3C5]">
                Game starts automatically once everyone locks their card.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              {view.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-[12px] border border-white/10 bg-[#101B2B] px-3 py-2 text-xs"
                >
                  <span className="font-bold truncate">
                    {p.name}
                    {p.id === playerId ? " (You)" : ""}
                  </span>
                  <Badge variant={p.setupReady ? "green" : "muted"}>
                    {p.setupReady ? "Ready" : "Arranging"}
                  </Badge>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ==================== 2. FINISHED SCREEN (NON-SCROLLABLE 100DVH) ====================
  if (view.phase === "finished") {
    const sortedPlayers = [...view.players].sort((a, b) => {
      if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
      if (a.rank !== null) return -1;
      if (b.rank !== null) return 1;
      if (b.cutLettersCount !== a.cutLettersCount) {
        return b.cutLettersCount - a.cutLettersCount;
      }
      return b.completedLinesCount - a.completedLinesCount;
    });

    const winner = sortedPlayers[0];

    return (
      <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 w-full max-w-4xl mx-auto">
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="shrink-0 rounded-[20px] border border-[#00D6A0]/40 bg-gradient-to-br from-[#121E2E] via-[#101B2B] to-[#080D16] p-4 sm:p-5 text-center space-y-2 shadow-2xl"
        >
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#00D6A0]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00C8D7]">
              Game #{view.gameNumber} Complete
            </p>
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F4F7FA]">
              {winner?.rank === 1
                ? `${winner.name} Won BINGO!`
                : "Bingo Match Ended"}
            </h2>
            <p className="text-xs text-[#A6B3C5]">
              {view.calledNumbers.length}/25 numbers called · Starting caller rotates next game.
            </p>
          </div>
        </motion.div>

        <div className="flex-1 min-h-0 flex flex-col rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-3.5 sm:p-5 gap-2.5 backdrop-blur-md">
          <h3 className="shrink-0 font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F4F7FA]">
            Final Leaderboard
          </h3>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
            {sortedPlayers.map((p) => (
              <div
                key={p.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-[14px] border px-3.5 py-2.5 ${
                  p.rank === 1
                    ? "border-[#00D6A0]/50 bg-[#00D6A0]/10"
                    : p.rank !== null
                      ? "border-[#00C8D7]/35 bg-[#121E2E]"
                      : "border-white/10 bg-[#0D1523]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] font-stats text-xs font-bold ${
                      p.rank === 1
                        ? "bg-[#00D6A0] text-[#080D16]"
                        : p.rank !== null
                          ? "bg-[#00C8D7]/20 text-[#70F0C4] border border-[#00C8D7]/35"
                          : "bg-[#080D16] text-[#718096] border border-white/10"
                    }`}
                  >
                    {p.rank ? `#${p.rank}` : "—"}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate font-heading text-xs sm:text-sm font-bold text-[#F4F7FA]">
                      {p.name}
                      {p.id === playerId ? " (You)" : ""}
                    </p>
                    <p className="text-[11px] font-stats text-[#A6B3C5]">
                      {p.completedLinesCount} line{p.completedLinesCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {BINGO_LETTERS.map((letter, idx) => {
                    const cut = idx < p.cutLettersCount;
                    return (
                      <span
                        key={letter}
                        className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-[8px] border font-heading text-[11px] sm:text-xs font-extrabold ${
                          cut
                            ? "border-[#00D6A0] bg-[#00D6A0]/20 text-[#00D6A0] line-through decoration-2"
                            : "border-white/10 bg-[#080D16] text-[#718096]"
                        }`}
                      >
                        {letter}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="shrink-0 flex flex-wrap items-center justify-center gap-2.5">
          {isHost && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => dispatchAction({ type: "play_again" })}
                className="inline-flex h-10 sm:h-11 items-center gap-2 rounded-[12px] bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-5 text-xs sm:text-sm font-bold text-[#080D16] hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={returnToLobby}
                className="inline-flex h-10 sm:h-11 items-center gap-2 rounded-[12px] border border-white/12 bg-[#101B2B] px-4 text-xs sm:text-sm font-semibold text-[#F4F7FA] hover:bg-[#142638] cursor-pointer"
              >
                <Users className="h-4 w-4 text-[#00C8D7]" />
                <span>Return to Room</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onExitGame}
            className="inline-flex h-10 sm:h-11 items-center gap-2 rounded-[12px] border border-[#FB7185]/40 bg-[#FB7185]/12 px-4 text-xs sm:text-sm font-semibold text-[#FB7185] hover:bg-[#FB7185]/22 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Leave Room</span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== 3. ACTIVE GAMEPLAY SCREEN (NON-SCROLLABLE 100DVH) ====================
  const linesCount = view.myCompletedLineIndices.length;
  const cutCount = view.myCutLettersCount;
  const nextCutLetter =
    cutCount < 5 && linesCount >= cutCount + 1 && view.myRank === null
      ? BINGO_LETTERS[cutCount]
      : null;
  const calledSet = new Set(view.calledNumbers);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 w-full max-w-6xl mx-auto">
      {/* Compact Turn & Called Bar */}
      <div className="shrink-0 rounded-[16px] border border-white/10 bg-[#101B2B]/90 px-3 py-2 sm:px-4 flex flex-wrap items-center justify-between gap-2 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <Badge variant="violet" className="hidden sm:inline-flex">
            Game #{view.gameNumber}
          </Badge>

          {view.myRank !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#00D6A0]/20 border border-[#00D6A0]/40 px-2.5 py-0.5 text-[11px] sm:text-xs font-bold text-[#00D6A0]">
              <Trophy className="h-3 w-3" />
              <span>Finished Rank #{view.myRank}</span>
            </span>
          ) : isMyTurn ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#00D6A0] px-2.5 py-0.5 text-[11px] sm:text-xs font-extrabold text-[#080D16] shadow-md shadow-[#00D6A0]/20">
              <Sparkles className="h-3 w-3" />
              <span>YOUR TURN</span>
            </span>
          ) : currentCaller ? (
            <span className="inline-flex items-center rounded-full border border-[#00C8D7]/35 bg-[#00C8D7]/12 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-[#70F0C4]">
              Caller: {currentCaller.name}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-white/10 bg-[#0D1523] px-2.5 py-0.5 text-[11px] font-semibold text-[#A6B3C5]">
              All 25 called
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {view.lastCalledNumber !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#00C8D7]/40 bg-[#080D16] px-2.5 py-1 text-xs">
              <span className="text-[#A6B3C5]">Called</span>
              <span className="font-stats font-extrabold text-sm text-[#00C8D7]">
                {view.lastCalledNumber}
              </span>
            </div>
          )}

          {isHost && currentCaller && view.calledNumbers.length < 25 && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => dispatchAction({ type: "skip_turn" })}
              title="Skip current caller's turn"
              className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-white/12 bg-[#0D1523] px-2 text-xs font-semibold text-[#A6B3C5] hover:text-[#F4F7FA] cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Skip</span>
            </button>
          )}

          {isHost && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => dispatchAction({ type: "end_game" })}
              className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-[#FB7185]/45 bg-[#FB7185]/12 px-2.5 text-xs font-bold text-[#FB7185] hover:bg-[#FB7185]/22 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>End</span>
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="shrink-0 rounded-[12px] border border-[#FB7185]/45 bg-[#FB7185]/12 px-3 py-1.5 text-xs text-[#FB7185]">
          {actionError}
        </div>
      )}

      {/* Main Proportional Area Fitting Cleanly Inside 100dvh */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-7 min-h-0 flex flex-col gap-2">
          {/* Manual BINGO Letter Cutting Strip */}
          {view.isParticipant && (
            <div className="shrink-0 rounded-[16px] border border-white/10 bg-[#101B2B]/90 px-3 py-2 sm:p-3 space-y-1.5 backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-heading font-bold ${
                    nextCutLetter ? "text-[#00D6A0]" : "text-[#F4F7FA]"
                  }`}
                >
                  <Scissors className="h-3.5 w-3.5 shrink-0 text-[#00D6A0]" />
                  <span>
                    {nextCutLetter
                      ? `${nextCutLetter} letter unlocked — click to cut it`
                      : "Cut B-I-N-G-O Letters"}
                  </span>
                </span>
                <span className="font-stats font-semibold text-[#A6B3C5] shrink-0">
                  <span className="text-[#00D6A0] font-bold">{linesCount}</span>/5 lines
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {BINGO_LETTERS.map((letter, idx) => {
                  const isAlreadyCut = idx < cutCount;
                  const isNextToCut =
                    !isAlreadyCut &&
                    idx === cutCount &&
                    linesCount >= idx + 1 &&
                    view.myRank === null;

                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={!isNextToCut || submitting}
                      onClick={() =>
                        dispatchAction({ type: "cut_letter", letterIndex: idx })
                      }
                      className={`relative h-9 sm:h-11 rounded-[10px] sm:rounded-[12px] border font-heading text-base sm:text-xl font-extrabold transition-all flex items-center justify-center ${
                        isAlreadyCut
                          ? "border-[#00D6A0]/50 bg-[#00D6A0]/20 text-[#00D6A0]"
                          : isNextToCut
                            ? "border-[#00D6A0] bg-gradient-to-br from-[#00D6A0] to-[#00C8D7] text-[#080D16] shadow-md shadow-[#00D6A0]/25 hover:brightness-110 cursor-pointer active:scale-95"
                            : "border-white/10 bg-[#080D16]/85 text-[#718096] cursor-not-allowed"
                      }`}
                    >
                      <span className={isAlreadyCut ? "line-through decoration-2" : ""}>
                        {letter}
                      </span>
                      {isAlreadyCut && (
                        <Check className="absolute right-1 top-1 h-2.5 w-2.5 text-[#00D6A0]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Non-Scrollable Proportional 5x5 Grid */}
          {view.myGrid ? (
            <div className="flex-1 min-h-0 flex items-center justify-center rounded-[18px] border border-white/10 bg-[#101B2B]/90 p-2.5 sm:p-4 backdrop-blur-md">
              <div className="h-full max-h-[min(100%,450px)] aspect-square max-w-full grid grid-cols-5 grid-rows-5 gap-1.5 sm:gap-2">
                {view.myGrid.map((num, idx) => {
                  const isCrossed = Boolean(view.myCrossedCells[idx]);
                  const alreadyCalled = calledSet.has(num);
                  const inCompletedLine = completedCellSet.has(idx);
                  const canTapToMark =
                    view.isParticipant && view.myRank === null && !isCrossed && alreadyCalled;
                  const canTapToCall = isMyTurn && !isCrossed && !alreadyCalled;
                  const selectable = !submitting && (canTapToMark || canTapToCall);

                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={!selectable}
                      onClick={() =>
                        dispatchAction(
                          canTapToMark
                            ? { type: "mark_number", number: num }
                            : { type: "call_number", number: num }
                        )
                      }
                      className={`relative h-full w-full min-h-0 rounded-[10px] sm:rounded-[12px] border font-stats text-sm sm:text-xl font-bold transition-all flex items-center justify-center select-none ${
                        isCrossed
                          ? inCompletedLine
                            ? "border-[#00D6A0] bg-[#00D6A0]/22 text-[#70F0C4]"
                            : "border-[#00C8D7]/40 bg-[#142638] text-[#A6B3C5]"
                          : canTapToCall
                            ? "border-white/20 bg-[#0D1523] text-[#F4F7FA] hover:border-[#00D6A0] hover:bg-[#142638] hover:scale-[1.03] active:scale-95 cursor-pointer shadow-sm"
                            : canTapToMark
                              ? "border-white/10 bg-[#080D16]/90 text-[#F4F7FA] active:scale-95 cursor-pointer"
                              : "border-white/10 bg-[#080D16]/90 text-[#F4F7FA] cursor-default"
                      }`}
                    >
                      <span className={isCrossed ? "opacity-65 line-through decoration-2 decoration-[#00D6A0]" : ""}>
                        {num}
                      </span>
                      {isCrossed && (
                        <span className="pointer-events-none absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#00D6A0]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center rounded-[18px] border border-white/10 bg-[#101B2B] p-6 text-center text-sm text-[#A6B3C5]">
              Spectator View — Watching live number calls and BINGO leaderboard.
            </div>
          )}
        </div>

        {/* Desktop Right Side: Live Players & Ranks + Called History */}
        <div className="hidden lg:flex lg:col-span-5 min-h-0 flex-col gap-3">
          <div className="flex-1 min-h-0 flex flex-col rounded-[18px] border border-white/10 bg-[#101B2B]/90 p-4 gap-2.5 backdrop-blur-md">
            <div className="shrink-0 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-[#F4F7FA]">
                <Users className="h-3.5 w-3.5 text-[#00C8D7]" />
                Players &amp; Status
              </span>
              <span className="font-stats text-[11px] text-[#A6B3C5]">
                {view.calledNumbers.length}/25 called
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              {view.players.map((p) => {
                const isCaller = view.currentCallerId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-xs ${
                      p.rank !== null
                        ? "border-[#00D6A0]/45 bg-[#00D6A0]/12"
                        : isCaller
                          ? "border-[#00C8D7]/55 bg-[#142638]"
                          : "border-white/10 bg-[#0D1523]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          p.disconnected
                            ? "bg-[#FB7185]"
                            : isCaller
                              ? "bg-[#00D6A0] animate-pulse"
                              : "bg-[#00C8D7]"
                        }`}
                      />
                      <span className="truncate font-bold text-[#F4F7FA]">
                        {p.name}
                        {p.id === playerId ? " (You)" : ""}
                      </span>
                      {p.isHost && (
                        <Crown className="h-3 w-3 text-[#00C8D7] shrink-0" />
                      )}
                      {isCaller && p.rank === null && (
                        <Badge variant="green" className="text-[9px] px-1.5 py-0">
                          Calling
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-stats text-[11px] text-[#A6B3C5]">
                        {p.completedLinesCount}L
                      </span>
                      {p.rank !== null ? (
                        <Badge variant="green" className="text-[10px]">
                          #{p.rank}
                        </Badge>
                      ) : (
                        <span className="font-stats text-[11px] font-bold text-[#70F0C4]">
                          {p.cutLettersCount > 0
                            ? BINGO_LETTERS.slice(0, p.cutLettersCount).join("")
                            : "—"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="shrink-0 rounded-[18px] border border-white/10 bg-[#101B2B]/90 p-4 space-y-2.5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-[#F4F7FA]">
                <History className="h-3.5 w-3.5 text-[#00D6A0]" />
                Called History ({view.calledNumbers.length})
              </span>
            </div>

            {view.calledNumbers.length === 0 ? (
              <p className="text-xs text-[#718096]">
                No numbers called yet. Waiting for {currentCaller?.name || "caller"}.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {view.calledNumbers.map((num, i) => {
                  const isLatest = i === view.calledNumbers.length - 1;
                  return (
                    <span
                      key={num}
                      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-[8px] border px-2 font-stats text-xs font-bold ${
                        isLatest
                          ? "border-[#00D6A0] bg-[#00D6A0] text-[#080D16]"
                          : "border-white/10 bg-[#080D16] text-[#A6B3C5]"
                      }`}
                    >
                      {num}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Quick Bar (Players + Called History Modals) */}
      <div className="lg:hidden shrink-0 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileModal("players")}
          className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-[12px] border border-white/10 bg-[#101B2B] px-3 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
        >
          <Users className="h-3.5 w-3.5 text-[#00C8D7]" />
          <span>Players ({view.players.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileModal("history")}
          className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-[12px] border border-white/10 bg-[#101B2B] px-3 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
        >
          <History className="h-3.5 w-3.5 text-[#00D6A0]" />
          <span>History ({view.calledNumbers.length}/25)</span>
        </button>
      </div>

      {/* Mobile Players / History Modals */}
      <Dialog
        open={mobileModal !== null}
        onOpenChange={(open) => {
          if (!open) setMobileModal(null);
        }}
      >
        <DialogContent className="max-w-sm border-white/12 bg-[#0D1523] text-[#F4F7FA] p-5 space-y-3">
          {mobileModal === "players" ? (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-base font-bold">
                  Players &amp; Progress
                </DialogTitle>
                <DialogDescription className="text-xs text-[#A6B3C5]">
                  Live caller turn, completed lines, and B-I-N-G-O letters cut.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                {view.players.map((p) => {
                  const isCaller = view.currentCallerId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-[12px] border border-white/10 bg-[#101B2B] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate font-bold">
                          {p.name}
                          {p.id === playerId ? " (You)" : ""}
                        </span>
                        {isCaller && p.rank === null && (
                          <Badge variant="green" className="text-[9px] px-1.5 py-0">
                            Calling
                          </Badge>
                        )}
                      </div>
                      <span className="font-stats font-bold text-[#70F0C4]">
                        {p.rank ? `#${p.rank}` : `${p.completedLinesCount}L`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-base font-bold">
                  Called Number History ({view.calledNumbers.length}/25)
                </DialogTitle>
                <DialogDescription className="text-xs text-[#A6B3C5]">
                  Latest called numbers appear highlighted in Emerald.
                </DialogDescription>
              </DialogHeader>
              {view.calledNumbers.length === 0 ? (
                <p className="text-xs text-[#718096]">No numbers called yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {view.calledNumbers.map((num, i) => {
                    const isLatest = i === view.calledNumbers.length - 1;
                    return (
                      <span
                        key={num}
                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] border px-2 font-stats text-xs font-bold ${
                          isLatest
                            ? "border-[#00D6A0] bg-[#00D6A0] text-[#080D16]"
                            : "border-white/10 bg-[#101B2B] text-[#A6B3C5]"
                        }`}
                      >
                        {num}
                      </span>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
