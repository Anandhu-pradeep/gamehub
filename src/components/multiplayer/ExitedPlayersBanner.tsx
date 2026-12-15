"use client";

import React from "react";
import { UserMinus } from "lucide-react";
import { ExitedRoomPlayer } from "@/types/multiplayer";

export function ExitedPlayersBanner({
  exitedPlayers,
}: {
  exitedPlayers?: ExitedRoomPlayer[];
}) {
  if (!exitedPlayers || exitedPlayers.length === 0) {
    return null;
  }

  return (
    <div className="shrink-0 mb-2 flex flex-wrap items-center justify-center gap-1.5 rounded-[12px] border border-[#FB7185]/30 bg-[#FB7185]/10 px-3 py-1.5 text-[11px] text-[#F4F7FA]">
      <span className="inline-flex items-center gap-1.5 font-semibold text-[#FB7185]">
        <UserMinus className="h-3.5 w-3.5 shrink-0" />
        <span>Exited the game:</span>
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {exitedPlayers.map((player) => (
          <span
            key={player.id}
            className="rounded-[8px] border border-[#FB7185]/35 bg-[#080D16]/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#F4F7FA]"
          >
            {player.name}
          </span>
        ))}
      </div>
    </div>
  );
}
