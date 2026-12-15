"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { GAME_CATEGORIES, Game } from "@/data/games";
import { filterGames, isGamePlayableInternally } from "@/lib/game-utils";
import { PageShell } from "@/components/layout/PageShell";
import { RecentlyPlayedSection } from "@/components/dashboard/RecentlyPlayedSection";
import { GameCard } from "@/components/dashboard/GameCard";
import { CategoryCards } from "@/components/dashboard/CategoryCards";
import { PlayModeDialog } from "@/components/games/PlayModeDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useVisitor } from "@/components/providers/VisitorProvider";

interface DashboardClientProps {
  initialGames: Game[];
}

export function DashboardClient({ initialGames }: DashboardClientProps) {
  const router = useRouter();
  const { trackGameLaunch } = useVisitor();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedPlayGame, setSelectedPlayGame] = useState<Game | null>(null);

  const handlePlayGame = (game: Game) => {
    trackGameLaunch(game);
    if (game.gameType === "external") {
      window.open(game.gameUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (isGamePlayableInternally(game)) {
      setSelectedPlayGame(game);
      return;
    }
    router.push(`/games/${game.slug}`);
  };

  const filteredGames = useMemo(
    () => filterGames(initialGames, searchQuery, selectedCategory),
    [initialGames, searchQuery, selectedCategory]
  );

  const categories = ["All", ...GAME_CATEGORIES];

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-[1440px] space-y-9 sm:space-y-11 px-4 py-5 sm:py-7 sm:px-6 lg:px-8">
        {/* Recently Played */}
        <RecentlyPlayedSection
          games={initialGames}
          onPlayGame={handlePlayGame}
        />

        {/* Explore Games Section */}
        <section id="explore-games" className="space-y-4 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-[#00D6A0]" />
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold tracking-tight text-[#F4F7FA]">
                  Explore Games
                </h2>
                <p className="text-xs text-[#A6B3C5]">
                  Curated browser titles ready to play solo or with friends
                </p>
              </div>
            </div>

            <Link
              href="/games"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D6A0] hover:text-[#70F0C4] transition-colors"
            >
              <span>See All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Inline Search + Category Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-[18px] border border-white/[0.08] bg-[#0D1523]/80 p-3 sm:p-3.5 backdrop-blur-md">
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#00D6A0]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by title, developer, tag..."
                className="h-10 pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A6B3C5] hover:text-[#F4F7FA] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-[12px] border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "border-[#00D6A0]/50 bg-[#00D6A0] text-[#080D16] shadow-sm shadow-[#00D6A0]/25"
                        : "border-white/10 bg-[#101B2B] text-[#A6B3C5] hover:border-[#00C8D7]/40 hover:text-[#F4F7FA]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredGames.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-white/12 bg-[#101B2B]/60 p-10 text-center space-y-3">
              <Search className="mx-auto h-8 w-8 text-[#00C8D7]" />
              <h3 className="font-heading text-base font-bold text-[#F4F7FA]">
                No matching games found
              </h3>
              <p className="text-xs text-[#A6B3C5]">
                Try clearing your search or choosing a different category.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredGames.map((game, idx) => (
                <GameCard
                  key={game.id}
                  game={game}
                  index={idx}
                  onPlayGame={handlePlayGame}
                />
              ))}
            </div>
          )}
        </section>

        {/* Popular Categories */}
        <CategoryCards games={initialGames} />
      </main>

      {selectedPlayGame && (
        <PlayModeDialog
          open={Boolean(selectedPlayGame)}
          onOpenChange={(open) => {
            if (!open) setSelectedPlayGame(null);
          }}
          game={selectedPlayGame}
        />
      )}
    </PageShell>
  );
}
