"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X as CloseIcon } from "lucide-react";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

export interface MultiplayerChatPayload {
  id: string;
  senderId: string;
  senderSlot: "X" | "O" | "spectator";
  senderName: string;
  text: string;
}

const QUICK_PHRASES = ["GG!", "Nice move!", "Ready!", "Let's start!"];

interface MultiplayerChatWidgetProps {
  /**
   * When true (e.g. Tic Tac Toe which displays left/right bubbles beside player cards),
   * the widget provides the Chat button & composer without duplicating toast bubbles.
   */
  hideBubbles?: boolean;
}

export function MultiplayerChatWidget({
  hideBubbles = false,
}: MultiplayerChatWidgetProps) {
  const { room, playerId, playerName, emitGameEvent, subscribeGameEvents } =
    useMultiplayer();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [bubbles, setBubbles] = useState<MultiplayerChatPayload[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const seqRef = useRef(0);

  const addEphemeralBubble = useCallback((msg: MultiplayerChatPayload) => {
    setBubbles((prev) => {
      const filtered = prev.filter((b) => b.id !== msg.id);
      return [...filtered.slice(-3), msg];
    });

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
    emitGameEvent("chat:message", payload);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      {/* Ephemeral 5-second Bubbles (Full Wrapped Text) */}
      {!hideBubbles && bubbles.length > 0 && (
        <div className="flex flex-col items-end gap-2 max-w-[280px] sm:max-w-xs">
          {bubbles.map((b) => (
            <div
              key={b.id}
              className="w-max max-w-[270px] sm:max-w-xs rounded-xl border border-[#A855F7]/60 bg-[#17102B]/95 px-3.5 py-2.5 text-left text-xs text-[#F5F0FF] shadow-xl backdrop-blur-md"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#C4A7FF] mb-0.5">
                {b.senderName}
              </p>
              <p className="whitespace-normal break-words leading-relaxed">
                {b.text}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Compact Quick Composer */}
      {open && (
        <div className="w-72 rounded-2xl border border-[#302442] bg-[#17102B] p-3.5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#F5F0FF]">
              Room Chat (5s)
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded p-0.5 text-[#A69BBE] hover:text-[#F5F0FF] cursor-pointer"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => sendMessage(phrase)}
                className="rounded-md border border-[#302442] bg-[#110D20] px-2 py-1 text-[11px] font-medium text-[#F5F0FF] hover:border-[#A855F7]/60 hover:bg-[#21183A] cursor-pointer"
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
              className="h-9 flex-1 rounded-lg border border-[#302442] bg-[#0B0718] px-3 text-xs text-[#F5F0FF] placeholder:text-[#716783] focus:border-[#A855F7] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#A855F7] text-white hover:bg-[#8B5CF6] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Simple Bottom-Right Chat Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open multiplayer chat"
        className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#A855F7] to-[#8B5CF6] px-4 text-xs font-bold text-[#F5F0FF] shadow-lg shadow-[#A855F7]/25 transition-transform hover:scale-105 cursor-pointer"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Chat</span>
      </button>
    </div>
  );
}
