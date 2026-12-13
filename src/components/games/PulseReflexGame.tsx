"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, Play, Users, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { useVisitor } from "@/components/providers/VisitorProvider";

interface TargetSpot {
  id: number;
  x: number;
  y: number;
}

const ROUND_DURATION = 20;

export function PulseReflexGame({
  onOpenFriends,
}: {
  onOpenFriends: () => void;
}) {
  const { visitorName, previousSavedName } = useVisitor();
  const {
    room,
    playerId,
    isHost,
    emitGameEvent,
    subscribeGameEvents,
  } = useMultiplayer();

  const isMultiplayer = Boolean(room && room.players.length >= 2);
  const localName = visitorName || previousSavedName || "Player";

  const [playing, setPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION);
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState<TargetSpot>({ id: 1, x: 50, y: 50 });
  const [scoresByPlayer, setScoresByPlayer] = useState<Record<string, number>>({});
  const targetCounterRef = useRef(1);

  const spawnNextTarget = useCallback((seed?: number) => {
    targetCounterRef.current += 1;
    const x = seed !== undefined ? 12 + ((seed * 37) % 76) : 12 + Math.floor(Math.random() * 76);
    const y = seed !== undefined ? 15 + ((seed * 53) % 70) : 15 + Math.floor(Math.random() * 70);
    setTarget({ id: targetCounterRef.current, x, y });
  }, []);

  const beginLocalRound = useCallback(() => {
    setScore(0);
    setTimeLeft(ROUND_DURATION);
    setPlaying(true);
    setScoresByPlayer({});
    spawnNextTarget();
  }, [spawnNextTarget]);

  useEffect(() => {
    if (!room) return;
    return subscribeGameEvents(({ event, payload }) => {
      if (event === "pulse:start") {
        beginLocalRound();
      } else if (
        event === "pulse:score" &&
        payload &&
        typeof payload === "object"
      ) {
        const data = payload as { playerId?: string; score?: number };
        if (data.playerId && typeof data.score === "number") {
          setScoresByPlayer((prev) => ({
            ...prev,
            [data.playerId!]: data.score!,
          }));
        }
      }
    });
  }, [room, subscribeGameEvents, beginLocalRound]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing]);

  const handleStart = () => {
    if (isMultiplayer) {
      if (!isHost) return;
      emitGameEvent("pulse:start", { startedAt: Date.now() });
    } else {
      beginLocalRound();
    }
  };

  const handleHitTarget = () => {
    if (!playing) return;
    const nextScore = score + 1;
    setScore(nextScore);
    spawnNextTarget();

    if (isMultiplayer && playerId) {
      emitGameEvent("pulse:score", { playerId, score: nextScore });
    }
  };

  return (
    <div className="rounded-2xl border border-[#302442] bg-[#17102B] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#302442] pb-4">
        <div className="flex items-center gap-2.5">
          {isMultiplayer ? (
            <Badge variant="green" className="gap-1.5">
              <Users className="h-3 w-3" />
              Room {room?.roomCode} · Live Reflex Duel
            </Badge>
          ) : (
            <Badge variant="red" className="gap-1.5">
              <Crosshair className="h-3 w-3" />
              Solo Precision Drill
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isMultiplayer && (
            <Button variant="secondary" size="sm" onClick={onOpenFriends}>
              <Users className="h-3.5 w-3.5 text-[#C4A7FF]" />
              <span>Challenge Friends</span>
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleStart}
            disabled={playing || (isMultiplayer && !isHost)}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>
              {playing
                ? `${timeLeft}s Remaining`
                : isMultiplayer && !isHost
                  ? "Host Starts Round"
                  : "Start 20s Round"}
            </span>
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#302442] bg-[#0B0718] px-4 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#A69BBE]">
            Player
          </p>
          <p className="truncate text-sm font-bold text-[#F5F0FF]">{localName}</p>
        </div>
        <div className="rounded-xl border border-[#302442] bg-[#0B0718] px-4 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#A69BBE]">
            Targets Locked
          </p>
          <p className="text-xl font-black text-[#C4A7FF]">{score}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#302442] bg-[#0B0718] px-4 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#A69BBE]">
            Timer
          </p>
          <p className="text-xl font-black text-[#A855F7]">{timeLeft}s</p>
        </div>
      </div>

      {/* Arena Box */}
      <div className="relative h-72 sm:h-80 w-full overflow-hidden rounded-xl border border-[#302442] bg-[#0B0718] select-none">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at center, #302442 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {playing ? (
          <button
            key={target.id}
            type="button"
            onClick={handleHitTarget}
            aria-label="Lock target"
            style={{ left: `${target.x}%`, top: `${target.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#A855F7] bg-[#A855F7]/20 text-[#A855F7] shadow-lg shadow-[#A855F7]/30 transition-transform active:scale-90 cursor-crosshair"
          >
            <span className="h-4 w-4 rounded-full bg-[#A855F7]" />
          </button>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
            <Trophy className="h-8 w-8 text-[#C4A7FF]" />
            <p className="text-base font-bold text-[#F5F0FF]">
              {timeLeft === 0
                ? `Round Complete — ${score} Targets Locked!`
                : "Ready inside the Reflex Chamber"}
            </p>
            <p className="text-xs text-[#A69BBE]">
              Click targets as fast as possible before the 20-second timer expires.
            </p>
          </div>
        )}
      </div>

      {/* Live Room Standings */}
      {isMultiplayer && room && (
        <div className="rounded-xl border border-[#302442] bg-[#0B0718] p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A69BBE]">
            Live Room Standings
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-[#302442] bg-[#17102B] px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[#F5F0FF]">{p.name}</span>
                <span className="font-mono font-bold text-[#C4A7FF]">
                  {scoresByPlayer[p.id] ?? 0} hits
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
