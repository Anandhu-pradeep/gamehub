"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, SlidersHorizontal, Gamepad2 } from "lucide-react";
import { GAME_CATEGORIES, Game } from "@/data/games";
import { filterGames, isGamePlayableInternally } from "@/lib/game-utils";
import { PageShell } from "@/components/layout/PageShell";
import { GameCard } from "@/components/dashboard/GameCard";
import { PlayModeDialog } from "@/components/games/PlayModeDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useVisitor } from "@/components/providers/VisitorProvider";

type SortOption = "featured" | "newest" | "title" | "multiplayer";

interface AllGamesClientProps {
  initialGames: Game[];
  initialCategory?: string;
  initialQuery?: string;
  initialMultiplayerOnly?: boolean;
}

export function AllGamesClient({
  initialGames,
  initialCategory = "All",
  initialQuery = "",
  initialMultiplayerOnly = false,
}: AllGamesClientProps) {
  const router = useRouter();
  const { trackGameLaunch } = useVisitor();

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [multiplayerOnly, setMultiplayerOnly] = useState(initialMultiplayerOnly);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [selectedPlayGame, setSelectedPlayGame] = useState<Game | null>(null);

  const filteredAndSorted = useMemo(() => {
    const base = filterGames(initialGames, searchQuery, selectedCategory).filter(
      (g) => (!multiplayerOnly ? true : g.multiplayerSupport)
    );

    const copy = [...base];
    switch (sortBy) {
      case "newest":
        return copy.sort(
          (a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
      case "title":
        return copy.sort((a, b) => a.title.localeCompare(b.title));
      case "multiplayer":
        return copy.sort(
          (a, b) => Number(b.multiplayerSupport) - Number(a.multiplayerSupport)
        );
      case "featured":
      default:
        return copy.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
  }, [initialGames, searchQuery, selectedCategory, multiplayerOnly, sortBy]);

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

  const categories = ["All", ...GAME_CATEGORIES];

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-[1440px] space-y-7 px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F7FA]">
              All Games
            </h1>
            <p className="text-sm text-[#A6B3C5]">
              Browse the full GameHub catalogue — filter by genre, multiplayer, or search.
            </p>
          </div>
          <span className="text-xs font-stats font-semibold text-[#A6B3C5]">
            Showing <span className="text-[#00D6A0]">{filteredAndSorted.length}</span> of{" "}
            {initialGames.length} games
          </span>
        </div>

        {/* Search + Sort + Category Glass Toolbar */}
        <div className="rounded-[20px] border border-white/10 bg-[#0D1523]/90 p-4 space-y-4 backdrop-blur-md">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#00D6A0]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, developer, category, or tag..."
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A6B3C5] hover:text-[#F4F7FA] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMultiplayerOnly((v) => !v)}
                className={`h-10 rounded-[12px] border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  multiplayerOnly
                    ? "border-[#00D6A0]/50 bg-[#00D6A0]/15 text-[#00D6A0]"
                    : "border-white/10 bg-[#101B2B] text-[#A6B3C5] hover:text-[#F4F7FA]"
                }`}
              >
                Multiplayer Only
              </button>

              <div className="flex items-center gap-2 rounded-[12px] border border-white/10 bg-[#101B2B] px-3 h-10">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#00C8D7]" />
                <select
                  aria-label="Sort games"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-xs font-semibold text-[#F4F7FA] focus:outline-none cursor-pointer"
                >
                  <option value="featured" className="bg-[#101B2B]">
                    Sort: Featured
                  </option>
                  <option value="newest" className="bg-[#101B2B]">
                    Sort: Newest
                  </option>
                  <option value="title" className="bg-[#101B2B]">
                    Sort: Title A–Z
                  </option>
                  <option value="multiplayer" className="bg-[#101B2B]">
                    Sort: Multiplayer First
                  </option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-[12px] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#00D6A0] bg-[#00D6A0] text-[#080D16]"
                      : "border-white/10 bg-[#101B2B] text-[#A6B3C5] hover:border-[#00C8D7]/45 hover:text-[#F4F7FA]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid or Empty State */}
        {initialGames.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-white/12 bg-[#101B2B]/55 p-14 text-center space-y-3">
            <Gamepad2 className="mx-auto h-10 w-10 text-[#00D6A0]" />
            <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
              No games published yet
            </h2>
            <p className="text-xs text-[#A6B3C5] max-w-md mx-auto">
              The catalogue is currently empty. Add titles from the Publishing Studio.
            </p>
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-white/12 bg-[#101B2B]/55 p-14 text-center space-y-3">
            <Search className="mx-auto h-10 w-10 text-[#00C8D7]" />
            <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
              No matching games found
            </h2>
            <p className="text-xs text-[#A6B3C5] max-w-md mx-auto">
              Try clearing your search term or switching category filters.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setMultiplayerOnly(false);
              }}
            >
              Reset All Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredAndSorted.map((game, idx) => (
              <GameCard
                key={game.id}
                game={game}
                index={idx}
                onPlayGame={handlePlayGame}
              />
            ))}
          </div>
        )}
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
