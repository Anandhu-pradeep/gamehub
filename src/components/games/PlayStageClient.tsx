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
  const { room, isRestoring, leaveRoom } = useMultiplayer();
  const [sessionNonce, setSessionNonce] = useState(0);

  const effectiveMode: "local" | "multiplayer" =
    game.slug === "donkey-master" ||
    game.slug === "police-and-robber" ||
    game.slug === "bingo"
      ? "multiplayer"
      : mode;

  const needsRoomForMp =
    effectiveMode === "multiplayer" &&
    (game.slug === "bingo" ||
      game.slug === "police-and-robber" ||
      game.slug === "donkey-master" ||
      game.slug === "find-the-person" ||
      game.slug === "imposter" ||
      game.slug === "tic-tac");

  const isViewportLocked =
    game.slug === "bingo" ||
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

          <button
            type="button"
            onClick={handleExitGame}
            className="inline-flex h-9 items-center gap-2 rounded-[12px] border border-[#FB7185]/40 bg-[#FB7185]/12 px-4 text-xs font-semibold text-[#FB7185] transition-colors hover:bg-[#FB7185]/22 cursor-pointer"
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
    </div>
  );
}
