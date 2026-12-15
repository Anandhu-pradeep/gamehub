"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Gamepad2, Loader2, WifiOff, Users, UserPlus, Check, X } from "lucide-react";
import { Game } from "@/data/games";
import { TicTacGame } from "@/game/tic-tac/TicTacGame";
import { ReverseGame } from "@/game/reverse-game/ReverseGame";
import { ImposterGame } from "@/game/imposter/ImposterGame";
import { ImposterDrawingGame } from "@/game/imposter-drawing/ImposterDrawingGame";
import { FindThePersonGame } from "@/game/find-the-person/FindThePersonGame";
import { DonkeyMasterGame } from "@/game/donkey-master/DonkeyMasterGame";
import { PoliceAndRobberGame } from "@/game/police-and-robber/PoliceAndRobberGame";
import { BingoGame } from "@/game/bingo/BingoGame";
import { GridDuelGame } from "@/components/games/GridDuelGame";
import { PulseReflexGame } from "@/components/games/PulseReflexGame";
import { MultiplayerChatWidget } from "@/components/multiplayer/MultiplayerChatWidget";
import { ExitedPlayersBanner } from "@/components/multiplayer/ExitedPlayersBanner";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

interface PlayStageClientProps {
  game: Game;
  mode: "local" | "multiplayer";
  p1Name: string;
  p2Name: string;
}

export function PlayStageClient({
  game,
  mode,
  p1Name,
  p2Name,
}: PlayStageClientProps) {
  const router = useRouter();
  const { room, isHost, isRestoring, leaveRoom, respondToJoinRequest } = useMultiplayer();
  const [sessionNonce, setSessionNonce] = useState(0);
  const [manualReqOpen, setManualReqOpen] = useState(false);
  const [respondingReqId, setRespondingReqId] = useState<string | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);

  const effectiveMode: "local" | "multiplayer" =
    game.slug === "donkey-master" ||
    game.slug === "police-and-robber" ||
    game.slug === "bingo" ||
    game.slug === "imposter-drawing"
      ? "multiplayer"
      : mode;

  const pendingJoinRequests = room?.pendingJoinRequests ?? [];
  const showJoinRequestDialog =
    effectiveMode === "multiplayer" &&
    isHost &&
    pendingJoinRequests.length > 0 &&
    (Boolean(room?.isRoundBreak) || manualReqOpen);

  const needsRoomForMp =
    effectiveMode === "multiplayer" &&
    (game.slug === "bingo" ||
      game.slug === "imposter-drawing" ||
      game.slug === "police-and-robber" ||
      game.slug === "donkey-master" ||
      game.slug === "find-the-person" ||
      game.slug === "imposter" ||
      game.slug === "tic-tac");

  const isViewportLocked =
    game.slug === "bingo" ||
    game.slug === "imposter-drawing" ||
    game.slug === "find-the-person" ||
    game.slug === "donkey-master" ||
    game.slug === "police-and-robber" ||
    game.slug === "imposter";

  const handleExitGame = () => {
    if (room) {
      leaveRoom();
    }
    setSessionNonce((n) => n + 1);
    router.replace(`/games/${game.slug}`);
  };

  return (
    <div
      className={`${
        isViewportLocked
          ? "h-[100dvh] overflow-hidden"
          : "min-h-screen overflow-hidden"
      } flex flex-col bg-[#080D16] text-[#F4F7FA] relative`}
    >
      {/* Subtle ambient arena lighting */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-[640px] rounded-full bg-gradient-to-r from-[#00D6A0]/12 via-[#00C8D7]/10 to-[#246BFD]/14 blur-3xl" />

      {/* Minimal Arena Header */}
      <header className="relative z-10 shrink-0 border-b border-white/[0.08] bg-[#0D1523]/88 backdrop-blur-xl">
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 ${
            isViewportLocked ? "h-12 max-w-[1440px]" : "h-16 max-w-5xl"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#246BFD] via-[#00C8D7] to-[#00D6A0] text-[#080D16] shadow-md shadow-[#00D6A0]/15">
              <Gamepad2 className="h-4 w-4" />
            </span>
            <span className="font-heading text-base sm:text-lg font-extrabold tracking-tight text-[#F4F7FA] truncate">
              {game.title}
            </span>
            <span className="hidden sm:inline-flex rounded-full border border-[#00D6A0]/30 bg-[#00D6A0]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#00D6A0]">
              {effectiveMode === "multiplayer" ? "Multiplayer" : "Single Play"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {effectiveMode === "multiplayer" &&
              isHost &&
              pendingJoinRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setManualReqOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[#00D6A0]/50 bg-[#00D6A0]/15 px-3 text-xs font-bold text-[#00D6A0] hover:bg-[#00D6A0]/25 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{pendingJoinRequests.length} Join Req</span>
                </button>
              )}

            <button
              type="button"
              onClick={handleExitGame}
              className="inline-flex h-9 items-center gap-2 rounded-[12px] border border-[#FB7185]/40 bg-[#FB7185]/12 px-4 text-xs font-semibold text-[#FB7185] transition-colors hover:bg-[#FB7185]/22 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit Game</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Play Canvas */}
      <main
        className={`relative z-10 flex-1 flex ${
          isViewportLocked
            ? "min-h-0 flex-col overflow-hidden px-2.5 py-2 sm:px-4 sm:py-2.5"
            : "items-center justify-center px-4 py-8 sm:px-6"
        }`}
      >
        <div
          key={sessionNonce}
          className={`w-full ${
            isViewportLocked
              ? "flex-1 min-h-0 flex flex-col mx-auto max-w-[1440px]"
              : game.slug === "donkey-master" ||
                  game.slug === "police-and-robber" ||
                  game.slug === "bingo"
                ? "max-w-6xl"
                : "max-w-3xl"
          }`}
        >
          {effectiveMode === "multiplayer" && room && (
            <ExitedPlayersBanner exitedPlayers={room.exitedPlayers} />
          )}
          {needsRoomForMp && !room ? (
            <div className="mx-auto w-full max-w-md rounded-[22px] border border-white/10 bg-[#101B2B]/90 p-6 sm:p-8 text-center space-y-4 shadow-2xl backdrop-blur-xl">
              {isRestoring ? (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#00D6A0]">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
                      Reconnecting to Multiplayer Room...
                    </h2>
                    <p className="text-xs text-[#A6B3C5]">
                      Restoring your room session and active round state.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#FB7185]/40 bg-[#FB7185]/15 text-[#FB7185]">
                    <WifiOff className="h-6 w-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
                      Multiplayer Room Disconnected
                    </h2>
                    <p className="text-xs text-[#A6B3C5]">
                      No active multiplayer room was found for this session. Create or join a room to play {game.title} online.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => router.replace(`/games/${game.slug}`)}
                      className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-5 text-sm font-bold text-[#080D16] hover:brightness-110 cursor-pointer"
                    >
                      <Users className="h-4 w-4 shrink-0" />
                      <span>Create or Join Room</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExitGame}
                      className="w-full sm:w-auto shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-[12px] border border-white/10 bg-[#0D1523] px-5 text-sm font-semibold text-[#F4F7FA] hover:bg-[#142638] cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Exit</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : game.slug === "imposter-drawing" ? (
            <ImposterDrawingGame onExitGame={handleExitGame} />
          ) : game.slug === "bingo" ? (
            <BingoGame onExitGame={handleExitGame} />
          ) : game.slug === "police-and-robber" ? (
            <PoliceAndRobberGame onExitGame={handleExitGame} />
          ) : game.slug === "donkey-master" ? (
            <DonkeyMasterGame onExitGame={handleExitGame} />
          ) : game.slug === "find-the-person" ? (
            <FindThePersonGame mode={effectiveMode} onExitGame={handleExitGame} />
          ) : game.slug === "imposter" ? (
            <ImposterGame mode={effectiveMode} onExitGame={handleExitGame} />
          ) : game.slug === "reverse-game" ? (
            <ReverseGame />
          ) : game.slug === "tic-tac" ? (
            <TicTacGame
              mode={effectiveMode}
              p1Name={p1Name}
              p2Name={p2Name}
              onExitGame={handleExitGame}
            />
          ) : game.slug === "grid-duel-overdrive" ? (
            <GridDuelGame onOpenFriends={() => router.push("/friends")} />
          ) : game.slug === "pulse-reflex-arena" ? (
            <PulseReflexGame onOpenFriends={() => router.push("/friends")} />
          ) : (
            <div className="text-center space-y-3">
              <p className="font-heading text-lg font-bold text-[#F4F7FA]">
                {game.title} is not playable yet.
              </p>
              <button
                type="button"
                onClick={handleExitGame}
                className="rounded-[12px] bg-gradient-to-r from-[#00D6A0] to-[#00C8D7] px-4 py-2 text-xs font-bold text-[#080D16] cursor-pointer"
              >
                Back
              </button>
            </div>
          )}
        </div>
      </main>

      {effectiveMode === "multiplayer" && (
        <MultiplayerChatWidget hideBubbles={game.slug === "tic-tac"} />
      )}

      {/* Host End-of-Round Join Request Dialog (Enter / Cancel New Player) */}
      {showJoinRequestDialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[22px] border border-[#00D6A0]/45 bg-[#101B2B] p-5 sm:p-6 text-[#F4F7FA] shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#00D6A0]/45 bg-[#00D6A0]/15 text-[#00D6A0]">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-[#F4F7FA]">
                    New Player Request
                  </h2>
                  <p className="text-xs text-[#A6B3C5]">
                    Let waiting friend(s) enter Room {room?.roomCode} before the next round starts.
                  </p>
                </div>
              </div>
              {!room?.isRoundBreak && (
                <button
                  type="button"
                  aria-label="Close join requests"
                  onClick={() => setManualReqOpen(false)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#0D1523] text-[#A6B3C5] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {reqError && (
              <div className="rounded-[12px] border border-[#FB7185]/45 bg-[#FB7185]/12 px-3 py-2 text-xs text-[#FB7185]">
                {reqError}
              </div>
            )}

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {pendingJoinRequests.map((req) => {
                const busy = respondingReqId === req.requestId;
                return (
                  <div
                    key={req.requestId}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-white/10 bg-[#0D1523] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#F4F7FA]">
                        {req.name}
                      </p>
                      <p className="text-[11px] text-[#A6B3C5]">
                        Wants to join the next round
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={Boolean(respondingReqId)}
                        onClick={async () => {
                          setReqError(null);
                          setRespondingReqId(req.requestId);
                          const res = await respondToJoinRequest(req.requestId, false);
                          setRespondingReqId(null);
                          if (!res.ok && res.error) setReqError(res.error);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-[#FB7185]/45 bg-[#FB7185]/15 px-3 text-xs font-bold text-[#FB7185] hover:bg-[#FB7185]/25 disabled:opacity-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(respondingReqId)}
                        onClick={async () => {
                          setReqError(null);
                          setRespondingReqId(req.requestId);
                          const res = await respondToJoinRequest(req.requestId, true);
                          setRespondingReqId(null);
                          if (!res.ok && res.error) setReqError(res.error);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-gradient-to-r from-[#00D6A0] to-[#00C8D7] px-3.5 text-xs font-bold text-[#080D16] hover:brightness-110 disabled:opacity-50 cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>Enter</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
