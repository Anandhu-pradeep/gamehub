"use client";

import React, { useState } from "react";
import {
  Users,
  Copy,
  Check,
  Crown,
  Play,
  LogOut,
  PlusCircle,
  LogIn,
  Gamepad2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Game } from "@/data/games";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

interface PlayWithFriendsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  games: Game[];
}

export function PlayWithFriendsDialog({
  open,
  onOpenChange,
  games,
}: PlayWithFriendsDialogProps) {
  const { visitorName, previousSavedName } = useVisitor();
  const {
    isConnected,
    room,
    playerId,
    isHost,
    error: socketError,
    pendingJoin,
    joinRequestNotice,
    cancelPendingJoin,
    createRoom,
    joinRoom,
    leaveRoom,
    selectGame,
    startGame,
  } = useMultiplayer();

  const compatibleGames = games.filter(
    (g) => g.multiplayerSupport && g.gameType === "internal"
  );

  const [mode, setMode] = useState<"create" | "join">("create");
  const [displayNameInput, setDisplayNameInput] = useState<string | null>(null);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [selectedSlug, setSelectedSlug] = useState(
    compatibleGames[0]?.slug || "grid-duel-overdrive"
  );
  const [localError, setLocalError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const displayName =
    displayNameInput !== null
      ? displayNameInput
      : visitorName || previousSavedName || "";

  const effectiveSelectedSlug = compatibleGames.some(
    (g) => g.slug === selectedSlug
  )
    ? selectedSlug
    : compatibleGames[0]?.slug || "grid-duel-overdrive";

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    if (!displayName.trim()) {
      setLocalError("Enter your display name to create a room.");
      return;
    }
    setSubmitting(true);
    try {
      await createRoom(displayName.trim(), effectiveSelectedSlug);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to create room.");
    } finally {
      setSubmitting(false);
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
    if (!displayName.trim()) {
      setLocalError("Enter your display name before joining.");
      return;
    }
    setSubmitting(true);
    try {
      await joinRoom(code, displayName.trim());
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to join room.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const activeGame = compatibleGames.find(
    (g) => g.slug === (room?.selectedGameSlug || effectiveSelectedSlug)
  );

  const errorMessage = localError || joinRequestNotice || socketError;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-[#080D16] border-[#1E334D] p-0 overflow-hidden flex flex-col max-h-[88vh]">
        <div className="shrink-0 border-b border-[#1E334D] bg-[#101B2B] px-6 py-4 flex items-center justify-between pr-12">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#70F0C4]/15 border border-[#70F0C4]/40 text-[#70F0C4]">
              <Users className="h-5 w-5" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-lg">Play With Friends</DialogTitle>
              <DialogDescription className="text-xs">
                Private 6-player Socket.IO rooms — no accounts needed.
              </DialogDescription>
            </DialogHeader>
          </div>
          {room && (
            <Badge variant={isConnected ? "green" : "muted"}>
              {isConnected ? "Live" : "Reconnecting"}
            </Badge>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#00D6A0]/40 bg-[#00D6A0]/10 px-3.5 py-2.5 text-xs text-[#FB7185]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!room && pendingJoin ? (
            <div className="rounded-xl border border-[#00C8D7]/40 bg-[#101B2B] p-6 text-center space-y-4">
              <Loader2 className="h-7 w-7 animate-spin text-[#00C8D7] mx-auto" />
              <div className="space-y-1">
                <Badge variant="violet">Room {pendingJoin.roomCode}</Badge>
                <p className="text-base font-bold text-[#F4F7FA]">
                  Waiting for Host Approval
                </p>
                <p className="text-xs text-[#A6B3C5]">
                  Request sent for {pendingJoin.playerName}. Host can let you enter at the end of the current round.
                </p>
              </div>
              <Button variant="destructive" className="w-full" onClick={cancelPendingJoin}>
                Cancel Request
              </Button>
            </div>
          ) : !room ? (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#101B2B] p-1 border border-[#1E334D]">
                <button
                  type="button"
                  onClick={() => {
                    setMode("create");
                    setLocalError("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === "create"
                      ? "bg-[#00D6A0] text-[#080D16]"
                      : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                  }`}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Create Room</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("join");
                    setLocalError("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === "join"
                      ? "bg-[#00D6A0] text-[#080D16]"
                      : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Join Room</span>
                </button>
              </div>

              {mode === "create" ? (
                <form onSubmit={handleCreate} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                      Your Display Name
                    </label>
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      maxLength={24}
                      placeholder="Enter player name"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                      Compatible Multiplayer Game
                    </label>
                    <select
                      value={effectiveSelectedSlug}
                      onChange={(e) => setSelectedSlug(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-[#1E334D] bg-[#080D16] px-3 text-sm text-[#F4F7FA] focus:border-[#00D6A0] focus:outline-none"
                    >
                      {compatibleGames.map((g) => (
                        <option key={g.id} value={g.slug}>
                          {g.title} ({g.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PlusCircle className="h-4 w-4" />
                    )}
                    <span>Create Private Room</span>
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleJoin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                      6-Digit Room Code
                    </label>
                    <Input
                      value={roomCodeInput}
                      onChange={(e) =>
                        setRoomCodeInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="e.g. 482910"
                      className="h-12 text-center font-mono text-xl tracking-[0.3em]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                      Your Display Name
                    </label>
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      maxLength={24}
                      placeholder="Enter player name"
                    />
                  </div>

                  <Button type="submit" variant="success" className="w-full" disabled={submitting}>
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    <span>Join Room</span>
                  </Button>
                </form>
              )}
            </>
          ) : (
            /* Active Multiplayer Room Lobby */
            <div className="space-y-5">
              {/* Prominent Room Code Box */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-[#1E334D] bg-[#101B2B] p-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A6B3C5]">
                    Room Code
                  </p>
                  <p className="font-mono text-3xl font-black tracking-[0.22em] text-[#F4F7FA]">
                    {room.roomCode}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyCode}
                  className="gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#70F0C4]" />
                      <span className="text-[#70F0C4]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Code</span>
                    </>
                  )}
                </Button>
              </div>

              {/* Game Selection (Host Only) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                    Selected Game
                  </span>
                  <Badge variant={room.status === "playing" ? "green" : "muted"}>
                    {room.status === "playing" ? "In Match" : "Waiting in Lobby"}
                  </Badge>
                </div>

                {isHost ? (
                  <select
                    value={room.selectedGameSlug || effectiveSelectedSlug}
                    onChange={(e) => selectGame(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[#1E334D] bg-[#101B2B] px-3 text-sm text-[#F4F7FA] focus:border-[#00D6A0] focus:outline-none"
                  >
                    {compatibleGames.map((g) => (
                      <option key={g.id} value={g.slug}>
                        {g.title} — {g.category}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#1E334D] bg-[#101B2B] px-3.5 py-2.5 text-sm font-semibold text-[#F4F7FA]">
                    <Gamepad2 className="h-4 w-4 text-[#00D6A0]" />
                    <span>{activeGame?.title || room.selectedGameSlug}</span>
                  </div>
                )}
              </div>

              {/* Connected Players */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                    Connected Players
                  </span>
                  <span className="text-xs font-semibold text-[#70F0C4]">
                    {room.players.length} / {room.maxPlayers}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {room.players.map((p) => {
                    const isSelf = p.id === playerId;
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-[#1E334D] bg-[#101B2B] px-3 py-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-2 w-2 rounded-full bg-[#70F0C4] shrink-0" />
                          <span className="truncate text-sm font-semibold text-[#F4F7FA]">
                            {p.name}
                          </span>
                          {isSelf && (
                            <span className="text-[10px] font-semibold uppercase text-[#A6B3C5]">
                              (You)
                            </span>
                          )}
                        </div>
                        {p.isHost && (
                          <Badge variant="red" className="gap-1">
                            <Crown className="h-2.5 w-2.5" />
                            Host
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E334D]">
                <Button type="button" variant="ghost" size="sm" onClick={leaveRoom}>
                  <LogOut className="h-4 w-4" />
                  <span>Leave Room</span>
                </Button>

                {isHost ? (
                  <Button
                    type="button"
                    onClick={() => {
                      const target = room.selectedGameSlug || effectiveSelectedSlug;
                      startGame(target);
                      onOpenChange(false);
                    }}
                    className="gap-2"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Game</span>
                  </Button>
                ) : (
                  <p className="text-xs font-medium text-[#A6B3C5]">
                    Waiting for host to launch the match...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
