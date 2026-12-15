"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Info, Play, Users } from "lucide-react";
import { Game } from "@/data/games";
import { getAuthorCreditLabel, getPlayerCountLabel } from "@/lib/game-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface GameCardProps {
  game: Game;
  index?: number;
  onPlayGame: (game: Game) => void;
}

export function GameCard({ game, onPlayGame }: GameCardProps) {
  const playerCount = getPlayerCountLabel(game);
  const credit = getAuthorCreditLabel(game);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[18px] border border-white/10 bg-[#101B2B]/90 backdrop-blur-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#00D6A0]/45 hover:bg-[#121E2E] hover:shadow-xl hover:shadow-[#00D6A0]/10">
      {/* Landscape Artwork */}
      <Link
        href={`/games/${game.slug}`}
        className="relative aspect-video w-full overflow-hidden bg-[#080D16] block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101B2B] via-transparent to-black/20" />

        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          <Badge variant="default" className="backdrop-blur-md text-[10px] px-2 py-0.5">
            {game.category}
          </Badge>
          {game.multiplayerSupport && (
            <Badge variant="green" className="backdrop-blur-md gap-1 text-[10px] px-2 py-0.5">
              <Users className="h-2.5 w-2.5" />
              <span className="hidden sm:inline">Multiplayer</span>
              <span className="sm:hidden">MP</span>
            </Badge>
          )}
        </div>

        {game.gameType === "external" && (
          <div className="absolute right-2 top-2">
            <Badge variant="muted" className="backdrop-blur-md text-[10px] px-2 py-0.5">
              <ExternalLink className="h-2.5 w-2.5" />
              <span className="hidden sm:inline">External</span>
            </Badge>
          </div>
        )}
      </Link>

      {/* Card Content */}
      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4 gap-2.5">
        <div className="space-y-1">
          <Link href={`/games/${game.slug}`} className="block">
            <h3 className="font-heading line-clamp-1 text-sm sm:text-base font-bold text-[#F4F7FA] group-hover:text-[#00D6A0] transition-colors">
              {game.title}
            </h3>
          </Link>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A6B3C5]">
            <span className="inline-flex items-center gap-1 font-stats font-medium text-[#70F0C4]">
              <Users className="h-3 w-3 shrink-0" />
              <span>{playerCount}</span>
            </span>
            <span className="text-[#718096]">·</span>
            <span className="truncate text-[#A6B3C5]">by {credit}</span>
          </div>

          <p className="hidden sm:line-clamp-2 text-xs text-[#A6B3C5] leading-relaxed pt-0.5">
            {game.description}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pt-0.5">
          <Button
            size="sm"
            onClick={() => onPlayGame(game)}
            className="flex-1 gap-1.5"
          >
            {game.gameType === "external" ? (
              <ExternalLink className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            <span>{game.gameType === "external" ? "Open" : "Play"}</span>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            asChild
            aria-label={`View ${game.title} details`}
            className="px-2.5 sm:px-3"
          >
            <Link href={`/games/${game.slug}`}>
              <Info className="h-3.5 w-3.5 sm:hidden" />
              <span className="hidden sm:inline">Details</span>
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
