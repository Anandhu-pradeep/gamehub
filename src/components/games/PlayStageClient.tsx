"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Gamepad2, Loader2, WifiOff, Users } from "lucide-react";
import { Game } from "@/data/games";
import { TicTacGame } from "@/game/tic-tac/TicTacGame";
import { ReverseGame } from "@/game/reverse-game/ReverseGame";
import { ImposterGame } from "@/game/imposter/ImposterGame";
import { FindThePersonGame } from "@/game/find-the-person/FindThePersonGame";
import { DonkeyMasterGame } from "@/game/donkey-master/DonkeyMasterGame";
import { PoliceAndRobberGame } from "@/game/police-and-robber/PoliceAndRobberGame";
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
  const { room, isRestoring, leaveRoom } = useMultiplayer();
  const [sessionNonce, setSessionNonce] = useState(0);

  const effectiveMode: "local" | "multiplayer" =
    game.slug === "donkey-master" || game.slug === "police-and-robber"
      ? "multiplayer"
      : mode;

  const needsRoomForMp =
    effectiveMode === "multiplayer" &&
    (game.slug === "police-and-robber" ||
      game.slug === "donkey-master" ||
      game.slug === "find-the-person" ||
      game.slug === "imposter" ||
      game.slug === "tic-tac");

  const isViewportLocked =
    game.slug === "find-the-person" ||
    game.slug === "donkey-master" ||
    game.slug === "police-and-robber";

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
      } flex flex-col bg-[#0B0718] text-[#F5F0FF] relative`}
    >
      {/* Subtle ambient arena lighting */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-[640px] rounded-full bg-[#A855F7]/12 blur-3xl" />

      {/* Minimal Arena Header */}
      <header className="relative z-10 shrink-0 border-b border-[#302442] bg-[#110D20]/85 backdrop-blur-xl">
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 ${
            isViewportLocked ? "h-12 max-w-[1440px]" : "h-16 max-w-5xl"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#A855F7] to-[#8B5CF6] text-white shadow-md shadow-[#A855F7]/20">
              <Gamepad2 className="h-4 w-4" />
            </span>
            <span className="text-base sm:text-lg font-black tracking-tight text-[#F5F0FF] truncate">
              {game.title}
            </span>
            <span className="hidden sm:inline-flex rounded-full border border-[#302442] bg-[#17102B] px-2.5 py-0.5 text-[11px] font-semibold text-[#C4A7FF]">
              {effectiveMode === "multiplayer" ? "Multiplayer" : "Single Play"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleExitGame}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#F16B80]/40 bg-[#F16B80]/15 px-4 text-xs font-semibold text-[#F16B80] transition-colors hover:bg-[#F16B80]/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit Game</span>
          </button>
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
              : game.slug === "donkey-master" || game.slug === "police-and-robber"
                ? "max-w-6xl"
                : "max-w-3xl"
          }`}
        >
          {effectiveMode === "multiplayer" && room && (
            <ExitedPlayersBanner exitedPlayers={room.exitedPlayers} />
          )}
          {needsRoomForMp && !room ? (
            <div className="mx-auto w-full max-w-md rounded-2xl border border-[#302442] bg-[#17102B] p-6 sm:p-8 text-center space-y-4 shadow-2xl">
              {isRestoring ? (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#A855F7]/40 bg-[#A855F7]/15 text-[#C4A7FF]">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-[#F5F0FF]">
                      Reconnecting to Multiplayer Room...
                    </h2>
                    <p className="text-xs text-[#A69BBE]">
                      Restoring your room session and active round state.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#F16B80]/40 bg-[#F16B80]/15 text-[#F16B80]">
                    <WifiOff className="h-6 w-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-[#F5F0FF]">
                      Multiplayer Room Disconnected
                    </h2>
                    <p className="text-xs text-[#A69BBE]">
                      No active multiplayer room was found for this session. Create or join a room to play {game.title} online.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => router.replace(`/games/${game.slug}`)}
                      className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#8B5CF6] px-4 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Create or Join Room</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExitGame}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#302442] bg-[#110D20] px-4 text-xs font-semibold text-[#F5F0FF] hover:bg-[#21183A] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Exit</span>
                    </button>
                  </div>
                </>
              )}
            </div>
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
              <p className="text-lg font-bold text-[#F5F0FF]">
                {game.title} is not playable yet.
              </p>
              <button
                type="button"
                onClick={handleExitGame}
                className="rounded-lg bg-[#A855F7] px-4 py-2 text-xs font-semibold text-white"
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
    </div>
  );
}
