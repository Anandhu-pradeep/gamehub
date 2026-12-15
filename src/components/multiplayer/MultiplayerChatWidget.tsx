"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, MessageCircle, Send, X as CloseIcon } from "lucide-react";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { cn } from "@/lib/utils";

export interface MultiplayerChatPayload {
  id: string;
  senderId: string;
  senderSlot: "X" | "O" | "spectator";
  senderName: string;
  text: string;
}

const QUICK_PHRASES = ["GG!", "Nice move!", "Ready!", "Let's start!"];

interface MultiplayerChatWidgetProps {
  hideBubbles?: boolean;
  className?: string;
}

export function MultiplayerChatWidget({
  hideBubbles = false,
  className,
}: MultiplayerChatWidgetProps) {
  const { room, playerId, playerName, emitGameEvent, subscribeGameEvents } =
    useMultiplayer();

  const [open, setOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [input, setInput] = useState("");
  const [bubbles, setBubbles] = useState<MultiplayerChatPayload[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const seqRef = useRef(0);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const addEphemeralBubble = useCallback((msg: MultiplayerChatPayload) => {
    setBubbles((prev) => {
      const filtered = prev.filter((b) => b.id !== msg.id);
      return [...filtered.slice(-2), msg];
    });

    if (!openRef.current) {
      setHasUnread(true);
    }

    const existing = timersRef.current.get(msg.id);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== msg.id));
      timersRef.current.delete(msg.id);
    }, 5000);

    timersRef.current.set(msg.id, timer);
  }, []);

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      for (const timer of map.values()) {
        clearTimeout(timer);
      }
      map.clear();
    };
  }, []);

  useEffect(() => {
    if (!room) return;
    return subscribeGameEvents(
      ({ event, payload }) => {
        if (event === "chat:message" && payload && typeof payload === "object") {
          const msg = payload as MultiplayerChatPayload;
          if (msg.id && msg.text && !hideBubbles) {
            addEphemeralBubble(msg);
          }
        }
      },
      { replayHistory: false }
    );
  }, [room, hideBubbles, subscribeGameEvents, addEphemeralBubble]);

  if (!room) return null;

  const myIndex = room.players.findIndex((p) => p.id === playerId);
  const senderSlot: "X" | "O" | "spectator" =
    myIndex === 0 ? "X" : myIndex === 1 ? "O" : "spectator";
  const resolvedName =
    playerName ||
    room.players.find((p) => p.id === playerId)?.name ||
    "Player";

  const sendMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    seqRef.current += 1;
    const payload: MultiplayerChatPayload = {
      id: `mpchat-${playerId || "p"}-${seqRef.current}`,
      senderId: playerId || "",
      senderSlot,
      senderName: resolvedName,
      text: text.slice(0, 140),
    };

    setInput("");
    setOpen(false);
    setHasUnread(false);
    emitGameEvent("chat:message", payload);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {/* Ephemeral 5-second Bubbles positioned cleanly near top-right without blocking the board */}
      {!hideBubbles && bubbles.length > 0 && (
        <div className="pointer-events-none fixed top-14 right-3 z-40 flex flex-col items-end gap-1.5 max-w-[260px] sm:max-w-xs">
          {bubbles.map((b) => (
            <div
              key={b.id}
              className="w-max max-w-[250px] sm:max-w-xs rounded-[14px] border border-[#00D6A0]/45 bg-[#101B2B]/95 px-3 py-2 text-left text-xs text-[#F4F7FA] shadow-xl backdrop-blur-md"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00D6A0] mb-0.5">
                {b.senderName}
              </p>
              <p className="whitespace-normal break-words leading-relaxed">
                {b.text}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Hidden Right-Side Edge Handle + Touch Popup Composer */}
      <div
        className={cn(
          "fixed right-0 top-1/2 -translate-y-1/2 z-40 flex items-center",
          className
        )}
      >
        {open ? (
          <div className="mr-3 w-[min(calc(100vw-1.5rem),20rem)] rounded-[20px] border border-white/15 bg-[#0D1523]/96 p-4 shadow-2xl shadow-black/70 backdrop-blur-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-heading text-xs font-bold text-[#F4F7FA]">
                <MessageCircle className="h-3.5 w-3.5 text-[#00D6A0]" />
                <span>Room Chat (5s)</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1 text-[#A6B3C5] hover:bg-[#142638] hover:text-[#F4F7FA] cursor-pointer"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => sendMessage(phrase)}
                  className="rounded-[10px] border border-white/10 bg-[#101B2B] px-2.5 py-1 text-[11px] font-medium text-[#F4F7FA] hover:border-[#00D6A0]/45 hover:bg-[#142638] cursor-pointer"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={140}
                placeholder="Type message..."
                className="h-10 flex-1 rounded-[10px] border border-white/12 bg-[#080D16] px-3 text-xs text-[#F4F7FA] placeholder:text-[#718096] focus:border-[#00D6A0] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-r from-[#00D6A0] to-[#00C8D7] text-[#080D16] hover:brightness-110 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setHasUnread(false);
            }}
            aria-label="Open multiplayer chat"
            title="Room Chat"
            className="group relative flex flex-col items-center justify-center gap-1 rounded-l-[14px] border border-r-0 border-[#00D6A0]/40 bg-[#101B2B]/85 px-1.5 py-3 text-[#00D6A0] shadow-lg shadow-black/50 backdrop-blur-xl transition-all hover:bg-[#142638] hover:px-2.5 cursor-pointer"
          >
            {hasUnread && (
              <span className="absolute left-1 top-1.5 h-2 w-2 rounded-full bg-[#00D6A0] animate-pulse" />
            )}
            <ChevronLeft className="h-3.5 w-3.5 text-[#A6B3C5] group-hover:text-[#00D6A0]" />
            <MessageCircle className="h-4 w-4" />
          </button>
        )}
      </div>
    </>
  );
}
