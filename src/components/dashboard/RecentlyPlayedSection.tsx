"use client";

import React from "react";
import Link from "next/link";
import { Play, ExternalLink, Clock, ArrowRight, Gamepad2 } from "lucide-react";
import { Game } from "@/data/games";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { Button } from "@/components/ui/button";

interface RecentlyPlayedSectionProps {
  games: Game[];
  onPlayGame: (game: Game) => void;
}

function formatLastPlayed(timestamp: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function RecentlyPlayedSection({
  games,
  onPlayGame,
}: RecentlyPlayedSectionProps) {
  const { recentlyPlayed } = useVisitor();

  const recentGames = recentlyPlayed
    .map((entry) => {
      const match = games.find(
        (g) => g.id === entry.id || g.slug === entry.slug
      );
      return match ? { game: match, launchedAt: entry.launchedAt } : null;
    })
    .filter((item): item is { game: Game; launchedAt: number } => item !== null)
    .slice(0, 10);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 text-[#00C8D7]" />
          <h2 className="font-heading text-lg font-bold tracking-tight text-[#F4F7FA]">
            Recently Played
          </h2>
        </div>

        <Link
          href="/recently-played"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D6A0] hover:text-[#70F0C4] transition-colors"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recentGames.length === 0 ? (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[18px] border border-white/10 bg-[#101B2B]/70 px-5 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-white/10 bg-[#142638] text-[#00D6A0]">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#F4F7FA]">
                No recently played games yet
              </p>
              <p className="text-xs text-[#A6B3C5]">
                Launch any title below and your recent sessions will appear right here.
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/games">Browse Catalogue</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {recentGames.slice(0, 4).map(({ game, launchedAt }) => (
            <div
              key={game.id}
              className="group flex items-center justify-between gap-3 rounded-[16px] border border-white/10 bg-[#101B2B]/90 p-2.5 transition-all hover:border-[#00D6A0]/45 hover:bg-[#121E2E]"
            >
              <Link
                href={`/games/${game.slug}`}
                className="flex items-center gap-3 min-w-0 flex-1"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={game.thumbnailUrl}
                  alt={game.title}
                  loading="lazy"
                  className="h-14 w-20 rounded-[10px] object-cover bg-[#080D16] shrink-0"
                />
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-bold text-[#F4F7FA] group-hover:text-[#00D6A0] transition-colors">
                    {game.title}
                  </p>
                  <p className="truncate text-[11px] font-stats text-[#A6B3C5]">
                    Played {formatLastPlayed(launchedAt)}
                  </p>
                </div>
              </Link>

              <Button
                size="sm"
                onClick={() => onPlayGame(game)}
                className="shrink-0 gap-1"
              >
                {game.gameType === "external" ? (
                  <ExternalLink className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                <span>Play</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
