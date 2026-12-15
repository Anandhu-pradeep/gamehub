"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Layers,
  Loader2,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import {
  DonkeyActionPayload,
  DonkeyClientView,
  TablePlay,
  formatSuitSymbol,
} from "@/game/donkey-master/types";
import { CardBackFan, PlayingCard } from "@/game/donkey-master/PlayingCard";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DonkeyMasterGameProps {
  onExitGame: () => void;
}

interface TrickTransitionFx {
  key: number;
  mode: "fold" | "pickup";
  cards: TablePlay[];
  label: string;
}

export function DonkeyMasterGame({ onExitGame }: DonkeyMasterGameProps) {
  const {
    room,
    playerId,
    isHost,
    sendServerAction,
    subscribeServerChannel,
  } = useMultiplayer();

  const [view, setView] = useState<DonkeyClientView | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [transitionFx, setTransitionFx] = useState<TrickTransitionFx | null>(
    null
  );
  const [newCardIds, setNewCardIds] = useState<string[]>([]);

  const prevViewRef = useRef<DonkeyClientView | null>(null);
  const fxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const newCardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
      if (newCardTimerRef.current) clearTimeout(newCardTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!room) return;
    return subscribeServerChannel<DonkeyClientView>(
      "donkey:state",
      (nextView) => {
        const prev = prevViewRef.current;

        // Detect newly received cards in hand (getting cards from Vettu pickup)
        if (prev && prev.phase === "playing" && nextView.trickNumber > 0) {
          const prevHandSet = new Set(prev.myHand.map((c) => c.id));
          const added = nextView.myHand
            .filter((c) => !prevHandSet.has(c.id))
            .map((c) => c.id);
          if (added.length > 0 && nextView.myHand.length > prev.myHand.length) {
            setNewCardIds(added);
            if (newCardTimerRef.current) clearTimeout(newCardTimerRef.current);
            newCardTimerRef.current = setTimeout(() => {
              setNewCardIds([]);
            }, 2400);
          }
        } else if (nextView.trickNumber <= 1 && prev?.phase !== "playing") {
          setNewCardIds([]);
        }

        // Detect trick fold/clear or Vettu pile pickup animation
        if (
          prev &&
          prev.tablePile.length > 0 &&
          nextView.tablePile.length === 0 &&
          nextView.trickNumber !== prev.trickNumber
        ) {
          const isCut = Boolean(nextView.lastEventText?.startsWith("VETTU!"));
          setTransitionFx({
            key: Date.now(),
            mode: isCut ? "pickup" : "fold",
            cards: prev.tablePile,
            label: isCut
              ? nextView.lastEventText || "Pile picked up!"
              : "Trick cleared & folded!",
          });
          if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
          fxTimerRef.current = setTimeout(() => {
            setTransitionFx(null);
          }, 850);
        }

        prevViewRef.current = nextView;
        setView(nextView);
        setActionError(null);
      },
      "donkey:request_state"
    );
  }, [room, subscribeServerChannel]);

  if (!room) return null;

  const dispatchAction = async (action: DonkeyActionPayload) => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    const res = await sendServerAction("donkey:action", action);
    setSubmitting(false);
    if (!res?.ok && res?.error) {
      setActionError(res.error);
    }
  };

  if (!view) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[#1E334D] bg-[#101B2B] p-8 text-center space-y-3 shadow-2xl">
        <Loader2 className="h-7 w-7 animate-spin text-[#00D6A0] mx-auto" />
        <p className="text-sm font-semibold text-[#F4F7FA]">
          Dealing Donkey Master table...
        </p>
      </div>
    );
  }

  if (view.phase === "waiting_players") {
    return (
      <div className="mx-auto w-full max-w-lg rounded-2xl border border-[#1E334D] bg-[#101B2B] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <Badge variant="green">
          Room {room.roomCode} · {room.players.length} / 7 Players
        </Badge>
        <div className="space-y-1.5">
          <h2 className="text-xl font-black text-[#F4F7FA]">
            Waiting for Players (Min 3)
          </h2>
          <p className="text-xs sm:text-sm text-[#A6B3C5]">
            Indian Donkey Master requires 3 to 7 players. Share room code{" "}
            <span className="font-mono font-bold text-[#F4F7FA]">
              {room.roomCode}
            </span>{" "}
            — the 52-card deck deals automatically once 3 players are seated!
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

  const playableSet = new Set(view.playableCardIds);
  const newCardSet = new Set(newCardIds);
  const isMyTurn =
    view.phase === "playing" &&
    view.isParticipant &&
    view.currentTurnPlayerId === playerId;
  const currentTurnPlayer = view.players.find(
    (p) => p.id === view.currentTurnPlayerId
  );
  const selfSummary = view.players.find((p) => p.id === playerId);
  const opponents = view.isParticipant
    ? view.players.filter((p) => p.id !== playerId)
    : view.players;

  const winnerPlayer = view.players.find((p) => p.id === view.winnerId);
  const donkeyPlayer = view.players.find((p) => p.id === view.donkeyId);

  const hasLeadCards =
    Boolean(view.leadSuit) &&
    view.myHand.some((c) => c.suit === view.leadSuit);

  const turnPrompt = (() => {
    if (view.phase === "finished") return "Match Complete";
    if (!view.isParticipant) {
      return `Spectating · ${currentTurnPlayer?.name || "Player"}'s turn`;
    }
    if (!isMyTurn) {
      return `Waiting for ${currentTurnPlayer?.name || "opponent"}...`;
    }
    if (view.trickNumber === 1 && view.tablePile.length === 0) {
      return "Play A♠ to open Trick 1";
    }
    if (!view.leadSuit || view.tablePile.length === 0) {
      return "Your Turn — Lead any card";
    }
    if (hasLeadCards) {
      return `Your Turn — Follow ${formatSuitSymbol(view.leadSuit)}`;
    }
    return `Void in ${formatSuitSymbol(view.leadSuit)} — Play any card to CUT!`;
  })();

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2.5 w-full max-w-6xl mx-auto">
      {/* Compact Top Status Bar */}
      <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3 py-1.5 sm:px-4 sm:py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Badge variant="violet">Room {room.roomCode}</Badge>
          <Badge variant="muted" className="gap-1">
            <Layers className="h-3 w-3" />
            Trick #{view.trickNumber} · {view.discardedCount} Cleared
          </Badge>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            view.phase === "finished"
              ? "bg-[#00D6A0]/20 text-[#00D6A0]"
              : isMyTurn
                ? "bg-[#00D6A0]/20 text-[#00D6A0] ring-1 ring-[#00D6A0]/50"
                : "border border-[#1E334D] bg-[#0D1523] text-[#70F0C4]"
          }`}
        >
          {turnPrompt}
        </span>
      </div>

      {actionError && (
        <div className="shrink-0 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-1.5 text-xs text-[#FB7185] flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Compact Opponents Seating Strip */}
      <div className="shrink-0 grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
        {opponents.map((opp) => {
          const isTurn =
            view.phase === "playing" && view.currentTurnPlayerId === opp.id;
          return (
            <motion.div
              key={opp.id}
              layout
              className={`rounded-lg sm:rounded-xl border p-1.5 sm:p-2.5 flex flex-col justify-between gap-1 transition-colors ${
                opp.isDonkey
                  ? "border-rose-500/70 bg-rose-950/30"
                  : opp.isSafe
                    ? "border-[#00D6A0]/50 bg-[#11241E]/80"
                    : isTurn
                      ? "border-[#00D6A0] bg-[#121E2E] ring-2 ring-[#00D6A0]/35"
                      : "border-[#1E334D] bg-[#101B2B]"
              } ${opp.disconnected ? "opacity-50" : ""}`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-full bg-[#00D6A0]/20 border border-[#00D6A0]/40 text-[10px] font-black text-[#080D16]">
                    {opp.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-[#F4F7FA] leading-tight">
                      {opp.name}
                    </p>
                    <motion.p
                      key={opp.cardCount}
                      initial={{ scale: 1.25, color: "#70F0C4" }}
                      animate={{ scale: 1, color: "#A6B3C5" }}
                      className="text-[9px] sm:text-[10px] leading-tight"
                    >
                      {opp.disconnected
                        ? "Left"
                        : opp.isSafe
                          ? `Safe #${opp.safeRank}`
                          : `${opp.cardCount} cards`}
                    </motion.p>
                  </div>
                </div>
                {opp.isHost && (
                  <Crown className="h-3 w-3 text-[#00D6A0] shrink-0" />
                )}
              </div>

              <div className="hidden sm:flex items-center justify-between">
                {opp.isSafe ? (
                  <span className="inline-flex items-center gap-1 rounded bg-[#00D6A0]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#00D6A0]">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    SAFE
                  </span>
                ) : opp.isDonkey ? (
                  <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                    <ShieldAlert className="h-2.5 w-2.5" />
                    DONKEY
                  </span>
                ) : (
                  <CardBackFan count={opp.cardCount} />
                )}

                {isTurn && (
                  <span className="rounded bg-[#00D6A0] px-1.5 py-0.5 text-[8px] font-extrabold uppercase text-[#080D16] animate-pulse">
                    Turn
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Adaptive Center Felt Card Table (Fills Remaining Middle Height Cleanly) */}
      <div className="flex-1 min-h-0 relative overflow-hidden rounded-2xl border-2 border-[#1E334D] bg-[radial-gradient(ellipse_at_center,_#18362B_0%,_#0D1523_58%,_#080D16_100%)] p-3 sm:p-5 flex flex-col justify-between shadow-2xl">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 sm:py-1 font-semibold text-[#F4F7FA]">
            <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#00D6A0]" />
            <span>Center Pile ({view.tablePile.length})</span>
          </span>

          {view.leadSuit && (
            <span className="rounded-full border border-[#00D6A0]/40 bg-[#101B2B]/90 px-2.5 py-0.5 sm:py-1 font-bold text-[#70F0C4]">
              Led: {formatSuitSymbol(view.leadSuit)}{" "}
              <span className="capitalize">{view.leadSuit}</span>
            </span>
          )}
        </div>

        {/* Center Cards + Folding / Getting Cards Transition Animation */}
        <div className="relative flex-1 min-h-0 flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-1">
          <AnimatePresence mode="popLayout">
            {transitionFx ? (
              <motion.div
                key={transitionFx.key}
                initial={{ scale: 1, opacity: 1, y: 0 }}
                animate={
                  transitionFx.mode === "fold"
                    ? { scale: 0.45, opacity: 0, x: 180, y: -24, rotate: 14 }
                    : { scale: 0.55, opacity: 0, y: 80, rotate: -8 }
                }
                transition={{ duration: 0.72, ease: "easeInOut" }}
                className="flex flex-col items-center gap-2"
              >
                <div className="flex items-center -space-x-3">
                  {transitionFx.cards.map((play) => (
                    <PlayingCard key={play.card.id} card={play.card} compact />
                  ))}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold shadow-lg ${
                    transitionFx.mode === "pickup"
                      ? "bg-rose-600/90 text-white"
                      : "bg-[#00D6A0]/90 text-[#080D16]"
                  }`}
                >
                  {transitionFx.label}
                </span>
              </motion.div>
            ) : view.tablePile.length === 0 ? (
              <motion.div
                key="empty-table"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center space-y-1 text-xs text-[#A6B3C5]"
              >
                <p className="font-semibold text-[#F4F7FA]/85">
                  {view.trickNumber === 1
                    ? "Trick #1 awaits A♠"
                    : `Trick #${view.trickNumber} — ${currentTurnPlayer?.name || "Leader"} to lead`}
                </p>
                {view.lastEventText && (
                  <p className="text-[11px] text-[#70F0C4]">
                    <Sparkles className="inline h-3 w-3 mr-1" />
                    {view.lastEventText}
                  </p>
                )}
              </motion.div>
            ) : (
              view.tablePile.map((play) => (
                <PlayingCard
                  key={`${view.trickNumber}-${play.card.id}`}
                  card={play.card}
                  labelBelow={play.playerName}
                />
              ))
            )}
          </AnimatePresence>
        </div>

        <div className="shrink-0 text-[10px] sm:text-[11px] text-[#A6B3C5]/80 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1.5">
          <span>Empty hand = SAFE</span>
          <span>Last holding cards = Donkey</span>
        </div>
      </div>

      {/* Current Player Animated Hand (Non-Scrollable Compact Rows) */}
      {view.isParticipant ? (
        <div className="shrink-0 rounded-2xl border border-[#1E334D] bg-[#101B2B] px-3 py-2.5 sm:px-4 sm:py-3 space-y-2 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#F4F7FA]">
                Your Hand ({view.myHand.length})
              </span>
              {selfSummary?.isSafe && (
                <Badge variant="green">Safe #{selfSummary.safeRank}</Badge>
              )}
              {newCardIds.length > 0 && (
                <Badge variant="red">+{newCardIds.length} Picked</Badge>
              )}
            </div>
            {isMyTurn && (
              <span className="text-[11px] text-[#00D6A0] font-semibold">
                {view.playableCardIds.length} playable
              </span>
            )}
          </div>

          {view.myHand.length === 0 ? (
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-xl border border-[#00D6A0]/40 bg-[#00D6A0]/10 py-4 text-center text-xs sm:text-sm font-bold text-[#00D6A0]"
            >
              You emptied your hand! You are SAFE from being the Donkey!
            </motion.div>
          ) : (
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1 sm:gap-1.5">
              <AnimatePresence mode="popLayout">
                {view.myHand.map((card) => {
                  const isPlayable =
                    isMyTurn && playableSet.has(card.id) && !submitting;
                  const dimmed = isMyTurn && !playableSet.has(card.id);
                  return (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      compact
                      isNew={newCardSet.has(card.id)}
                      playable={isPlayable}
                      dimmed={dimmed}
                      onClick={() => {
                        if (isPlayable) {
                          dispatchAction({ type: "play_card", cardId: card.id });
                        }
                      }}
                    />
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      ) : (
        <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] p-3 text-center text-xs text-[#A6B3C5]">
          You are spectating this room. Player hands are private.
        </div>
      )}

      {/* Match Results / Donkey Announcement Modal */}
      <Dialog open={view.phase === "finished"}>
        <DialogContent className="max-w-md border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/50 bg-amber-500/15 text-amber-300">
            <Trophy className="h-7 w-7" />
          </div>

          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <DialogTitle className="text-2xl font-black text-center">
              {donkeyPlayer
                ? `${donkeyPlayer.name} is the DONKEY!`
                : "Match Complete!"}
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-[#A6B3C5]">
              {winnerPlayer
                ? `${winnerPlayer.name} emptied their hand 1st and won the round.`
                : "Round finished."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 rounded-xl border border-[#1E334D] bg-[#0D1523] p-4 text-left">
            {view.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between text-xs py-1 border-b last:border-b-0 border-[#1E334D]/60"
              >
                <span className="font-bold text-[#F4F7FA]">
                  {p.name}
                  {p.id === playerId ? " (You)" : ""}
                </span>
                {p.isDonkey ? (
                  <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-300">
                    DONKEY ({p.cardCount} cards left)
                  </span>
                ) : p.isSafe ? (
                  <span className="rounded-full bg-[#00D6A0]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#00D6A0]">
                    SAFE #{p.safeRank}
                  </span>
                ) : (
                  <span className="text-[#718096]">Left</span>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            {isHost && (
              <button
                type="button"
                onClick={() => dispatchAction({ type: "new_match" })}
                className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#00D6A0] px-4 text-sm font-semibold text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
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
