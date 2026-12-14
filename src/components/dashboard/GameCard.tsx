"use client";

import React from "react";
import Link from "next/link";
import { Play, ExternalLink, Users } from "lucide-react";
import { Game } from "@/data/games";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface GameCardProps {
  game: Game;
  index?: number;
  onPlayGame: (game: Game) => void;
}

export function GameCard({ game, onPlayGame }: GameCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#302442] bg-[#17102B] transition-all duration-200 hover:-translate-y-1 hover:border-[#A855F7]/80 hover:bg-[#21183A]/90 hover:shadow-xl hover:shadow-[#A855F7]/10">
      {/* Landscape Game Artwork */}
      <Link
        href={`/games/${game.slug}`}
        className="relative aspect-video w-full overflow-hidden bg-[#0B0718] block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#17102B] via-transparent to-black/25" />

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          <Badge variant="default" className="backdrop-blur-md">
            {game.category}
          </Badge>
          {game.multiplayerSupport && (
            <Badge variant="green" className="backdrop-blur-md gap-1">
              <Users className="h-2.5 w-2.5" />
              Multiplayer
            </Badge>
          )}
        </div>

        {game.gameType === "external" && (
          <div className="absolute right-2.5 top-2.5">
            <Badge variant="muted" className="backdrop-blur-md">
              <ExternalLink className="h-2.5 w-2.5" />
              External
            </Badge>
          </div>
        )}
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div className="space-y-1.5">
          <Link href={`/games/${game.slug}`} className="block">
            <h3 className="line-clamp-1 text-base font-bold text-[#F5F0FF] group-hover:text-[#C4A7FF] transition-colors">
              {game.title}
            </h3>
          </Link>
          <p className="text-xs font-medium text-[#A69BBE]">
            by{" "}
            <span className="text-[#F5F0FF]/90">
              {game.slug === "find-the-person"
                ? "Daril Tom"
                : game.slug === "police-and-robber"
                  ? "Lamees Jaleel"
                  : game.authorName}
            </span>
          </p>
          <p className="line-clamp-2 text-xs text-[#A69BBE] leading-relaxed">
            {game.description}
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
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
          <Button size="sm" variant="secondary" asChild>
            <Link href={`/games/${game.slug}`}>Details</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
