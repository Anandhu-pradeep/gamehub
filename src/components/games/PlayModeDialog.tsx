"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Users,
  Monitor,
  PlusCircle,
  LogIn,
  Copy,
  Check,
  Crown,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Game } from "@/data/games";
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
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

interface PlayModeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  game: Game;
}

export function PlayModeDialog({
  open,
  onOpenChange,
  game,
}: PlayModeDialogProps) {
  const router = useRouter();
  const { visitorName, previousSavedName, trackGameLaunch } = useVisitor();
  const {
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
    toggleReady,
    startGame,
  } = useMultiplayer();

  const defaultName = visitorName || previousSavedName || "Player 1";
  const multiplayerOnly =
    game.slug === "donkey-master" ||
    game.slug === "police-and-robber" ||
    game.slug === "bingo" ||
    game.slug === "imposter-drawing";
  const minPlayersNeeded =
    game.slug === "donkey-master" ||
    game.slug === "imposter" ||
    game.slug === "imposter-drawing" ||
    game.slug === "police-and-robber"
      ? 3
      : game.slug === "tic-tac" ||
          game.slug === "find-the-person" ||
          game.slug === "bingo"
        ? 2
        : 1;
  const requiresAllReady = game.slug === "bingo";
  const maxPlayersAllowed =
    game.slug === "find-the-person"
      ? 2
      : game.slug === "donkey-master"
        ? 7
        : game.slug === "tic-tac"
          ? 6
          : 8;
  const allPlayersReady = Boolean(
    room && room.players.every((p) => Boolean(p.ready))
  );
  const tooManyPlayers = Boolean(
    room && room.players.length > maxPlayersAllowed
  );

  const initialStepForRoom = (): "choose" | "single" | "multiplayer" =>
    multiplayerOnly || (Boolean(room) && game.multiplayerSupport)
      ? "multiplayer"
      : "choose";

  const [step, setStep] = useState<"choose" | "single" | "multiplayer">(
    initialStepForRoom
  );
  const effectiveStep =
    multiplayerOnly && step === "choose" ? "multiplayer" : step;
  const [p1Name, setP1Name] = useState(defaultName);
  const [p2Name, setP2Name] = useState("Player 2");

  const [mpTab, setMpTab] = useState<"create" | "join">("create");
  const [mpName, setMpName] = useState(defaultName);
  const [mpCode, setMpCode] = useState("");
  const [mpError, setMpError] = useState("");
  const [mpLoading, setMpLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setStep("choose");
      setMpError("");
    } else {
      setStep(initialStepForRoom());
      setP1Name(visitorName || previousSavedName || "Player 1");
      setP2Name("Player 2");
      setMpName(visitorName || previousSavedName || "Player 1");
      setMpCode("");
      setMpError("");
    }
    onOpenChange(nextOpen);
  };

  const handleStartLocal = (e: React.FormEvent) => {
    e.preventDefault();
    trackGameLaunch(game);
    onOpenChange(false);
    const params = new URLSearchParams({ mode: "local" });
    if (game.slug === "tic-tac") {
      params.set("p1", p1Name.trim() || "Player 1");
      params.set("p2", p2Name.trim() || "Player 2");
    }
    router.push(`/games/${game.slug}/play?${params.toString()}`);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpError("");
    const cleaned = mpName.trim();
    if (!cleaned) {
      setMpError("Please enter your display name.");
      return;
    }
    setMpLoading(true);
    try {
      await createRoom(cleaned, game.slug);
    } catch (err) {
      setMpError(err instanceof Error ? err.message : "Could not create room.");
    } finally {
      setMpLoading(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpError("");
    const code = mpCode.trim();
    const cleaned = mpName.trim();
    if (!/^\d{6}$/.test(code)) {
      setMpError("Enter a valid 6-digit numeric room code.");
      return;
    }
    if (!cleaned) {
      setMpError("Please enter your display name.");
      return;
    }
    setMpLoading(true);
    try {
      await joinRoom(code, cleaned);
    } catch (err) {
      setMpError(err instanceof Error ? err.message : "Could not join room.");
    } finally {
      setMpLoading(false);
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

  const handleStartMultiplayer = () => {
    if (!room || !isHost) return;
    trackGameLaunch(game);
    onOpenChange(false);
    startGame(game.slug);
  };

  const errorBanner = mpError || joinRequestNotice || socketError;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg border-white/12 bg-[#0D1523]/95 p-0 overflow-hidden flex flex-col max-h-[88vh]">
        <div className="shrink-0 border-b border-white/10 bg-[#101B2B] px-6 py-4 pr-12">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg text-[#F4F7FA]">
              Play {game.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#A6B3C5]">
              {effectiveStep === "choose"
                ? "Select how you want to launch this game."
                : effectiveStep === "single"
                  ? game.slug === "tic-tac"
                    ? "Local 2-Player mode on a single device."
                    : "Solo mode on this device."
                  : room
                    ? `Room ${room.roomCode} — ${room.players.length} / ${room.maxPlayers} players joined.`
                    : multiplayerOnly
                      ? `${game.title} is multiplayer-only (${game.slug === "police-and-robber" || game.slug === "imposter-drawing" ? "3–8" : game.slug === "bingo" ? "2–8" : "3–7"} players). Create or join a room.`
                      : "Create a new room or join with a 6-digit code."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
          {effectiveStep === "choose" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Single Play */}
              <button
                type="button"
                onClick={() => {
                  if (game.slug !== "tic-tac") {
                    trackGameLaunch(game);
                    onOpenChange(false);
                    router.push(`/games/${game.slug}/play?mode=local`);
                  } else {
                    setStep("single");
                  }
                }}
                className="group flex flex-col items-start justify-between rounded-[18px] border border-white/10 bg-[#101B2B] p-5 text-left transition-all hover:border-[#00C8D7]/55 hover:bg-[#142638] cursor-pointer space-y-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#00C8D7]/15 text-[#00C8D7]">
                  <Monitor className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#F4F7FA]">
                    Single Play
                  </h3>
                  <p className="text-xs text-[#A6B3C5] leading-relaxed">
                    {game.slug === "tic-tac"
                      ? "2 players on one device (pass-and-play)."
                      : game.slug === "imposter"
                        ? "Pass-and-play on one device (3 to 15 players)."
                        : game.slug === "find-the-person"
                          ? "Challenge the AI Bot (Easy, Medium, or Hard)."
                          : "Play solo right away on this device."}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#00C8D7] group-hover:translate-x-0.5 transition-transform">
                  Select →
                </span>
              </button>

              {/* Multiplayer */}
              <button
                type="button"
                disabled={!game.multiplayerSupport}
                onClick={() => setStep("multiplayer")}
                className="group flex flex-col items-start justify-between rounded-[18px] border border-white/10 bg-[#101B2B] p-5 text-left transition-all hover:border-[#00D6A0]/55 hover:bg-[#142638] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer space-y-4"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#00D6A0]/15 text-[#00D6A0]">
                    <Users className="h-5 w-5" />
                  </div>
                  {room && (
                    <Badge variant="green">
                      Room {room.roomCode}
                    </Badge>
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-bold text-[#F4F7FA]">
                    Multiplayer
                  </h3>
                  <p className="text-xs text-[#A6B3C5] leading-relaxed">
                    {room
                      ? `${room.players.length} joined in room. View players & start.`
                      : "Create a room or join with a 6-digit code."}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#00D6A0] group-hover:translate-x-0.5 transition-transform">
                  {room ? "View Room →" : "Create / Join →"}
                </span>
              </button>
            </div>
          )}

          {effectiveStep === "single" && (
            <form onSubmit={handleStartLocal} className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                  2 Players · One Device
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep("choose")}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#A6B3C5]">
                    Player 1 (X)
                  </label>
                  <Input
                    value={p1Name}
                    onChange={(e) => setP1Name(e.target.value)}
                    maxLength={24}
                    placeholder="Player 1"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#A6B3C5]">
                    Player 2 (O)
                  </label>
                  <Input
                    value={p2Name}
                    onChange={(e) => setP2Name(e.target.value)}
                    maxLength={24}
                    placeholder="Player 2"
                  />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full gap-2">
                <Play className="h-4 w-4 fill-current" />
                <span>Start Game</span>
              </Button>
            </form>
          )}

          {effectiveStep === "multiplayer" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                  {room ? "Joined Players" : "Room Setup"}
                </p>
                {!multiplayerOnly && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep("choose")}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </Button>
                )}
              </div>

              {errorBanner && (
                <div className="flex items-start gap-2 rounded-[12px] border border-[#FB7185]/40 bg-[#FB7185]/12 px-3 py-2 text-xs text-[#FB7185]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorBanner}</span>
                </div>
              )}

              {!room && pendingJoin ? (
                <div className="rounded-[16px] border border-[#00C8D7]/40 bg-[#101B2B] p-5 text-center space-y-4">
                  <Loader2 className="h-6 w-6 animate-spin text-[#00C8D7] mx-auto" />
                  <div className="space-y-1">
                    <Badge variant="violet">Room {pendingJoin.roomCode}</Badge>
                    <p className="font-heading text-base font-bold text-[#F4F7FA]">
                      Waiting for Host Approval
                    </p>
                    <p className="text-xs text-[#A6B3C5]">
                      Join request sent for {pendingJoin.playerName}. Host can let you enter at the end of the current round.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    className="w-full"
                    onClick={cancelPendingJoin}
                  >
                    Cancel Request
                  </Button>
                </div>
              ) : !room ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 rounded-[12px] border border-white/10 bg-[#101B2B] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMpTab("create");
                        setMpError("");
                      }}
                      className={`flex items-center justify-center gap-2 rounded-[10px] py-2 text-xs font-semibold cursor-pointer ${
                        mpTab === "create"
                          ? "bg-[#142638] text-[#00D6A0]"
                          : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                      }`}
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Create Room</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMpTab("join");
                        setMpError("");
                      }}
                      className={`flex items-center justify-center gap-2 rounded-[10px] py-2 text-xs font-semibold cursor-pointer ${
                        mpTab === "join"
                          ? "bg-[#142638] text-[#00C8D7]"
                          : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                      }`}
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Join Room</span>
                    </button>
                  </div>

                  {mpTab === "create" ? (
                    <form onSubmit={handleCreateRoom} className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#A6B3C5]">
                          Your Display Name
                        </label>
                        <Input
                          value={mpName}
                          onChange={(e) => setMpName(e.target.value)}
                          maxLength={24}
                          placeholder="Enter your name"
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={mpLoading}>
                        {mpLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <PlusCircle className="h-4 w-4" />
                        )}
                        <span>Create Room</span>
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleJoinRoom} className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#A6B3C5]">
                          6-Digit Room Code
                        </label>
                        <Input
                          value={mpCode}
                          onChange={(e) =>
                            setMpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          className="font-stats text-lg tracking-[0.25em] text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#A6B3C5]">
                          Your Display Name
                        </label>
                        <Input
                          value={mpName}
                          onChange={(e) => setMpName(e.target.value)}
                          maxLength={24}
                          placeholder="Enter your name"
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="success"
                        className="w-full"
                        disabled={mpLoading}
                      >
                        {mpLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <LogIn className="h-4 w-4" />
                        )}
                        <span>Join Room</span>
                      </Button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-[16px] border border-white/10 bg-[#101B2B] p-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#A6B3C5]">
                        Room Code
                      </p>
                      <p className="font-stats text-2xl font-bold tracking-[0.22em] text-[#F4F7FA]">
                        {room.roomCode}
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={handleCopyCode}>
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 text-[#00D6A0]" />
                          <span className="text-[#00D6A0]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {room.players.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-[12px] border border-white/10 bg-[#101B2B] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-2 w-2 rounded-full bg-[#00D6A0] shrink-0" />
                          <span className="truncate text-sm font-semibold text-[#F4F7FA]">
                            {p.name} {p.id === playerId ? "(You)" : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant={p.ready ? "green" : "muted"}>
                            {p.ready ? "Ready" : "Waiting"}
                          </Badge>
                          {p.isHost && (
                            <Badge variant="violet" className="gap-1">
                              <Crown className="h-2.5 w-2.5" />
                              Host
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={leaveRoom}>
                        Leave Room
                      </Button>
                      <Button variant="secondary" size="sm" onClick={toggleReady}>
                        {room.players.find((p) => p.id === playerId)?.ready
                          ? "Unready"
                          : "Ready Up"}
                      </Button>
                    </div>

                    {isHost ? (
                      <Button
                        onClick={handleStartMultiplayer}
                        disabled={
                          room.players.length < minPlayersNeeded ||
                          tooManyPlayers ||
                          (requiresAllReady && !allPlayersReady)
                        }
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>
                          {room.players.length < minPlayersNeeded
                            ? `Need ${minPlayersNeeded - room.players.length} more player(s)...`
                            : tooManyPlayers
                              ? `Max ${maxPlayersAllowed} players for this game`
                              : requiresAllReady && !allPlayersReady
                                ? "Waiting for all players Ready"
                                : "Start Match"}
                        </span>
                      </Button>
                    ) : (
                      <span className="text-xs text-[#A6B3C5]">
                        Waiting for host to start...
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
