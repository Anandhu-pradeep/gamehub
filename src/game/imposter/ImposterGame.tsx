"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  Users,
  Monitor,
  Play,
  RotateCcw,
  ShieldAlert,
  Vote,
  LogOut,
  CheckCircle2,
  Crown,
} from "lucide-react";
import { IMPOSTER_WORDS, ImposterWordEntry } from "@/game/imposter/words";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const CREW_CARD_THEMES = [
  {
    name: "Emerald",
    bg: "from-emerald-600 to-teal-700 border-emerald-400",
    pill: "bg-emerald-950/45 text-emerald-100 border-emerald-300/40",
  },
  {
    name: "Sky",
    bg: "from-sky-600 to-blue-700 border-sky-400",
    pill: "bg-sky-950/45 text-sky-100 border-sky-300/40",
  },
  {
    name: "Teal",
    bg: "from-teal-600 to-cyan-700 border-teal-400",
    pill: "bg-teal-950/45 text-teal-100 border-teal-300/40",
  },
  {
    name: "Sapphire",
    bg: "from-blue-600 to-indigo-700 border-blue-400",
    pill: "bg-blue-950/45 text-blue-100 border-blue-300/40",
  },
  {
    name: "Indigo",
    bg: "from-indigo-600 to-blue-800 border-indigo-400",
    pill: "bg-indigo-950/45 text-indigo-100 border-indigo-300/40",
  },
] as const;

function cryptoRandomInt(maxExclusive: number): number {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function pickRandomIndices(total: number, count: number): number[] {
  const pool = Array.from({ length: total }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = cryptoRandomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function pickRandomWord(): ImposterWordEntry {
  return IMPOSTER_WORDS[cryptoRandomInt(IMPOSTER_WORDS.length)];
}

interface FlipRoleCardProps {
  flipped: boolean;
  isImposter: boolean;
  wordEntry: ImposterWordEntry;
  crewTheme: (typeof CREW_CARD_THEMES)[number];
  frontTitle: string;
  frontSubtitle: string;
  playerBadge?: string;
  playerName?: string;
  isHiddenMode?: boolean;
}

function FlipRoleCard({
  flipped,
  isImposter,
  wordEntry,
  crewTheme,
  frontTitle,
  frontSubtitle,
  playerBadge,
  playerName,
  isHiddenMode = false,
}: FlipRoleCardProps) {
  return (
    <div style={{ perspective: "1200px" }} className="w-full pointer-events-none">
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 210, damping: 24 }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative w-full h-[280px] sm:h-[340px]"
      >
        {/* Front Face (Entire Mystery Card) */}
        <div
          style={{ backfaceVisibility: "hidden" }}
          className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-[#1E334D] bg-gradient-to-br from-[#101B2B] via-[#101B2B] to-[#080D16] p-6 sm:p-8 text-center shadow-2xl"
        >
          {playerBadge ? (
            <div className="flex items-center justify-between text-xs text-[#A6B3C5]">
              <span>{playerBadge}</span>
              <span className="font-semibold text-[#70F0C4]">
                Hover or Hold to Flip
              </span>
            </div>
          ) : (
            <div />
          )}

          <div className="space-y-3 my-auto">
            {playerName && (
              <h2 className="text-2xl sm:text-3xl font-black text-[#F4F7FA]">
                {playerName}
              </h2>
            )}
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#70F0C4]">
              {isHiddenMode ? (
                <EyeOff className="h-6 w-6" />
              ) : (
                <Eye className="h-6 w-6" />
              )}
            </div>
            <p className="text-sm sm:text-base font-bold text-[#F4F7FA]">
              {frontTitle}
            </p>
            <p className="text-xs text-[#A6B3C5] max-w-xs mx-auto">
              {frontSubtitle}
            </p>
          </div>

          <div className="text-[11px] text-[#718096]">
            Keep your screen private from other players
          </div>
        </div>

        {/* Back Face (Entire Revealed Role Card) */}
        <div
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
          className="absolute inset-0"
        >
          {isImposter ? (
            <div className="h-full w-full flex flex-col items-center justify-center rounded-2xl border-2 border-rose-400 bg-gradient-to-br from-rose-600 to-red-700 p-5 sm:p-7 text-center text-white shadow-2xl space-y-2.5">
              {playerName && (
                <span className="rounded-full bg-black/25 px-3 py-1 text-xs font-semibold">
                  {playerName}
                </span>
              )}
              <ShieldAlert className="h-9 w-9 text-rose-100" />
              <p className="text-[11px] font-bold uppercase tracking-widest text-rose-100">
                Secret Role
              </p>
              <h3 className="text-3xl sm:text-4xl font-black tracking-tight">
                IMPOSTER
              </h3>
              <div className="rounded-xl border border-rose-200/35 bg-black/25 px-3.5 py-2 space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-rose-200">
                  Topic Hint
                </p>
                <p className="text-sm sm:text-base font-extrabold text-white">
                  {wordEntry.topic}
                </p>
              </div>
              <p className="text-xs text-rose-100/90 max-w-xs">
                You do NOT know the secret word. Use the topic hint to blend in!
              </p>
            </div>
          ) : (
            <div
              className={`h-full w-full flex flex-col items-center justify-center rounded-2xl border-2 bg-gradient-to-br p-6 sm:p-8 text-center text-white shadow-2xl space-y-3.5 ${crewTheme.bg}`}
            >
              <div className="flex items-center gap-2">
                {playerName && (
                  <span className="rounded-full bg-black/25 px-3 py-1 text-xs font-semibold">
                    {playerName}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${crewTheme.pill}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Crewmate
                </span>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-white/80">
                  Subject: {wordEntry.topic}
                </p>
                <h3 className="text-3xl sm:text-4xl font-black tracking-tight mt-1">
                  {wordEntry.word}
                </h3>
              </div>
              <p className="text-xs text-white/85 max-w-xs">
                Give subtle clues without making the word obvious to the Imposter.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function RoleRevealSurface({
  flipped,
  onFlipChange,
  ...cardProps
}: FlipRoleCardProps & {
  onFlipChange: (next: boolean) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onFlipChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onFlipChange(false);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onFlipChange(true);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== "mouse") {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          onFlipChange(false);
        }
      }}
      onPointerCancel={(e) => {
        if (e.pointerType !== "mouse") onFlipChange(false);
      }}
      onLostPointerCapture={() => onFlipChange(false)}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onFlipChange(true);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          onFlipChange(false);
        }
      }}
      className="select-none cursor-pointer outline-none"
    >
      <FlipRoleCard flipped={flipped} {...cardProps} />
    </div>
  );
}

interface LocalRoundData {
  players: string[];
  imposterIndices: number[];
  startingPlayerIndex: number;
  wordEntry: ImposterWordEntry;
  crewThemeIndex: number;
}

interface MultiplayerRoundData {
  roundId: string;
  participantIds?: string[];
  startingPlayerId?: string;
  imposterIds: string[];
  wordEntry: ImposterWordEntry;
  crewThemeIndex: number;
}

interface ImposterGameProps {
  mode?: "local" | "multiplayer";
  onExitGame: () => void;
}

export function ImposterGame({
  mode = "local",
  onExitGame,
}: ImposterGameProps) {
  const {
    room,
    playerId,
    isHost,
    emitGameEvent,
    subscribeGameEvents,
  } = useMultiplayer();

  const isMp = mode === "multiplayer" && Boolean(room);

  // ---------------- SINGLE DEVICE STATE ----------------
  const [playerCount, setPlayerCount] = useState(5);
  const [localNames, setLocalNames] = useState<string[]>(() =>
    Array.from({ length: 15 }, (_, i) => `Player ${i + 1}`)
  );
  const maxLocalImposters = Math.max(1, Math.floor(playerCount / 3));
  const [localImposterCount, setLocalImposterCount] = useState(1);
  const effectiveLocalImposters = Math.min(localImposterCount, maxLocalImposters);

  const [localStage, setLocalStage] = useState<"setup" | "reveal" | "discuss">(
    "setup"
  );
  const [localRound, setLocalRound] = useState<LocalRoundData | null>(null);
  const [turnIndex, setTurnIndex] = useState(0);
  const [isPeeking, setIsPeeking] = useState(false);
  const [hasPeekedCurrent, setHasPeekedCurrent] = useState(false);
  const [localRevealOpen, setLocalRevealOpen] = useState(false);

  // ---------------- MULTIPLAYER STATE ----------------
  const mpPlayerCount = room?.players.length ?? 0;
  const maxMpImposters = Math.min(3, Math.max(1, Math.floor(mpPlayerCount / 3)));
  const [mpImposterCount, setMpImposterCount] = useState(1);
  const effectiveMpImposters = Math.min(mpImposterCount, maxMpImposters);

  const [mpRound, setMpRound] = useState<MultiplayerRoundData | null>(null);
  const [mpPeeking, setMpPeeking] = useState(false);
  const [votes, setVotes] = useState<string[]>([]);
  const [mpRevealOpen, setMpRevealOpen] = useState(false);

  const roundParticipantCount = mpRound?.participantIds?.length ?? mpPlayerCount;
  const effectiveRequiredVotes =
    Math.floor(Math.max(1, roundParticipantCount) / 2) + 1;

  // Subscribe to Socket.IO events for Imposter multiplayer
  useEffect(() => {
    if (!isMp) return;
    return subscribeGameEvents(({ event, payload }) => {
      if (event === "imposter:round" && payload && typeof payload === "object") {
        const data = payload as MultiplayerRoundData;
        if (data.roundId && Array.isArray(data.imposterIds) && data.wordEntry) {
          setMpRound(data);
          setMpPeeking(false);
          setVotes([]);
          setMpRevealOpen(false);
        }
      } else if (
        event === "imposter:vote" &&
        payload &&
        typeof payload === "object"
      ) {
        const data = payload as { voterId?: string; voted?: boolean };
        if (!data.voterId) return;
        setVotes((prev) => {
          const next = data.voted
            ? prev.includes(data.voterId!)
              ? prev
              : [...prev, data.voterId!]
            : prev.filter((id) => id !== data.voterId);
          return next;
        });
      } else if (event === "imposter:back_lobby") {
        setMpRound(null);
        setMpPeeking(false);
        setVotes([]);
        setMpRevealOpen(false);
      }
    });
  }, [isMp, subscribeGameEvents]);

  // Trigger reveal dialog when majority vote threshold is reached
  const majorityReached =
    isMp &&
    mpRound !== null &&
    roundParticipantCount >= 3 &&
    votes.length >= effectiveRequiredVotes;

  useEffect(() => {
    if (!isMp || !isHost) return;
    if (mpRound === null || majorityReached || mpRevealOpen) {
      emitGameEvent("imposter:round_break", {});
    }
  }, [isMp, isHost, mpRound, majorityReached, mpRevealOpen, emitGameEvent]);

  // ---------------- SINGLE DEVICE HANDLERS ----------------
  const startLocalRound = useCallback(() => {
    const activePlayers = localNames
      .slice(0, playerCount)
      .map((name, i) => name.trim() || `Player ${i + 1}`);

    const imposterIndices = pickRandomIndices(
      activePlayers.length,
      effectiveLocalImposters
    );
    const startingPlayerIndex = cryptoRandomInt(activePlayers.length);
    const wordEntry = pickRandomWord();
    const crewThemeIndex = cryptoRandomInt(CREW_CARD_THEMES.length);

    setLocalRound({
      players: activePlayers,
      imposterIndices,
      startingPlayerIndex,
      wordEntry,
      crewThemeIndex,
    });
    setTurnIndex(0);
    setIsPeeking(false);
    setHasPeekedCurrent(false);
    setLocalRevealOpen(false);
    setLocalStage("reveal");
  }, [localNames, playerCount, effectiveLocalImposters]);

  const handleContinueNextPlayer = () => {
    if (!localRound) return;
    setIsPeeking(false);
    setHasPeekedCurrent(false);

    if (turnIndex + 1 < localRound.players.length) {
      setTurnIndex((i) => i + 1);
    } else {
      setLocalStage("discuss");
    }
  };

  // ---------------- MULTIPLAYER HANDLERS ----------------
  const startMpRound = () => {
    if (!room || !isHost || room.players.length < 3) return;
    const imposterIndices = pickRandomIndices(
      room.players.length,
      effectiveMpImposters
    );
    const imposterIds = imposterIndices.map((idx) => room.players[idx].id);
    const participantIds = room.players.map((p) => p.id);
    const startingPlayerId =
      participantIds[cryptoRandomInt(participantIds.length)];
    const wordEntry = pickRandomWord();
    const crewThemeIndex = cryptoRandomInt(CREW_CARD_THEMES.length);

    const payload: MultiplayerRoundData = {
      roundId: `imp-${Date.now()}`,
      participantIds,
      startingPlayerId,
      imposterIds,
      wordEntry,
      crewThemeIndex,
    };

    emitGameEvent("imposter:round", payload);
  };

  const handleToggleVote = () => {
    if (!playerId || !mpRound) return;
    const alreadyVoted = votes.includes(playerId);
    emitGameEvent("imposter:vote", { voterId: playerId, voted: !alreadyVoted });
  };

  // Never fall back to Single Device setup when launched in multiplayer mode
  if (mode === "multiplayer" && !room) {
    return null;
  }

  // ==================== RENDER MULTIPLAYER ====================
  if (isMp && room) {
    const inCurrentMpRound =
      !mpRound?.participantIds ||
      Boolean(playerId && mpRound.participantIds.includes(playerId));

    const amImposter = Boolean(
      inCurrentMpRound && mpRound && playerId && mpRound.imposterIds.includes(playerId)
    );
    const crewTheme =
      CREW_CARD_THEMES[mpRound?.crewThemeIndex ?? 0] || CREW_CARD_THEMES[0];
    const hasVoted = Boolean(playerId && votes.includes(playerId));
    const showMpRevealModal = majorityReached || mpRevealOpen;

    const imposterNames = mpRound
      ? room.players
          .filter((p) => mpRound.imposterIds.includes(p.id))
          .map((p) => p.name)
      : [];

    const mpRoundPlayers = mpRound
      ? (mpRound.participantIds
          ? mpRound.participantIds
              .map((id) => room.players.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p))
          : room.players)
      : [];
    const mpStarterPlayer =
      mpRound?.startingPlayerId
        ? mpRoundPlayers.find((p) => p.id === mpRound.startingPlayerId) ??
          mpRoundPlayers[0] ??
          null
        : mpRoundPlayers[0] ?? null;

    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-2.5 w-full max-w-2xl mx-auto">
        {/* TOP-SIDE VOTE TO REVEAL BAR */}
        {mpRound && (
          <div className="shrink-0 rounded-2xl border border-[#1E334D] bg-[#101B2B] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Vote className="h-4 w-4 text-[#00D6A0]" />
                <span className="text-sm font-bold text-[#F4F7FA]">
                  Vote to Show Imposter
                </span>
                <Badge variant={majorityReached ? "green" : "violet"}>
                  {votes.length} / {effectiveRequiredVotes} votes
                </Badge>
              </div>
              <p className="text-xs text-[#A6B3C5]">
                {roundParticipantCount === 3
                  ? "With 3 players, 2 votes reveal the imposter."
                  : `${effectiveRequiredVotes} of ${roundParticipantCount} players must vote to reveal.`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleVote}
              disabled={majorityReached || !inCurrentMpRound}
              className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                hasVoted
                  ? "border border-[#00D6A0]/50 bg-[#00D6A0]/15 text-[#00D6A0]"
                  : "bg-[#00D6A0] text-[#080D16] hover:bg-[#00C8D7]"
              }`}
            >
              <Vote className="h-3.5 w-3.5" />
              <span>
                {majorityReached
                  ? "Imposter Revealed"
                  : hasVoted
                    ? "Voted (Tap to Cancel)"
                    : "Vote Reveal"}
              </span>
            </button>
          </div>
        )}

        {mpRound && mpStarterPlayer && (
          <div className="shrink-0 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00D6A0]/15 border border-[#00D6A0]/40 px-3.5 py-1 text-xs font-bold text-[#00D6A0]">
              Start with {mpStarterPlayer.name}
              {mpStarterPlayer.id === playerId ? " (You)" : ""}
            </span>
          </div>
        )}

        {/* Multiplayer Lobby OR Personal Role Card */}
        {!mpRound ? (
          <div className="min-h-0 max-h-full flex flex-col rounded-2xl border border-[#1E334D] bg-[#101B2B] p-4 sm:p-6 gap-4 shadow-2xl">
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge variant="green" className="mb-1.5">
                  Room {room.roomCode} · {room.players.length} / 8 Players
                </Badge>
                <h2 className="text-lg sm:text-xl font-bold text-[#F4F7FA]">
                  Imposter Room Lobby
                </h2>
                <p className="text-xs text-[#A6B3C5]">
                  Minimum 3 players, maximum 8 players (up to 3 imposters).
                </p>
              </div>
            </div>

            {/* 8 Player Slots */}
            <div className="min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-2 pr-0.5">
              {Array.from({ length: 8 }).map((_, idx) => {
                const p = room.players[idx];
                if (!p) {
                  return (
                    <div
                      key={`slot-${idx}`}
                      className="rounded-xl border border-dashed border-[#1E334D] bg-[#0D1523]/60 px-3 py-2.5 text-xs text-[#718096]"
                    >
                      Slot {idx + 1} · Open
                    </div>
                  );
                }
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-1.5 rounded-xl border border-[#1E334D] bg-[#0D1523] px-3 py-2.5"
                  >
                    <span className="truncate text-xs font-semibold text-[#F4F7FA]">
                      {p.name}
                    </span>
                    {p.isHost && <Crown className="h-3.5 w-3.5 text-[#00D6A0] shrink-0" />}
                  </div>
                );
              })}
            </div>

            {isHost ? (
              <div className="space-y-4 border-t border-[#1E334D] pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#A6B3C5]">
                    Imposters (Max {maxMpImposters} for {mpPlayerCount} players)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3].map((num) => (
                      <button
                        key={num}
                        type="button"
                        disabled={num > maxMpImposters}
                        onClick={() => setMpImposterCount(num)}
                        className={`h-8 w-8 rounded-lg border text-xs font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                          effectiveMpImposters === num
                            ? "border-[#00D6A0] bg-[#00D6A0] text-[#080D16]"
                            : "border-[#1E334D] bg-[#0D1523] text-[#A6B3C5]"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startMpRound}
                  disabled={room.players.length < 3}
                  className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] text-sm font-bold text-[#080D16] disabled:opacity-45 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {room.players.length < 3
                      ? `Need ${3 - room.players.length} more player(s) to start`
                      : "Assign Secret Roles & Start"}
                  </span>
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-[#A6B3C5] border-t border-[#1E334D] pt-4">
                Waiting for the host to start the Imposter round...
              </p>
            )}
          </div>
        ) : !inCurrentMpRound ? (
          <div className="mx-auto w-full max-w-md rounded-2xl border border-[#00D6A0]/45 bg-[#101B2B] p-6 text-center space-y-2 shadow-xl">
            <p className="text-sm font-extrabold text-[#00D6A0]">
              Joined Room — Next Round Ready!
            </p>
            <p className="text-xs text-[#A6B3C5] leading-relaxed">
              This round is already in progress. You will receive your role card automatically when the host starts the next round!
            </p>
          </div>
        ) : (
          /* Individual Player's Phone Screen (Hover on desktop / Hold on mobile to Flip) */
          <div className="mx-auto w-full max-w-md">
            <RoleRevealSurface
              flipped={mpPeeking}
              onFlipChange={setMpPeeking}
              isImposter={amImposter}
              wordEntry={mpRound.wordEntry}
              crewTheme={crewTheme}
              playerBadge={`Room ${room.roomCode} · Private Card`}
              playerName={
                room.players.find((p) => p.id === playerId)?.name || "You"
              }
              frontTitle="Hover or Hold to Reveal Role"
              frontSubtitle="Move cursor away or lift your finger to hide your secret role"
            />
          </div>
        )}

        {/* Multiplayer Reveal Imposter Dialog */}
        <Dialog
          open={showMpRevealModal}
          onOpenChange={(open) => {
            if (!open) setMpRevealOpen(false);
          }}
        >
          <DialogContent className="max-w-sm border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
              <ShieldAlert className="h-7 w-7" />
            </div>

            <DialogHeader className="space-y-1.5 text-center sm:text-center">
              <DialogTitle className="text-2xl font-black text-center">
                Imposter Revealed!
              </DialogTitle>
              <DialogDescription className="text-xs text-center text-[#A6B3C5]">
                Majority vote reached ({votes.length} / {effectiveRequiredVotes}).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 rounded-xl border border-[#1E334D] bg-[#0D1523] p-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#A6B3C5]">
                  The Imposter{imposterNames.length > 1 ? "s were" : " was"}
                </p>
                <p className="text-lg font-black text-rose-400 mt-0.5">
                  {imposterNames.join(", ") || "Unknown"}
                </p>
              </div>
              <div className="border-t border-[#1E334D] pt-2.5">
                <p className="text-[11px] uppercase tracking-wider text-[#A6B3C5]">
                  Secret Word ({mpRound?.wordEntry.topic})
                </p>
                <p className="text-base font-bold text-[#00D6A0] mt-0.5">
                  {mpRound?.wordEntry.word}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {isHost && (
                <button
                  type="button"
                  onClick={startMpRound}
                  className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#00D6A0] px-4 text-sm font-semibold text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>New Round</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitGame}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#1E334D] bg-[#0D1523] px-4 text-sm font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit</span>
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ==================== RENDER SINGLE DEVICE (PASS-AND-PLAY) ====================
  if (localStage === "setup") {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center w-full max-w-2xl mx-auto">
        <div className="flex-1 min-h-0 max-h-[680px] flex flex-col justify-between rounded-2xl border border-[#1E334D] bg-[#101B2B] p-4 sm:p-6 gap-3.5 shadow-2xl">
          <div className="shrink-0 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#1E334D] bg-[#0D1523] px-3 py-1 text-xs font-semibold text-[#70F0C4]">
              <Monitor className="h-3.5 w-3.5" />
              <span>Single Device · 3 to 15 Players</span>
            </span>
            <span className="text-xs text-[#A6B3C5]">
              {IMPOSTER_WORDS.length} secret words
            </span>
          </div>

          {/* Player Count & Imposter Count Controls */}
          <div className="shrink-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                  Players (3–15)
                </span>
                <span className="text-lg font-black text-[#F4F7FA]">
                  {playerCount}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlayerCount((c) => Math.max(3, c - 1))}
                  className="h-8 w-10 rounded-lg border border-[#1E334D] bg-[#101B2B] text-base font-bold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
                >
                  −
                </button>
                <input
                  type="range"
                  min={3}
                  max={15}
                  value={playerCount}
                  onChange={(e) => setPlayerCount(Number(e.target.value))}
                  className="flex-1 accent-[#00D6A0] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setPlayerCount((c) => Math.min(15, c + 1))}
                  className="h-8 w-10 rounded-lg border border-[#1E334D] bg-[#101B2B] text-base font-bold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                  Imposters (Max {maxLocalImposters})
                </span>
                <span className="text-lg font-black text-rose-400">
                  {effectiveLocalImposters}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={num > maxLocalImposters}
                    onClick={() => setLocalImposterCount(num)}
                    className={`h-8 w-9 rounded-lg border text-xs font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      effectiveLocalImposters === num
                        ? "border-rose-500 bg-rose-600 text-white"
                        : "border-[#1E334D] bg-[#101B2B] text-[#A6B3C5] hover:text-white"
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#718096]">
                {playerCount - effectiveLocalImposters} Crewmates ·{" "}
                {effectiveLocalImposters} Imposter
                {effectiveLocalImposters > 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {/* Editable Player Names */}
          <div className="flex-1 min-h-0 flex flex-col gap-1.5">
            <p className="shrink-0 text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
              Player Names
            </p>
            <div className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto pr-1">
              {Array.from({ length: playerCount }).map((_, idx) => (
                <Input
                  key={idx}
                  value={localNames[idx]}
                  maxLength={20}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLocalNames((prev) =>
                      prev.map((n, i) => (i === idx ? val : n))
                    );
                  }}
                  placeholder={`Player ${idx + 1}`}
                  className="h-8 text-xs"
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startLocalRound}
            className="shrink-0 w-full inline-flex h-10 sm:h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] text-sm font-bold text-[#080D16] shadow-lg shadow-[#00D6A0]/25 hover:brightness-110 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start Game &amp; Deal Secret Cards</span>
          </button>
        </div>
      </div>
    );
  }

  if (localStage === "reveal" && localRound) {
    const currentName = localRound.players[turnIndex];
    const nextName =
      turnIndex + 1 < localRound.players.length
        ? localRound.players[turnIndex + 1]
        : null;
    const isCurrentImposter = localRound.imposterIndices.includes(turnIndex);
    const crewTheme = CREW_CARD_THEMES[localRound.crewThemeIndex];

    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 w-full max-w-md mx-auto">
        <RoleRevealSurface
          flipped={isPeeking}
          onFlipChange={(next) => {
            setIsPeeking(next);
            if (next) setHasPeekedCurrent(true);
          }}
          isImposter={isCurrentImposter}
          wordEntry={localRound.wordEntry}
          crewTheme={crewTheme}
          playerBadge={`Player ${turnIndex + 1} of ${localRound.players.length}`}
          playerName={currentName}
          frontTitle="Hover or Hold to Reveal Role"
          frontSubtitle="Move cursor away or lift your finger to hide before passing"
        />

        <button
          type="button"
          disabled={!hasPeekedCurrent}
          onClick={handleContinueNextPlayer}
          className="shrink-0 w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] text-sm font-bold text-[#080D16] shadow-lg shadow-[#00D6A0]/20 transition-all hover:brightness-110 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          {nextName ? `Continue to ${nextName}` : "Finish Role Reveal"}
        </button>
      </div>
    );
  }

  // Discussion & Final Imposter Reveal Screen (Single Device)
  const imposterNames = localRound
    ? localRound.imposterIndices.map((idx) => localRound.players[idx])
    : [];
  const localStarterName = localRound
    ? localRound.players[localRound.startingPlayerIndex] ?? localRound.players[0]
    : null;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-center w-full max-w-lg mx-auto">
      <div className="rounded-2xl border border-[#1E334D] bg-[#101B2B] p-5 sm:p-7 text-center space-y-5 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#70F0C4]">
          <Users className="h-6 w-6" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-black text-[#F4F7FA]">
            Discuss &amp; Find the Imposter!
          </h2>
          <p className="text-xs sm:text-sm text-[#A6B3C5]">
            Take turns saying one clue related to the secret word, then vote out who seems suspicious.
          </p>
        </div>

        {localStarterName && (
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00D6A0]/15 border border-[#00D6A0]/40 px-4 py-1.5 text-xs font-bold text-[#00D6A0]">
              Start with {localStarterName}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => setLocalRevealOpen(true)}
            className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-bold text-white hover:bg-rose-500 cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Reveal Imposter</span>
          </button>

          <button
            type="button"
            onClick={() => setLocalStage("setup")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#1E334D] bg-[#0D1523] px-5 text-sm font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>New Round</span>
          </button>
        </div>
      </div>

      {/* Reveal Imposter Popup Dialog */}
      <Dialog open={localRevealOpen} onOpenChange={setLocalRevealOpen}>
        <DialogContent className="max-w-sm border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <DialogTitle className="text-2xl font-black text-center">
              Imposter Revealed!
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-[#A6B3C5]">
              Here is who tried to blend in this round.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 rounded-xl border border-[#1E334D] bg-[#0D1523] p-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#A6B3C5]">
                Imposter{imposterNames.length > 1 ? "s" : ""}
              </p>
              <p className="text-lg font-black text-rose-400 mt-0.5">
                {imposterNames.join(", ")}
              </p>
            </div>
            <div className="border-t border-[#1E334D] pt-2.5">
              <p className="text-[11px] uppercase tracking-wider text-[#A6B3C5]">
                Secret Word ({localRound?.wordEntry.topic})
              </p>
              <p className="text-base font-bold text-[#00D6A0] mt-0.5">
                {localRound?.wordEntry.word}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={startLocalRound}
              className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#00D6A0] px-4 text-sm font-semibold text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onExitGame}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#1E334D] bg-[#0D1523] px-4 text-sm font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Exit</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
