"use client";

import React, { useState } from "react";
import {
  Users,
  PlusCircle,
  LogIn,
  Copy,
  Check,
  Crown,
  Play,
  LogOut,
  Gamepad2,
  AlertCircle,
  Loader2,
  UserPlus,
} from "lucide-react";
import { Game } from "@/data/games";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MultiplayerChatWidget } from "@/components/multiplayer/MultiplayerChatWidget";
import { ExitedPlayersBanner } from "@/components/multiplayer/ExitedPlayersBanner";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

export function FriendsClient({ initialGames }: { initialGames: Game[] }) {
  const { visitorName, previousSavedName } = useVisitor();
  const {
    isConnected,
    room,
    playerId,
    isHost,
    error: socketError,
    createRoom,
    joinRoom,
    leaveRoom,
    toggleReady,
    selectGame,
    startGame,
  } = useMultiplayer();

  const compatibleGames = initialGames.filter(
    (g) => g.multiplayerSupport && g.gameType === "internal"
  );

  const [createName, setCreateName] = useState(
    () => visitorName || previousSavedName || ""
  );
  const [joinName, setJoinName] = useState(
    () => visitorName || previousSavedName || ""
  );
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [selectedSlug, setSelectedSlug] = useState(
    compatibleGames[0]?.slug || "tic-tac"
  );
  const [localError, setLocalError] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);

  const effectiveSlug = compatibleGames.some((g) => g.slug === selectedSlug)
    ? selectedSlug
    : compatibleGames[0]?.slug || "tic-tac";

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    const name = (createName || visitorName || previousSavedName).trim();
    if (!name) {
      setLocalError("Enter your display name to create a room.");
      return;
    }
    setCreating(true);
    try {
      await createRoom(name, effectiveSlug);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not create room.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    const code = roomCodeInput.trim();
    if (!/^\d{6}$/.test(code)) {
      setLocalError("Enter a valid 6-digit numeric room code.");
      return;
    }
    const name = (joinName || visitorName || previousSavedName).trim();
    if (!name) {
      setLocalError("Enter your display name before joining.");
      return;
    }
    setJoining(true);
    try {
      await joinRoom(code, name);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not join room.");
    } finally {
      setJoining(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const errText = localError || socketError;
  const activeGame = compatibleGames.find(
    (g) => g.slug === (room?.selectedGameSlug || effectiveSlug)
  );

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        {/* Heading */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C4A7FF]">
            <Users className="h-3.5 w-3.5 text-[#A855F7]" />
            <span>Private Socket.IO Rooms</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#F5F0FF]">
            Play With Friends
          </h1>
          <p className="text-sm text-[#A69BBE]">
            Create a private room with a 6-digit code or join a friend. Each room supports up to 6 players including the host.
          </p>
        </div>

        {errText && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#F16B80]/40 bg-[#F16B80]/10 px-4 py-3 text-xs sm:text-sm text-[#F16B80]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errText}</span>
          </div>
        )}

        {!room ? (
          /* Two Large Create / Join Room Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Room Card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#302442] bg-gradient-to-b from-[#21183A]/70 to-[#17102B] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A855F7]/20 border border-[#A855F7]/40 text-[#C4A7FF]">
                    <PlusCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#F5F0FF]">
                      Create Room
                    </h2>
                    <p className="text-xs text-[#A69BBE]">
                      Host a private 6-player lobby
                    </p>
                  </div>
                </div>

                {/* Waiting-Room Preview */}
                <div className="rounded-xl border border-[#302442] bg-[#0B0718]/80 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#716783]">
                    <span>Room Preview</span>
                    <span className="text-[#C4A7FF] font-mono">6-Digit Code</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`rounded-md border px-2 py-1.5 text-[10px] font-medium ${
                          idx === 0
                            ? "border-[#A855F7]/40 bg-[#A855F7]/15 text-[#F5F0FF]"
                            : "border-[#302442]/70 bg-[#110D20] text-[#716783]"
                        }`}
                      >
                        {idx === 0 ? "Slot 1 · Host" : `Slot ${idx + 1}`}
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleCreate} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#A69BBE]">
                      Host Display Name
                    </label>
                    <Input
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      maxLength={24}
                      placeholder={visitorName || previousSavedName || "Enter your name"}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#A69BBE]">
                      Select Compatible Game
                    </label>
                    <select
                      value={effectiveSlug}
                      onChange={(e) => setSelectedSlug(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-[#302442] bg-[#0B0718] px-3 text-sm text-[#F5F0FF] focus:border-[#A855F7] focus:outline-none"
                    >
                      {compatibleGames.map((g) => (
                        <option key={g.id} value={g.slug}>
                          {g.title} ({g.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button type="submit" size="lg" className="w-full" disabled={creating}>
                    {creating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PlusCircle className="h-4 w-4" />
                    )}
                    <span>Create Private Room</span>
                  </Button>
                </form>
              </div>
            </div>

            {/* Join Room Card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#302442] bg-[#17102B] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#35C98A]/15 border border-[#35C98A]/40 text-[#35C98A]">
                    <LogIn className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#F5F0FF]">Join Room</h2>
                    <p className="text-xs text-[#A69BBE]">
                      Enter a friend&apos;s 6-digit invite code
                    </p>
                  </div>
                </div>

                <form onSubmit={handleJoin} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#A69BBE]">
                      6-Digit Room Code
                    </label>
                    <Input
                      value={roomCodeInput}
                      onChange={(e) =>
                        setRoomCodeInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="482910"
                      className="h-14 text-center font-mono text-2xl font-bold tracking-[0.3em]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#A69BBE]">
                      Your Display Name
                    </label>
                    <Input
                      value={joinName}
                      onChange={(e) => setJoinName(e.target.value)}
                      maxLength={24}
                      placeholder={visitorName || previousSavedName || "Enter your name"}
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="success"
                    size="lg"
                    className="w-full"
                    disabled={joining}
                  >
                    {joining ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    <span>Join Room</span>
                  </Button>
                </form>
              </div>

              <p className="text-xs text-[#716783] border-t border-[#302442] pt-4">
                Rooms automatically expire after 30 minutes of inactivity. If the host disconnects, leadership transfers to the next connected player.
              </p>
            </div>
          </div>
        ) : (
          /* Dedicated Multiplayer Room Lobby */
          <div className="rounded-2xl border border-[#302442] bg-[#17102B] p-6 sm:p-8 space-y-6">
            {/* Prominent Room Code Banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-[#302442] bg-gradient-to-r from-[#21183A] to-[#110D20] p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A69BBE]">
                    Room Code
                  </span>
                  <Badge variant={isConnected ? "green" : "muted"}>
                    {isConnected ? "Connected" : "Reconnecting"}
                  </Badge>
                  <Badge variant="violet">
                    {room.status === "playing" ? "In Match" : "Waiting for Players"}
                  </Badge>
                </div>
                <p className="font-mono text-3xl sm:text-4xl font-black tracking-[0.25em] text-[#F5F0FF]">
                  {room.roomCode}
                </p>
              </div>

              <Button variant="secondary" onClick={handleCopyCode} className="gap-2">
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#35C98A]" />
                    <span className="text-[#35C98A]">Code Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Code</span>
                  </>
                )}
              </Button>
            </div>

            {/* Game Selection Area */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#A69BBE]">
                Selected Multiplayer Game
              </label>
              {isHost ? (
                <select
                  value={room.selectedGameSlug || effectiveSlug}
                  onChange={(e) => selectGame(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-[#302442] bg-[#0B0718] px-3.5 text-sm font-medium text-[#F5F0FF] focus:border-[#A855F7] focus:outline-none"
                >
                  {compatibleGames.map((g) => (
                    <option key={g.id} value={g.slug}>
                      {g.title} — {g.category}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center gap-3 rounded-lg border border-[#302442] bg-[#0B0718] px-4 py-3 text-sm font-semibold text-[#F5F0FF]">
                  <Gamepad2 className="h-4 w-4 text-[#A855F7]" />
                  <span>{activeGame?.title || room.selectedGameSlug}</span>
                </div>
              )}
            </div>

            {/* 6 Player Slots */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F5F0FF]">
                  Player Slots ({room.players.length} / {room.maxPlayers})
                </h2>
                {room.players.length < 2 && (
                  <span className="text-xs text-[#C4A7FF]">
                    Share the 6-digit code to invite friends
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Array.from({ length: room.maxPlayers }).map((_, idx) => {
                  const player = room.players[idx];
                  if (!player) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="flex items-center gap-3 rounded-xl border border-dashed border-[#302442] bg-[#110D20]/60 px-4 py-3.5 text-xs text-[#716783]"
                      >
                        <UserPlus className="h-4 w-4 shrink-0" />
                        <span>Slot {idx + 1} · Waiting for player...</span>
                      </div>
                    );
                  }

                  const isSelf = player.id === playerId;
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3.5 ${
                        player.isHost
                          ? "border-[#A855F7]/60 bg-[#21183A]"
                          : "border-[#302442] bg-[#110D20]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#35C98A] shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#F5F0FF]">
                            {player.name} {isSelf ? "(You)" : ""}
                          </p>
                          <p className="text-[11px] text-[#A69BBE]">
                            Connected · Slot {idx + 1}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant={player.ready ? "green" : "muted"}>
                          {player.ready ? "Ready" : "Waiting"}
                        </Badge>
                        {player.isHost && (
                          <Badge variant="violet" className="gap-1">
                            <Crown className="h-3 w-3" />
                            Host
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <ExitedPlayersBanner exitedPlayers={room.exitedPlayers} />

            {/* Lobby Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#302442] pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="destructive" onClick={leaveRoom}>
                  <LogOut className="h-4 w-4" />
                  <span>Leave Room</span>
                </Button>
                <Button variant="secondary" onClick={toggleReady}>
                  <Check className="h-4 w-4" />
                  <span>
                    {room.players.find((p) => p.id === playerId)?.ready
                      ? "Ready ✓"
                      : "Mark Ready"}
                  </span>
                </Button>
              </div>

              {isHost ? (() => {
                const targetSlug = room.selectedGameSlug || effectiveSlug;
                const minReq =
                  targetSlug === "donkey-master" ||
                  targetSlug === "imposter" ||
                  targetSlug === "police-and-robber"
                    ? 3
                    : targetSlug === "find-the-person" || targetSlug === "tic-tac"
                      ? 2
                      : 1;
                const needsMore = room.players.length < minReq;
                return (
                  <Button
                    size="lg"
                    disabled={needsMore}
                    onClick={() => startGame(targetSlug)}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>
                      {needsMore
                        ? `Need ${minReq - room.players.length} more player(s)`
                        : "Start Game"}
                    </span>
                  </Button>
                );
              })() : (
                <p className="text-xs font-medium text-[#A69BBE]">
                  Waiting for the host to start the game...
                </p>
              )}
            </div>
          </div>
        )}
      </main>
      <MultiplayerChatWidget />
    </PageShell>
  );
}
