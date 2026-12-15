"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Brush,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Loader2,
  LogOut,
  Palette,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  Vote,
  X,
} from "lucide-react";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { Badge } from "@/components/ui/badge";
import { DrawingCanvas } from "@/game/imposter-drawing/DrawingCanvas";
import type {
  DrawingStroke,
  ImposterDrawingActionPayload,
  ImposterDrawingClientView,
  LiveStrokeBroadcast,
} from "@/game/imposter-drawing/types";

interface ImposterDrawingGameProps {
  onExitGame: () => void;
}

function RoomCodePill({ roomCode }: { roomCode: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback not critical
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy 6-digit room code"
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/35 bg-[#0B1020] px-2.5 py-1 font-stats text-[11px] font-bold text-[#22D3EE] hover:border-[#22D3EE]/70 transition-colors cursor-pointer shrink-0"
    >
      <span>Room {roomCode}</span>
      {copied ? (
        <Check className="h-3 w-3 text-[#35C98A]" />
      ) : (
        <Copy className="h-3 w-3 opacity-80" />
      )}
    </button>
  );
}

function useCountdownSeconds(targetMs: number | null): number {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!targetMs) {
      queueMicrotask(() => setSecondsLeft(0));
      return;
    }
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((targetMs - Date.now()) / 1000)));
    };
    update();
    const interval = setInterval(update, 400);
    return () => clearInterval(interval);
  }, [targetMs]);

  return secondsLeft;
}

function SharedCanvasPreview({
  imageData,
  onZoom,
}: {
  imageData: string | null;
  onZoom?: () => void;
}) {
  return (
    <div
      role={onZoom && imageData ? "button" : undefined}
      tabIndex={onZoom && imageData ? 0 : undefined}
      onClick={() => imageData && onZoom?.()}
      className={`h-full w-full flex items-center justify-center rounded-2xl border-2 border-[#8B5CF6]/40 bg-white overflow-hidden shadow-xl ${
        onZoom && imageData ? "cursor-zoom-in" : ""
      }`}
    >
      {imageData ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageData}
            alt="Shared collaborative drawing"
            className="h-full w-full object-contain bg-white"
          />
        </>
      ) : (
        <div className="p-6 text-center text-xs font-semibold text-slate-500">
          No strokes drawn yet.
        </div>
      )}
    </div>
  );
}

export function ImposterDrawingGame({ onExitGame }: ImposterDrawingGameProps) {
  const {
    room,
    playerId,
    isHost,
    sendServerAction,
    sendTransientChannel,
    subscribeServerChannel,
  } = useMultiplayer();

  const [view, setView] = useState<ImposterDrawingClientView | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [dismissedPhaseKey, setDismissedPhaseKey] = useState<string | null>(null);
  const [liveStream, setLiveStream] = useState<LiveStrokeBroadcast | null>(
    null
  );

  useEffect(() => {
    return subscribeServerChannel<ImposterDrawingClientView>(
      "impdraw:state",
      (nextView) => {
        setView(nextView);
        setActionError(null);
      },
      "impdraw:request_state"
    );
  }, [subscribeServerChannel]);

  useEffect(() => {
    return subscribeServerChannel<LiveStrokeBroadcast>(
      "impdraw:live_strokes",
      (msg) => {
        if (!msg || !Array.isArray(msg.strokes)) return;
        setLiveStream(msg);
      }
    );
  }, [subscribeServerChannel]);

  const secondsLeft = useCountdownSeconds(view?.phaseEndsAt ?? null);

  const handleLiveStrokesChange = useCallback(
    (strokes: DrawingStroke[]) => {
      sendTransientChannel("impdraw:live_strokes", { strokes });
    },
    [sendTransientChannel]
  );

  if (!room) {
    return null;
  }

  const dispatchAction = async (action: ImposterDrawingActionPayload) => {
    setActionError(null);
    setSubmitting(true);
    const res = await sendServerAction("impdraw:action", action);
    setSubmitting(false);
    if (!res?.ok && res?.error) {
      setActionError(res.error);
    }
    return res;
  };

  if (!view) {
    return (
      <div className="mx-auto my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#151D33] p-8 text-center space-y-3 shadow-2xl">
        <Loader2 className="h-7 w-7 animate-spin text-[#8B5CF6] mx-auto" />
        <p className="text-sm font-bold text-[#F8FAFC]">
          Syncing Imposter: Drawing Edition...
        </p>
      </div>
    );
  }

  const myPlayer = view.players.find((p) => p.id === playerId);
  const currentDrawer = view.players.find(
    (p) => p.id === view.currentDrawingPlayerId
  );
  const isMyDrawTurn =
    (view.phase === "ROUND_1" || view.phase === "ROUND_2") &&
    view.currentDrawingPlayerId === playerId;

  const activeLiveStrokes =
    liveStream &&
    liveStream.gameId === view.gameId &&
    liveStream.roundNumber === view.currentRound &&
    liveStream.playerId === view.currentDrawingPlayerId
      ? liveStream.strokes
      : [];

  const zoomModal =
    zoomOpen && view.currentCanvasImage ? (
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        onClick={() => setZoomOpen(false)}
      >
        <div
          className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#151D33] p-4 space-y-3 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-[#F8FAFC]">
              Shared Drawing Picture
            </p>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#0B1020] text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-white flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={view.currentCanvasImage}
              alt="Enlarged shared collaborative drawing"
              className="h-full w-full object-contain bg-white"
            />
          </div>
        </div>
      </div>
    ) : null;

  // Color-highlighted turn order strip (e.g., 1. lekha highlighted in Orange)
  const turnOrderStrip = (
    <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-0.5">
      {view.turnOrder.map((pid, idx) => {
        const p = view.players.find((pl) => pl.id === pid);
        if (!p) return null;
        const isCurrent = view.currentDrawingPlayerId === pid;
        const doneThisRound =
          view.currentRound === 1 ? p.hasDrawnRound1 : p.hasDrawnRound2;

        return (
          <div
            key={pid}
            style={{
              borderColor: isCurrent ? p.penColor : `${p.penColor}66`,
              backgroundColor: isCurrent ? `${p.penColor}28` : `${p.penColor}14`,
              color: p.penColor,
            }}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition-all"
          >
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: p.penColor }}
            />
            <span className="font-stats">{idx + 1}.</span>
            <span className="text-[#F8FAFC]">{p.name}</span>
            {doneThisRound && <CheckCircle2 className="h-3 w-3 shrink-0" />}
          </div>
        );
      })}
    </div>
  );

  // ==================== 1. WAITING FOR PLAYERS / INTRO ====================
  if (view.phase === "WAITING_FOR_PLAYERS") {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center w-full max-w-2xl mx-auto">
        <div className="rounded-2xl border border-white/10 bg-[#151D33] p-5 sm:p-7 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <RoomCodePill roomCode={room.roomCode} />
            <span className="text-xs font-semibold text-[#22D3EE]">
              {room.players.length} / 8 Players Connected
            </span>
          </div>

          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#A78BFA]">
              <Palette className="h-6 w-6" />
            </div>
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F8FAFC]">
              Imposter: Drawing Edition
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto">
              Need at least 3 players. Everyone gets a unique pen color and continues the same shared picture across 2 rounds while spotting the Imposter!
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1020] px-3 py-2 text-xs font-semibold text-[#F8FAFC]"
              >
                <span className="truncate">{p.name}</span>
                {p.isHost && <Crown className="h-3.5 w-3.5 text-[#22D3EE] shrink-0" />}
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={onExitGame}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#0B1020] px-4 text-xs font-semibold text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave Room</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 2. WORD DISTRIBUTION / SECRET ROLE SCREEN ====================
  if (view.phase === "WORD_DISTRIBUTION") {
    const isImposter = view.myRole === "imposter";
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center w-full max-w-xl mx-auto">
        <div className="rounded-2xl border border-white/10 bg-[#151D33] p-5 sm:p-7 space-y-5 shadow-2xl text-center">
          <div className="flex items-center justify-between gap-2">
            <RoomCodePill roomCode={room.roomCode} />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/40 bg-[#0B1020] px-3 py-1 text-xs font-bold text-[#22D3EE]">
              <Clock className="h-3.5 w-3.5" />
              <span>Round 1 in {secondsLeft}s</span>
            </span>
          </div>

          {view.waitingForNextMatch || view.isSpectator ? (
            <div className="rounded-2xl border border-[#22D3EE]/35 bg-[#0B1020] p-6 space-y-2">
              <p className="text-base font-bold text-[#22D3EE]">
                Match Starting — Watch This Round
              </p>
              <p className="text-xs text-[#94A3B8]">
                Secret roles have been distributed to the round participants.
              </p>
            </div>
          ) : isImposter ? (
            <div className="rounded-2xl border-2 border-rose-400/75 bg-gradient-to-br from-rose-600/90 to-red-800/90 p-6 sm:p-8 space-y-3 text-white shadow-xl">
              <ShieldAlert className="h-11 w-11 mx-auto text-rose-100" />
              <p className="text-xs font-bold uppercase tracking-widest text-rose-100">
                Your Secret Role
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-black">
                You are the Imposter!
              </h2>
              <p className="text-xs sm:text-sm text-rose-100/95 max-w-sm mx-auto leading-relaxed">
                You don&apos;t know the secret word. Try to blend in with the other players!
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {view.secretCategory && (
                  <span className="rounded-full border border-white/30 bg-black/25 px-3 py-1 text-xs font-bold">
                    Category Hint: {view.secretCategory}
                  </span>
                )}
                {myPlayer && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/30 px-3 py-1 text-xs font-bold">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: myPlayer.penColor }}
                    />
                    Pen Color: {myPlayer.penColorName}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-[#8B5CF6]/70 bg-gradient-to-br from-[#1B1440] via-[#151D33] to-[#0B1020] p-6 sm:p-8 space-y-3 shadow-xl">
              <Sparkles className="h-10 w-10 mx-auto text-[#22D3EE]" />
              <p className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
                Memorize Your Word · {view.secretCategory}
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-black text-[#F8FAFC]">
                Your word is{" "}
                <span className="text-[#22D3EE]">{view.secretWord}</span>.
              </h2>
              <p className="text-xs sm:text-sm text-[#94A3B8] max-w-sm mx-auto leading-relaxed">
                Remember this word — it hides once drawing begins! Add subtle lines to the shared picture in your assigned color.
              </p>
              {myPlayer && (
                <div className="pt-1 flex justify-center">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold"
                    style={{
                      borderColor: myPlayer.penColor,
                      backgroundColor: `${myPlayer.penColor}22`,
                      color: myPlayer.penColor,
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: myPlayer.penColor }}
                    />
                    <span>Your Pen Color: {myPlayer.penColorName}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          {isHost && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => dispatchAction({ type: "begin_round_1" })}
              className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] text-sm font-extrabold text-white shadow-lg hover:brightness-110 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Round 1 Now</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // ==================== 3. ROUND COMPLETION SCREENS (ROUND 1 / ROUND 2 COMPLETED) ====================
  if (
    view.phase === "ROUND_1_COMPLETED" ||
    view.phase === "ROUND_2_COMPLETED"
  ) {
    const isRound1Done = view.phase === "ROUND_1_COMPLETED";

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2.5 w-full max-w-4xl mx-auto">
        {zoomModal}
        <div className="shrink-0 rounded-2xl border border-[#8B5CF6]/45 bg-[#151D33] px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-xl">
          <div className="space-y-0.5">
            <h2 className="font-heading text-base sm:text-lg font-extrabold text-[#F8FAFC]">
              {isRound1Done
                ? "Round 1 Completed!"
                : "Round 2 Completed — Time to Vote!"}
            </h2>
            <p className="text-xs text-[#94A3B8]">
              {isRound1Done
                ? "Round 2 continues on this same shared drawing with the same player colors & order."
                : "Review everyone's colored strokes on the shared picture before voting."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <RoomCodePill roomCode={room.roomCode} />
            <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1020] px-2.5 py-1 text-xs font-bold text-[#22D3EE]">
              <Clock className="h-3.5 w-3.5" />
              <span>{secondsLeft}s</span>
            </span>
            {isHost && (
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  dispatchAction({
                    type: isRound1Done ? "begin_round_2" : "begin_voting",
                  })
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-3.5 text-xs font-extrabold text-white cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isRound1Done ? "Start Round 2" : "Start Voting"}</span>
              </button>
            )}
          </div>
        </div>

        {turnOrderStrip}

        <div className="flex-1 min-h-0">
          <SharedCanvasPreview
            imageData={view.currentCanvasImage}
            onZoom={() => setZoomOpen(true)}
          />
        </div>
      </div>
    );
  }

  // ==================== 4. VOTING & 5. RESULTS (FULL CANVAS + SLIDE-TO-LEFT DIALOG) ====================
  if (
    view.phase === "VOTING" ||
    ((view.phase === "RESULTS" || view.phase === "FINISHED") && view.results)
  ) {
    if (view.phase === "FINISHED" && view.results) {
      const res = view.results;
      return (
        <div className="flex-1 min-h-0 flex flex-col justify-center w-full max-w-lg mx-auto">
          <div className="rounded-2xl border border-[#8B5CF6]/45 bg-[#151D33] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="flex justify-center">
              <RoomCodePill roomCode={room.roomCode} />
            </div>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#A78BFA]">
              <Trophy className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-heading text-2xl font-black text-[#F8FAFC]">
                Match Finished
              </h2>
              <p className="text-sm font-bold text-[#22D3EE]">
                {res.headline}
              </p>
              <p className="text-xs text-[#94A3B8]">{res.summary}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4 grid grid-cols-2 gap-3 text-left">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  Secret Word
                </p>
                <p className="text-base font-black text-[#22D3EE]">
                  {res.secretWord}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  The Imposter Was
                </p>
                <p className="text-base font-black text-rose-400">
                  {res.imposterPlayerName}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {isHost && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => dispatchAction({ type: "play_again" })}
                  className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] text-sm font-extrabold text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitGame}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B1020] px-5 text-sm font-semibold text-[#F8FAFC] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    const isVoting = view.phase === "VOTING";
    const activeVoters = view.players.filter((p) => !p.disconnected);
    const hasVoted = Boolean(view.myVoteTargetId);
    const res = view.results;
    const panelPhaseKey = `${view.gameId}:${view.phase}`;
    const isPanelOpen = dismissedPhaseKey !== panelPhaseKey;
    const needsMyVote =
      isVoting &&
      Boolean(view.isParticipant && !view.waitingForNextMatch && !hasVoted);

    const dockToLeftSide = () => setDismissedPhaseKey(panelPhaseKey);
    const openFromLeftSide = () => setDismissedPhaseKey(null);

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2 w-full max-w-4xl mx-auto">
        {zoomModal}

        {/* Clean Uncongested Top Summary Strip */}
        <div
          className={`shrink-0 rounded-2xl border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg ${
            isVoting
              ? "border-[#8B5CF6]/45 bg-[#151D33]"
              : res?.crewWon
                ? "border-[#22D3EE]/55 bg-[#112437]"
                : "border-rose-500/50 bg-[#251226]"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isVoting ? (
              <Vote className="h-4 w-4 text-[#22D3EE] shrink-0" />
            ) : (
              <Trophy className="h-4 w-4 text-[#22D3EE] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="truncate text-xs sm:text-sm font-extrabold text-[#F8FAFC]">
                {isVoting
                  ? `Voting (${view.votedPlayerIds.length}/${activeVoters.length} voted)`
                  : `Imposter: ${res?.imposterPlayerName} · Word: ${res?.secretWord}`}
              </p>
              <p className="truncate text-[10px] sm:text-[11px] text-[#94A3B8]">
                {isVoting
                  ? "Inspect the shared canvas or open the Voting dialog."
                  : res?.headline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <RoomCodePill roomCode={room.roomCode} />
            {isVoting && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1020] px-2 py-1 font-stats text-xs font-bold text-[#22D3EE]">
                <Clock className="h-3.5 w-3.5" />
                <span>{secondsLeft}s</span>
              </span>
            )}
            {!isVoting && isHost && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => dispatchAction({ type: "play_again" })}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-3 text-xs font-extrabold text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Play Again</span>
              </button>
            )}
            <button
              type="button"
              onClick={openFromLeftSide}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#22D3EE]/45 bg-[#0B1020] px-2.5 text-xs font-bold text-[#22D3EE] hover:bg-[#1E2744] cursor-pointer"
            >
              <span>{isVoting ? "Open Vote" : "Results"}</span>
            </button>
          </div>
        </div>

        {/* Color-Coded Player Reference Strip */}
        {turnOrderStrip}

        {/* Full-Height Clean Shared Drawing (zero congestion behind dialog) */}
        <div className="flex-1 min-h-0">
          <SharedCanvasPreview
            imageData={view.currentCanvasImage}
            onZoom={() => setZoomOpen(true)}
          />
        </div>

        {/* Left Edge Side-Panel Pull-Tab (Mirror of Right-Edge Chat Tab) */}
        <AnimatePresence>
          {!isPanelOpen && (
            <motion.button
              key="impdraw-left-tab"
              type="button"
              initial={{ x: -56, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -56, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={openFromLeftSide}
              aria-label={isVoting ? "Open voting dialog" : "Open results dialog"}
              className={`fixed left-0 top-1/2 -translate-y-1/2 z-40 group flex flex-col items-center justify-center gap-1 rounded-r-[14px] border border-l-0 px-1.5 py-3 shadow-lg shadow-black/60 backdrop-blur-xl transition-colors hover:px-2.5 cursor-pointer ${
                isVoting
                  ? "border-[#8B5CF6]/55 bg-[#151D33]/92 text-[#A78BFA] hover:bg-[#1E2744]"
                  : "border-[#22D3EE]/50 bg-[#101B2B]/92 text-[#22D3EE] hover:bg-[#142638]"
              }`}
            >
              {needsMyVote && (
                <span className="absolute right-1 top-1.5 h-2 w-2 rounded-full bg-[#22D3EE] animate-pulse" />
              )}
              <ChevronRight className="h-3.5 w-3.5 text-[#A6B3C5] group-hover:text-white" />
              {isVoting ? (
                <Vote className="h-4 w-4" />
              ) : (
                <Trophy className="h-4 w-4" />
              )}
              <span className="text-[9px] font-extrabold uppercase tracking-wider [writing-mode:vertical-rl] rotate-180">
                {isVoting ? `Vote · ${secondsLeft}s` : "Results"}
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Voting / Results Dialog Box (slides smoothly left into side panel when docked) */}
        <AnimatePresence>
          {isPanelOpen && (
            <motion.div
              key="impdraw-dialog-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={dockToLeftSide}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
            >
              <motion.div
                key={panelPhaseKey}
                initial={{ opacity: 0, x: -280, scale: 0.92 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -280, scale: 0.92 }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md max-h-[85dvh] flex flex-col rounded-[22px] border border-white/15 bg-[#11182C] shadow-2xl shadow-black/80 overflow-hidden"
              >
                {isVoting ? (
                  <>
                    {/* Voting Dialog Header */}
                    <div className="shrink-0 border-b border-white/10 bg-[#151D33] px-4 py-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#A78BFA] border border-[#8B5CF6]/40">
                          <Vote className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-heading text-sm sm:text-base font-extrabold text-[#F8FAFC] truncate">
                            Vote for the Imposter
                          </h2>
                          <p className="text-[11px] text-[#94A3B8] truncate">
                            Match each pen color ({view.votedPlayerIds.length}/
                            {activeVoters.length} voted)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1020] px-2 py-1 font-stats text-xs font-bold text-[#22D3EE]">
                          <Clock className="h-3 w-3" />
                          <span>{secondsLeft}s</span>
                        </span>
                        <button
                          type="button"
                          onClick={dockToLeftSide}
                          title="Slide to left side panel to view canvas"
                          aria-label="Hide to left side panel"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-[#0B1020] px-2 text-[11px] font-bold text-[#A6B3C5] hover:text-white hover:border-[#22D3EE]/50 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          <span>Side</span>
                        </button>
                      </div>
                    </div>

                    {/* Voting Dialog Body */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
                      {actionError && (
                        <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs text-rose-300">
                          {actionError}
                        </div>
                      )}

                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#A78BFA]">
                        {!view.isParticipant || view.waitingForNextMatch
                          ? "Spectating Vote"
                          : hasVoted
                            ? "Vote Locked — Waiting for Others"
                            : "Tap a Player to Accuse"}
                      </p>

                      <div className="space-y-2">
                        {view.players.map((p) => {
                          const isSelf = p.id === playerId;
                          const picked = view.myVoteTargetId === p.id;
                          const disabled =
                            !view.isParticipant ||
                            view.waitingForNextMatch ||
                            hasVoted ||
                            isSelf ||
                            submitting;

                          return (
                            <button
                              key={p.id}
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                dispatchAction({
                                  type: "submit_vote",
                                  targetPlayerId: p.id,
                                })
                              }
                              style={{
                                borderColor: picked ? p.penColor : `${p.penColor}55`,
                                backgroundColor: picked ? `${p.penColor}26` : undefined,
                              }}
                              className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                                picked
                                  ? "text-[#F8FAFC]"
                                  : disabled
                                    ? "bg-[#0B1020]/70 text-[#94A3B8] cursor-not-allowed"
                                    : "bg-[#0B1020] text-[#F8FAFC] hover:bg-[#1E2744] cursor-pointer"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="h-3.5 w-3.5 rounded-full shrink-0"
                                  style={{ backgroundColor: p.penColor }}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold">
                                    {p.name}
                                    {isSelf ? " (You)" : ""}
                                  </p>
                                  <p className="text-[10px] text-[#94A3B8]">
                                    {p.penColorName} pen ·{" "}
                                    {p.hasVoted ? "Vote cast" : "Deciding..."}
                                  </p>
                                </div>
                              </div>
                              {picked ? (
                                <span className="rounded-full bg-[#22D3EE] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B1020] shrink-0">
                                  Voted
                                </span>
                              ) : !isSelf && view.isParticipant && !hasVoted ? (
                                <span className="text-xs font-bold text-[#A78BFA] shrink-0">
                                  Vote →
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Voting Dialog Footer */}
                    <div className="shrink-0 border-t border-white/10 bg-[#151D33]/80 px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8]">
                        Need to inspect the strokes?
                      </span>
                      <button
                        type="button"
                        onClick={dockToLeftSide}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/15 bg-[#0B1020] px-3 text-xs font-bold text-[#F8FAFC] hover:border-[#22D3EE]/50 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5 text-[#22D3EE]" />
                        <span>View Drawing</span>
                      </button>
                    </div>
                  </>
                ) : res ? (
                  <>
                    {/* Results Dialog Header */}
                    <div
                      className={`shrink-0 border-b border-white/10 px-4 py-3.5 flex items-start justify-between gap-2 ${
                        res.crewWon ? "bg-[#112437]" : "bg-[#251226]"
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-300">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Imposter: {res.imposterPlayerName}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-bold text-[#22D3EE]">
                            Word: {res.secretWord} ({res.secretCategory})
                          </span>
                        </div>
                        <h2 className="font-heading text-base sm:text-lg font-black text-[#F8FAFC]">
                          {res.headline}
                        </h2>
                        <p className="text-xs text-[#E2E8F0]">{res.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={dockToLeftSide}
                        title="Slide to left side panel to view final drawing"
                        aria-label="Hide results to left side panel"
                        className="shrink-0 inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-black/30 px-2 text-[11px] font-bold text-[#E2E8F0] hover:text-white cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Side</span>
                      </button>
                    </div>

                    {/* Results Vote Breakdown */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold uppercase tracking-wider text-[#A78BFA]">
                          Vote Breakdown ({res.totalVotesCast} votes)
                        </span>
                        <span className="text-[#94A3B8]">
                          Imposter votes: {res.imposterVotesReceived}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {res.breakdown.map((row) => (
                          <div
                            key={row.playerId}
                            className={`rounded-xl border p-2.5 space-y-1.5 ${
                              row.isImposter
                                ? "border-rose-500/60 bg-rose-950/35"
                                : row.isTopVoted
                                  ? "border-[#22D3EE]/50 bg-[#0B1020]"
                                  : "border-white/10 bg-[#0B1020]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: row.penColor }}
                                />
                                <span className="truncate font-bold text-[#F8FAFC]">
                                  {row.playerName}
                                </span>
                                {row.isImposter && (
                                  <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-300">
                                    IMPOSTER
                                  </span>
                                )}
                                {row.isTopVoted && (
                                  <span className="rounded bg-[#22D3EE]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#22D3EE]">
                                    {res.isTie ? "TIED TOP" : "MOST VOTED"}
                                  </span>
                                )}
                              </div>
                              <span className="font-stats font-bold text-[#F8FAFC] shrink-0">
                                {row.votesReceived} ({row.percentage}%)
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                style={{
                                  width: `${row.percentage}%`,
                                  backgroundColor: row.isImposter
                                    ? "#F43F5E"
                                    : row.penColor,
                                }}
                                className="h-full rounded-full transition-all"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Results Dialog Footer */}
                    <div className="shrink-0 border-t border-white/10 bg-[#151D33]/90 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={dockToLeftSide}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-[#0B1020] px-3 text-xs font-bold text-[#F8FAFC] hover:border-[#22D3EE]/50 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5 text-[#22D3EE]" />
                        <span>View Drawing</span>
                      </button>

                      <div className="flex items-center gap-2">
                        {isHost ? (
                          <>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => dispatchAction({ type: "play_again" })}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-3.5 text-xs font-extrabold text-white cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Play Again</span>
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => dispatchAction({ type: "finish_game" })}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-[#0B1020] px-3 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                            >
                              <span>Finish</span>
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#94A3B8]">
                            Waiting for host...
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ==================== 6. ACTIVE REAL-TIME DRAWING ROUND (ROUND_1 / ROUND_2) ====================
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 w-full max-w-4xl mx-auto">
      {/* Top Turn & Round Strip */}
      <div className="shrink-0 rounded-2xl border border-white/10 bg-[#151D33] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="violet">Round {view.currentRound} / 2</Badge>
          {isMyDrawTurn ? (
            <span
              style={{ backgroundColor: myPlayer?.penColor || "#22D3EE" }}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-extrabold text-white shadow"
            >
              <Brush className="h-3.5 w-3.5" />
              <span>Your Turn to Draw!</span>
            </span>
          ) : (
            <span
              style={{
                borderColor: currentDrawer?.penColor || "#8B5CF6",
                color: currentDrawer?.penColor || "#A78BFA",
              }}
              className="inline-flex items-center gap-1.5 rounded-full border bg-[#0B1020] px-3 py-0.5 text-xs font-extrabold"
            >
              <Users className="h-3.5 w-3.5" />
              <span>
                {currentDrawer?.name || "Player"} is drawing live...
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <RoomCodePill roomCode={room.roomCode} />
          <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1020] px-2.5 py-1 font-stats text-xs font-bold text-[#22D3EE]">
            <Clock className="h-3.5 w-3.5" />
            <span>{secondsLeft}s</span>
          </span>
        </div>
      </div>

      {actionError && (
        <div className="shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-1.5 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Color-Coded Turn Order Strip */}
      {turnOrderStrip}

      {/* Full-Width Single Shared Canvas (Active Drawer OR Real-Time Viewer) */}
      <div className="flex-1 min-h-0 flex flex-col">
        {isMyDrawTurn ? (
          <DrawingCanvas
            key={`${view.phase}-${view.currentRound}-${view.currentDrawingPlayerId}`}
            baseImageUrl={view.currentCanvasImage}
            assignedColor={myPlayer?.penColor || "#F97316"}
            assignedColorName={myPlayer?.penColorName || "Orange"}
            submitting={submitting}
            onLiveStrokesChange={handleLiveStrokesChange}
            onSubmit={(imageData) =>
              dispatchAction({ type: "submit_drawing", imageData })
            }
          />
        ) : (
          <div className="flex-1 min-h-0 flex flex-col gap-2">
            {view.waitingForNextMatch && (
              <div className="shrink-0 rounded-xl border border-[#22D3EE]/40 bg-[#151D33] px-3.5 py-2 text-xs font-semibold text-[#22D3EE]">
                Match in progress — watching live! You will join automatically on Play Again.
              </div>
            )}
            <DrawingCanvas
              key={`viewer-${view.phase}-${view.currentRound}-${view.currentDrawingPlayerId}`}
              readOnly
              baseImageUrl={view.currentCanvasImage}
              liveStrokes={activeLiveStrokes}
            />
          </div>
        )}
      </div>
    </div>
  );
}
