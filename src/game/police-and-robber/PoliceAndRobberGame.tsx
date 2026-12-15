"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Crown,
  History,
  Loader2,
  LogOut,
  Medal,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import {
  PAR_ROLES,
  ParActionPayload,
  ParClientView,
  ParPlayerSummary,
} from "@/game/police-and-robber/types";
import {
  ParRoleRevealSurface,
  RoleIllustrationSvg,
} from "@/game/police-and-robber/RoleArtwork";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PoliceAndRobberGameProps {
  onExitGame: () => void;
}

export function PoliceAndRobberGame({ onExitGame }: PoliceAndRobberGameProps) {
  const {
    room,
    playerId,
    isHost,
    sendServerAction,
    subscribeServerChannel,
  } = useMultiplayer();

  const [view, setView] = useState<ParClientView | null>(null);
  const [peeking, setPeeking] = useState(false);
  const [suspectConfirm, setSuspectConfirm] = useState<ParPlayerSummary | null>(
    null
  );
  const [mobileModal, setMobileModal] = useState<"rounds" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (!room) return;
    return subscribeServerChannel<ParClientView>(
      "par:state",
      (nextView) => {
        setView(nextView);
        setActionError(null);
        if (nextView.phase !== "playing") {
          setPeeking(false);
          setSuspectConfirm(null);
          setMobileModal(null);
        }
      },
      "par:request_state"
    );
  }, [room, subscribeServerChannel]);

  useEffect(() => {
    if (!view || view.phase !== "round_result" || !view.autoAdvanceAt) {
      return;
    }
    const targetTs = view.autoAdvanceAt;
    const updateTick = () => {
      const rem = Math.max(0, Math.ceil((targetTs - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    queueMicrotask(updateTick);
    const interval = setInterval(updateTick, 400);
    return () => clearInterval(interval);
  }, [view]);

  if (!room) return null;

  const dispatchAction = async (action: ParActionPayload) => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    const res = await sendServerAction("par:action", action);
    setSubmitting(false);
    if (!res?.ok && res?.error) {
      setActionError(res.error);
    }
  };

  if (!view) {
    return (
      <div className="mx-auto my-auto w-full max-w-md rounded-2xl border border-[#1E334D] bg-[#101B2B] p-8 text-center space-y-3 shadow-2xl">
        <Loader2 className="h-7 w-7 animate-spin text-[#00D6A0] mx-auto" />
        <p className="text-sm font-semibold text-[#F4F7FA]">
          Assigning Police &amp; Robber roles...
        </p>
      </div>
    );
  }

  if (view.phase === "waiting_players") {
    return (
      <div className="mx-auto my-auto w-full max-w-lg rounded-2xl border border-[#1E334D] bg-[#101B2B] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <Badge variant="green">
          Room {room.roomCode} · {room.players.length} / 8 Players
        </Badge>
        <div className="space-y-1.5">
          <h2 className="text-xl font-black text-[#F4F7FA]">
            Waiting for Players (Min 3)
          </h2>
          <p className="text-xs sm:text-sm text-[#A6B3C5]">
            Police and Robber requires 3 to 8 players. Share code{" "}
            <span className="font-mono font-bold text-[#F4F7FA]">
              {room.roomCode}
            </span>{" "}
            — Round 1 begins automatically when 3 players are present.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {room.players.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E334D] bg-[#0D1523] px-3 py-1.5 text-xs font-semibold text-[#F4F7FA]"
            >
              <span className="h-2 w-2 rounded-full bg-[#00D6A0]" />
              <span>{p.name}</span>
              {p.isHost && <Crown className="h-3 w-3 text-[#00D6A0]" />}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const amPolice =
    Boolean(playerId) &&
    view.isParticipant &&
    view.policePlayerId === playerId;
  const policePlayer = view.players.find((p) => p.id === view.policePlayerId);
  const myPlayer = view.players.find((p) => p.id === playerId);
  const suspects = view.players.filter(
    (p) => !p.disconnected && p.id !== view.policePlayerId
  );

  // ==================== FINAL LEADERBOARD (NON-SCROLLABLE 100DVH) ====================
  if (view.phase === "game_over") {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2.5 w-full max-w-6xl mx-auto">
        {/* Compact Final Header */}
        <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3.5 py-2.5 sm:px-5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-500/15 text-amber-300">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#F4F7FA]">
                Final Leaderboard
              </h2>
              <p className="text-[11px] text-[#A6B3C5]">
                {view.roundHistory.length} round
                {view.roundHistory.length === 1 ? "" : "s"} completed
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {view.roundHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileModal("rounds")}
                className="lg:hidden inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1E334D] bg-[#0D1523] px-3 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                <span>Rounds ({view.roundHistory.length})</span>
              </button>
            )}
            {isHost && (
              <button
                type="button"
                onClick={() => dispatchAction({ type: "new_game" })}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3.5 text-xs font-bold text-[#080D16] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Play Again</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExitGame}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1E334D] bg-[#0D1523] px-3 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Non-Scrollable Leaderboard Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          {/* Complete Ranked Players Grid (Fits all 3-8 Players Without Page Scroll) */}
          <div className="lg:col-span-7 min-h-0 rounded-2xl border border-[#1E334D] bg-[#101B2B] p-3 sm:p-4 flex flex-col gap-2">
            <div className="shrink-0 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#A6B3C5]">
              <span>Standings (All {view.players.length} Players)</span>
              <span>Total Score</span>
            </div>
            <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 content-start">
              {view.players.map((p) => {
                const isTop3 = p.rank <= 3;
                const rankBadge =
                  p.rank === 1
                    ? "bg-amber-400/20 text-amber-300 border-amber-400/50"
                    : p.rank === 2
                      ? "bg-slate-300/20 text-slate-200 border-slate-300/40"
                      : p.rank === 3
                        ? "bg-orange-500/20 text-orange-300 border-orange-400/40"
                        : "bg-[#101B2B] text-[#A6B3C5] border-[#1E334D]";
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                      isTop3
                        ? "border-[#00D6A0]/40 bg-[#121E2E]/60"
                        : "border-[#1E334D] bg-[#0D1523]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-black shrink-0 ${rankBadge}`}
                      >
                        {p.rank <= 3 && <Medal className="h-3 w-3" />}
                        #{p.rank}
                      </span>
                      <span className="truncate font-bold text-[#F4F7FA]">
                        {p.name}
                        {p.id === playerId ? " (You)" : ""}
                      </span>
                      {p.isHost && (
                        <Crown className="h-3 w-3 text-[#00D6A0] shrink-0" />
                      )}
                    </div>
                    <span className="font-mono font-black text-[#00D6A0] shrink-0">
                      {p.totalScore}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Round-by-Round Breakdown (Internally Scrollable Only Inside Card) */}
          <div className="hidden lg:flex lg:col-span-5 min-h-0 flex-col rounded-2xl border border-[#1E334D] bg-[#101B2B] p-4 gap-2.5">
            <h3 className="shrink-0 text-xs font-bold uppercase tracking-wider text-[#70F0C4]">
              Round-by-Round Breakdown
            </h3>
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {view.roundHistory.map((rnd) => (
                <div
                  key={rnd.roundNumber}
                  className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#F4F7FA]">
                      Round {rnd.roundNumber}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        rnd.policeCorrect
                          ? "bg-[#00D6A0]/20 text-[#00D6A0]"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {rnd.policeCorrect
                        ? `${rnd.policePlayerName} caught ${rnd.robberPlayerName}`
                        : `${rnd.robberPlayerName} escaped`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {rnd.outcomes.map((o) => (
                      <span
                        key={o.playerId}
                        className="rounded border border-[#1E334D] bg-[#101B2B] px-1.5 py-0.5 text-[10px] text-[#A6B3C5]"
                      >
                        {o.playerName}:{" "}
                        <strong className="text-[#00D6A0]">
                          +{o.roundScore}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Round Breakdown Modal */}
        <Dialog
          open={mobileModal === "rounds"}
          onOpenChange={(open) => {
            if (!open) setMobileModal(null);
          }}
        >
          <DialogContent className="max-w-md border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-4 max-h-[75vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="text-base font-black">
                Round-by-Round Breakdown
              </DialogTitle>
              <DialogDescription className="text-xs text-[#A6B3C5]">
                Individual role points across each round.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {view.roundHistory.map((rnd) => (
                <div
                  key={rnd.roundNumber}
                  className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">Round {rnd.roundNumber}</span>
                    <span className={rnd.policeCorrect ? "text-[#00D6A0]" : "text-rose-300"}>
                      {rnd.policeCorrect
                        ? `${rnd.policePlayerName} caught ${rnd.robberPlayerName}`
                        : `${rnd.robberPlayerName} escaped`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {rnd.outcomes.map((o) => (
                      <span
                        key={o.playerId}
                        className="rounded border border-[#1E334D] bg-[#101B2B] px-1.5 py-0.5 text-[10px]"
                      >
                        {o.playerName} ({PAR_ROLES[o.role].label}): +{o.roundScore}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ==================== ROUND RESULT SCREEN (NON-SCROLLABLE 100DVH) ====================
  if (view.phase === "round_result" && view.latestRoundResult) {
    const res = view.latestRoundResult;
    const gridRowsClass =
      res.outcomes.length <= 4
        ? "grid-cols-2 grid-rows-2 sm:grid-cols-4 sm:grid-rows-1"
        : res.outcomes.length <= 6
          ? "grid-cols-2 grid-rows-3 sm:grid-cols-3 sm:grid-rows-2"
          : "grid-cols-2 grid-rows-4 sm:grid-cols-4 sm:grid-rows-2";

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2 w-full max-w-6xl mx-auto">
        {/* Compact Outcome Banner */}
        <motion.div
          initial={{ scale: 0.97, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`shrink-0 rounded-xl border px-3.5 py-2.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xl ${
            res.policeCorrect
              ? "border-[#00D6A0]/50 bg-[#10261F]"
              : "border-rose-500/50 bg-[#27101B]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {res.policeCorrect ? (
              <CheckCircle2 className="h-5 w-5 text-[#00D6A0] shrink-0" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm sm:text-base font-black text-[#F4F7FA] leading-snug break-words">
                {res.policeCorrect
                  ? `Round ${res.roundNumber}: ${res.policePlayerName} Caught ${res.robberPlayerName}!`
                  : `Round ${res.roundNumber}: ${res.robberPlayerName} Escaped!`}
              </p>
              <p className="text-[11px] sm:text-xs text-[#A6B3C5] leading-snug break-words">
                {res.policeCorrect
                  ? "Police +500 · Robber 0"
                  : `${res.policePlayerName} guessed ${res.guessedPlayerName} · Robber +500 · Police 0`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-[#F4F7FA]">
              <Timer className="h-3 w-3 text-[#70F0C4]" />
              <span>
                {view.autoAdvanceAt === null ? "Paused" : `${secondsLeft}s`}
              </span>
            </span>
            {isHost && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => dispatchAction({ type: "next_round" })}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#00D6A0] px-3 text-xs font-bold text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Next</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => dispatchAction({ type: "stop_game" })}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-600/20 px-3 text-xs font-bold text-rose-200 hover:bg-rose-600/35 cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop</span>
                </button>
              </>
            )}
          </div>
        </motion.div>

        {/* Non-Scrollable Revealed Role Grid */}
        <div className={`flex-1 min-h-0 grid gap-2 ${gridRowsClass}`}>
          {res.outcomes.map((o) => {
            const meta = PAR_ROLES[o.role];
            return (
              <motion.div
                key={o.playerId}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`h-full min-h-0 flex flex-col justify-between rounded-xl border-2 bg-gradient-to-b p-2 sm:p-3 text-center shadow-lg ${meta.cardBg} ${meta.borderColor}`}
              >
                <div className="shrink-0 rounded-md border border-[#C29B61] bg-gradient-to-b from-[#FCECC7] to-[#E6C687] px-2 py-0.5">
                  <p className={`text-[11px] sm:text-xs font-black ${meta.ribbonText}`}>
                    {meta.label}
                  </p>
                </div>
                <div className="flex-1 min-h-0 flex items-center justify-center py-0.5">
                  <RoleIllustrationSvg
                    role={o.role}
                    className="h-full w-full max-h-20 sm:max-h-24"
                  />
                </div>
                <div className="shrink-0 rounded-lg bg-black/50 px-2 py-1 space-y-0.5">
                  <p className="truncate text-[11px] font-bold text-[#F4F7FA] leading-tight">
                    {o.playerName}
                    {o.playerId === playerId ? " (You)" : ""}
                  </p>
                  <p className="text-[10px] font-black text-[#00D6A0] leading-tight">
                    +{o.roundScore} · Total {o.totalScore}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== ACTIVE ROUND (NON-SCROLLABLE 100DVH MOBILE + PC) ====================
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 w-full max-w-6xl mx-auto">
      {/* Compact Top Status & Host Controls */}
      <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3 py-1.5 sm:px-4 sm:py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Badge variant="violet">Room {room.roomCode}</Badge>
          <Badge variant="green">Round {view.roundNumber}</Badge>
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
            <BadgeCheck className="h-3 w-3 shrink-0" />
            <span>
              {amPolice
                ? "You are Police — Catch the Robber!"
                : `${policePlayer?.name || "Police"} is investigating`}
            </span>
          </span>
        </div>

        {isHost && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => dispatchAction({ type: "stop_game" })}
            className="hidden sm:inline-flex h-7 items-center gap-1.5 rounded-lg border border-rose-500/45 bg-rose-600/20 px-3 text-[11px] font-bold text-rose-200 hover:bg-rose-600/35 cursor-pointer"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop Game</span>
          </button>
        )}
      </div>

      {actionError && (
        <div className="shrink-0 rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-1.5 text-xs text-[#FB7185] flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Main Content Split (Fits Cleanly Inside 100dvh) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        {/* Left: Personal 3D Flip Role Card */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          {view.waitingForNextRound ? (
            <div className="rounded-2xl border border-[#00D6A0]/45 bg-[#101B2B] p-6 text-center space-y-2 shadow-xl">
              <p className="text-sm font-extrabold text-[#00D6A0]">
                Joined Room — Next Round Ready!
              </p>
              <p className="text-xs text-[#A6B3C5] leading-relaxed">
                Round {view.roundNumber} is already finishing. You will receive your secret role automatically when the next round starts!
              </p>
            </div>
          ) : view.isParticipant && view.myRole ? (
            <ParRoleRevealSurface
              flipped={peeking}
              onFlipChange={setPeeking}
              role={view.myRole}
              playerName={myPlayer?.name || "You"}
              roundNumber={view.roundNumber}
            />
          ) : (
            <div className="rounded-2xl border border-[#1E334D] bg-[#101B2B] p-6 text-center text-xs text-[#A6B3C5]">
              Spectator View — Secret player roles remain hidden until round end.
            </div>
          )}
        </div>

        {/* Right: Suspects This Round */}
        <div className="lg:col-span-7 min-h-0 flex flex-col justify-center">
          {/* Suspect Selection Panel */}
          <div className="rounded-2xl border border-[#1E334D] bg-[#101B2B] p-3.5 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#00D6A0]" />
                <h3 className="text-xs sm:text-sm font-bold text-[#F4F7FA]">
                  {amPolice
                    ? "Tap a Suspect to Accuse (1 Final Guess)"
                    : "Suspects This Round"}
                </h3>
              </div>
              <span className="text-[11px] text-[#A6B3C5]">
                {suspects.length} suspects
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {suspects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!amPolice || submitting}
                  onClick={() => setSuspectConfirm(p)}
                  className={`flex flex-col items-start justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                    amPolice
                      ? "border-[#1E334D] bg-[#0D1523] hover:border-rose-400 hover:bg-[#121E2E] cursor-pointer"
                      : "border-[#1E334D]/80 bg-[#0D1523]/80 cursor-default"
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className="truncate text-xs sm:text-sm font-bold text-[#F4F7FA]">
                      {p.name}
                    </span>
                    {p.isHost && (
                      <Crown className="h-3 w-3 text-[#00D6A0] shrink-0" />
                    )}
                  </div>
                  <span className="mt-1 text-[10px] font-semibold text-[#A6B3C5]">
                    {amPolice ? "Accuse →" : "Hidden"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Host Stop Game Bar */}
      {isHost && (
        <div className="lg:hidden shrink-0 flex items-center">
          <button
            type="button"
            disabled={submitting}
            onClick={() => dispatchAction({ type: "stop_game" })}
            className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-600/20 px-3.5 text-xs font-bold text-rose-200 cursor-pointer"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop Game</span>
          </button>
        </div>
      )}

      {/* Guess Confirmation Dialog (Police Only) */}
      <Dialog
        open={Boolean(suspectConfirm)}
        onOpenChange={(open) => {
          if (!open) setSuspectConfirm(null);
        }}
      >
        <DialogContent className="max-w-sm border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
            <BadgeCheck className="h-6 w-6" />
          </div>
          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <DialogTitle className="text-xl font-black text-center">
              Confirm Arrest
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-[#A6B3C5]">
              Are you sure{" "}
              <strong className="text-[#F4F7FA]">{suspectConfirm?.name}</strong>{" "}
              is the Robber? Only 1 guess is allowed this round.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setSuspectConfirm(null)}
              className="flex-1 h-10 rounded-lg border border-[#1E334D] bg-[#0D1523] text-xs font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!suspectConfirm || submitting}
              onClick={async () => {
                if (!suspectConfirm) return;
                const targetId = suspectConfirm.id;
                setSuspectConfirm(null);
                await dispatchAction({
                  type: "submit_guess",
                  suspectPlayerId: targetId,
                });
              }}
              className="flex-1 h-10 rounded-lg bg-rose-600 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
            >
              Confirm Final Guess
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
