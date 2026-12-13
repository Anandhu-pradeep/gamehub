"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Game } from "@/data/games";
import { PageShell } from "@/components/layout/PageShell";
import { RecentlyPlayedSection } from "@/components/dashboard/RecentlyPlayedSection";
import { GameCard } from "@/components/dashboard/GameCard";
import { CategoryCards } from "@/components/dashboard/CategoryCards";
import { useVisitor } from "@/components/providers/VisitorProvider";

interface DashboardClientProps {
  initialGames: Game[];
}

export function DashboardClient({ initialGames }: DashboardClientProps) {
  const router = useRouter();
  const { trackGameLaunch } = useVisitor();

  const handlePlayGame = (game: Game) => {
    trackGameLaunch(game);
    if (game.gameType === "external") {
      window.open(game.gameUrl, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(`/games/${game.slug}`);
  };

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-[1440px] space-y-11 px-4 py-7 sm:px-6 lg:px-8">
        {/* Recently Played */}
        <RecentlyPlayedSection
          games={initialGames}
          onPlayGame={handlePlayGame}
        />

        {/* Discover Games Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#F5F0FF]">
                Discover Games
              </h2>
              <p className="text-xs text-[#A69BBE]">
                Curated browser titles ready to launch
              </p>
            </div>

            <Link
              href="/games"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C4A7FF] hover:text-[#F5F0FF] transition-colors"
            >
              <span>All Games ({initialGames.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {initialGames.map((game, idx) => (
              <GameCard
                key={game.id}
                game={game}
                index={idx}
                onPlayGame={handlePlayGame}
              />
            ))}
          </div>
        </section>

        {/* Popular Categories */}
        <CategoryCards games={initialGames} />
      </main>
    </PageShell>
  );
}
