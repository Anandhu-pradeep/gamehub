"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  LogIn,
  Copy,
  Check,
  Crown,
  LogOut,
  AlertCircle,
  Loader2,
  UserPlus,
  ChevronLeft,
  ArrowRight,
  Hash,
  ShieldCheck,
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
    error: socketError,
    pendingJoin,
    joinRequestNotice,
    cancelPendingJoin,
    createRoom,
    joinRoom,
    leaveRoom,
    toggleReady,
  } = useMultiplayer();

  const [mobileMode, setMobileMode] = useState<"join" | "create">("join");
  const [createName, setCreateName] = useState(
    () => visitorName || previousSavedName || ""
  );
  const [joinName, setJoinName] = useState(
    () => visitorName || previousSavedName || ""
  );
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [localError, setLocalError] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);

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
      await createRoom(name);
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

  const errText = localError || joinRequestNotice || socketError;

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8 px-4 py-6 sm:py-8 sm:px-6">
        {/* Compact Page Heading */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Back to Home"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#101B2B] text-[#A6B3C5] hover:text-[#F4F7FA] hover:border-[#00D6A0]/45 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F7FA]">
              Join <span className="text-[#00D6A0]">Friends</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#A6B3C5]">
              Enter a 6-digit room code or create a new private room to play together.
            </p>
          </div>
        </div>

        {errText && (
          <div className="flex items-start gap-2.5 rounded-[14px] border border-[#FB7185]/40 bg-[#FB7185]/12 px-4 py-3 text-xs sm:text-sm text-[#FB7185]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errText}</span>
          </div>
        )}

        {!room ? (
          pendingJoin ? (
            <div className="mx-auto max-w-md rounded-[22px] border border-[#00C8D7]/40 bg-[#101B2B]/90 p-6 sm:p-8 text-center space-y-5 backdrop-blur-xl shadow-2xl shadow-black/45">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#00C8D7]/45 bg-[#00C8D7]/15 text-[#00C8D7]">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <Badge variant="violet">Room {pendingJoin.roomCode}</Badge>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-[#F4F7FA]">
                  Join Request Sent to Host
                </h2>
                <p className="text-xs sm:text-sm text-[#A6B3C5] leading-relaxed">
                  Waiting for the host to let <strong className="text-[#F4F7FA]">{pendingJoin.playerName}</strong> enter at the end of the current round.
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                className="w-full gap-2"
                onClick={cancelPendingJoin}
              >
                <LogOut className="h-4 w-4" />
                <span>Cancel Request</span>
              </Button>
            </div>
          ) : (
          <div className="space-y-5">
            {/* Mobile Tab Switcher (Matches Clean Mobile Reference) */}
            <div className="grid grid-cols-2 gap-2.5 md:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileMode("join");
                  setLocalError("");
                }}
                className={`flex h-11 items-center justify-center gap-2 rounded-[14px] text-xs font-bold transition-all cursor-pointer ${
                  mobileMode === "join"
                    ? "bg-gradient-to-r from-[#00C8D7] to-[#246BFD] text-[#080D16] shadow-md shadow-[#00C8D7]/20"
                    : "border border-white/10 bg-[#101B2B] text-[#A6B3C5]"
                }`}
              >
                <LogIn className="h-4 w-4" />
                <span>Join Room</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMode("create");
                  setLocalError("");
                }}
                className={`flex h-11 items-center justify-center gap-2 rounded-[14px] text-xs font-bold transition-all cursor-pointer ${
                  mobileMode === "create"
                    ? "bg-gradient-to-r from-[#00D6A0] to-[#00C8D7] text-[#080D16] shadow-md shadow-[#00D6A0]/20"
                    : "border border-white/10 bg-[#101B2B] text-[#A6B3C5]"
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                <span>Create Room</span>
              </button>
            </div>

            {/* Dual Glass Cards (Tabbed on mobile, Side-by-Side on desktop) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Join Room Card */}
              <div
                className={`${
                  mobileMode === "join" ? "flex" : "hidden md:flex"
                } relative overflow-hidden rounded-[22px] border border-white/10 bg-[#101B2B]/90 p-5 sm:p-7 flex-col justify-between space-y-6 backdrop-blur-md shadow-xl shadow-black/40`}
              >
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#00C8D7]/15 border border-[#00C8D7]/35 text-[#00C8D7]">
                      <LogIn className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
                        Join Room
                      </h2>
                      <p className="text-xs text-[#A6B3C5]">
                        Enter a friend&apos;s 6-digit invite code
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleJoin} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        6-Digit Room Code
                      </label>
                      <div className="relative">
                        <Hash className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-[#00D6A0]" />
                        <Input
                          value={roomCodeInput}
                          onChange={(e) =>
                            setRoomCodeInput(
                              e.target.value.replace(/\D/g, "").slice(0, 6)
                            )
                          }
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter 6-digit code"
                          className="h-14 pl-11 pr-4 font-stats text-xl sm:text-2xl font-bold tracking-[0.2em] placeholder:tracking-normal placeholder:text-sm placeholder:font-sans placeholder:font-normal"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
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
                      size="lg"
                      className="w-full gap-2"
                      disabled={joining}
                    >
                      {joining ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <span>Join Room</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </div>

                <div className="flex items-start gap-2.5 rounded-[14px] border border-white/[0.08] bg-[#080D16]/75 p-3.5 text-xs text-[#718096]">
                  <ShieldCheck className="h-4 w-4 text-[#00D6A0] shrink-0 mt-0.5" />
                  <span>
                    All rooms are private by 6-digit code. No public room list is exposed—ask your host for the room code to enter.
                  </span>
                </div>
              </div>

              {/* Create Room Card */}
              <div
                className={`${
                  mobileMode === "create" ? "flex" : "hidden md:flex"
                } relative overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-b from-[#121E2E]/95 to-[#101B2B]/95 p-5 sm:p-7 flex-col justify-between space-y-6 backdrop-blur-md shadow-xl shadow-black/40`}
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#00D6A0]/15 border border-[#00D6A0]/35 text-[#00D6A0]">
                      <PlusCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
                        Create Room
                      </h2>
                      <p className="text-xs text-[#A6B3C5]">
                        Host a private lobby &amp; invite friends
                      </p>
                    </div>
                  </div>

                  {/* Lobby Slot Preview */}
                  <div className="rounded-[16px] border border-white/[0.08] bg-[#080D16]/80 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#718096]">
                      <span>Lobby Preview</span>
                      <span className="text-[#00D6A0] font-stats font-semibold">
                        Up to 6–8 Slots
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`rounded-[10px] border px-2 py-1.5 text-[10px] font-medium ${
                            idx === 0
                              ? "border-[#00D6A0]/40 bg-[#00D6A0]/12 text-[#F4F7FA]"
                              : "border-white/[0.08] bg-[#0D1523] text-[#718096]"
                          }`}
                        >
                          {idx === 0 ? "Slot 1 · Host" : `Slot ${idx + 1}`}
                        </div>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleCreate} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Host Display Name
                      </label>
                      <Input
                        value={createName}
                        onChange={(e) => setCreateName(e.target.value)}
                        maxLength={24}
                        placeholder={visitorName || previousSavedName || "Enter your name"}
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="success"
                      size="lg"
                      className="w-full gap-2"
                      disabled={creating}
                    >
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
            </div>
          </div>
          )
        ) : (
          /* Active Multiplayer Room Lobby */
          <div className="rounded-[22px] border border-white/10 bg-[#101B2B]/90 p-5 sm:p-8 space-y-6 backdrop-blur-xl shadow-2xl shadow-black/45">
            {/* Prominent Room Code Banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[18px] border border-white/10 bg-gradient-to-r from-[#142638] to-[#0D1523] p-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                    Room Code
                  </span>
                  <Badge variant={isConnected ? "green" : "muted"}>
                    {isConnected ? "Connected" : "Reconnecting"}
                  </Badge>
                  <Badge variant="violet">
                    {room.status === "playing" ? "In Match" : "Waiting for Players"}
                  </Badge>
                </div>
                <p className="font-stats text-3xl sm:text-4xl font-bold tracking-[0.25em] text-[#F4F7FA]">
                  {room.roomCode}
                </p>
              </div>

              <Button variant="secondary" onClick={handleCopyCode} className="gap-2">
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#00D6A0]" />
                    <span className="text-[#00D6A0]">Code Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Code</span>
                  </>
                )}
              </Button>
            </div>

            {/* Player Slots */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-[#F4F7FA]">
                  Player Slots ({room.players.length} / {room.maxPlayers})
                </h2>
                {room.players.length < 2 && (
                  <span className="text-xs text-[#70F0C4]">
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
                        className="flex items-center gap-3 rounded-[16px] border border-dashed border-white/12 bg-[#080D16]/55 px-4 py-3.5 text-xs text-[#718096]"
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
                      className={`flex items-center justify-between rounded-[16px] border px-4 py-3.5 ${
                        player.isHost
                          ? "border-[#00D6A0]/45 bg-[#142638]"
                          : "border-white/10 bg-[#0D1523]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#00D6A0] shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#F4F7FA]">
                            {player.name} {isSelf ? "(You)" : ""}
                          </p>
                          <p className="text-[11px] font-stats text-[#A6B3C5]">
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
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

              {room.status === "playing" && room.selectedGameSlug ? (
                <Button size="lg" asChild className="gap-2">
                  <Link href={`/games/${room.selectedGameSlug}/play?mode=multiplayer`}>
                    <span>Rejoin Active Game</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button size="lg" asChild className="gap-2">
                  <Link href="/">
                    <span>Choose Game on Home</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </main>
      <MultiplayerChatWidget />
    </PageShell>
  );
}
