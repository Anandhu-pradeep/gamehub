"use client";

import React from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Game } from "@/data/games";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useVisitor } from "@/components/providers/VisitorProvider";

export function ExternalGameView({ game }: { game: Game }) {
  const { trackGameLaunch } = useVisitor();

  const handleLaunchExternal = () => {
    trackGameLaunch(game);
    window.open(game.gameUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-6 sm:p-8 space-y-5 backdrop-blur-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Badge variant="muted" className="gap-1.5">
            <ExternalLink className="h-3 w-3 text-[#00C8D7]" />
            External Browser Game
          </Badge>
          <h2 className="font-heading text-xl font-bold text-[#F4F7FA]">
            Hosted Outside GameHub
          </h2>
          <p className="text-sm text-[#A6B3C5] max-w-xl">
            For security and full-screen compatibility, external titles open in a
            dedicated browser tab instead of embedding unverified third-party iframes.
          </p>
        </div>

        <Button size="lg" onClick={handleLaunchExternal} className="shrink-0 gap-2">
          <ExternalLink className="h-4 w-4" />
          <span>Launch External Game</span>
        </Button>
      </div>

      <div className="flex items-center gap-2.5 rounded-[14px] border border-white/10 bg-[#080D16]/85 px-4 py-3 text-xs text-[#A6B3C5]">
        <ShieldCheck className="h-4 w-4 text-[#00D6A0] shrink-0" />
        <span className="truncate">
          Verified HTTPS destination:{" "}
          <span className="font-stats text-[#F4F7FA]">{game.gameUrl}</span>
        </span>
      </div>
    </div>
  );
}
