"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, SlidersHorizontal, Gamepad2 } from "lucide-react";
import { GAME_CATEGORIES, Game } from "@/data/games";
import { filterGames } from "@/lib/game-utils";
import { PageShell } from "@/components/layout/PageShell";
import { GameCard } from "@/components/dashboard/GameCard";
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
    router.push(`/games/${game.slug}`);
  };

  const categories = ["All", ...GAME_CATEGORIES];

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-[1440px] space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#F5F0FF]">
              All Games
            </h1>
            <p className="text-sm text-[#A69BBE]">
              Browse the full GAMEHUB catalogue — filter by genre, multiplayer, or search.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#A69BBE]">
            Showing {filteredAndSorted.length} of {initialGames.length} games
          </span>
        </div>

        {/* Search + Sort + Category Toolbar */}
        <div className="rounded-xl border border-[#302442] bg-[#110D20] p-4 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A855F7]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, developer, category, or tag..."
                className="pl-9 pr-9 bg-[#0B0718]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A69BBE] hover:text-[#F5F0FF] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMultiplayerOnly((v) => !v)}
                className={`h-10 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  multiplayerOnly
                    ? "border-[#35C98A]/50 bg-[#35C98A]/15 text-[#35C98A]"
                    : "border-[#302442] bg-[#17102B] text-[#A69BBE] hover:text-[#F5F0FF]"
                }`}
              >
                Multiplayer Only
              </button>

              <div className="flex items-center gap-2 rounded-lg border border-[#302442] bg-[#17102B] px-3 h-10">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#A855F7]" />
                <select
                  aria-label="Sort games"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-xs font-semibold text-[#F5F0FF] focus:outline-none cursor-pointer"
                >
                  <option value="featured" className="bg-[#17102B]">
                    Sort: Featured
                  </option>
                  <option value="newest" className="bg-[#17102B]">
                    Sort: Newest
                  </option>
                  <option value="title" className="bg-[#17102B]">
                    Sort: Title A–Z
                  </option>
                  <option value="multiplayer" className="bg-[#17102B]">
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
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#A855F7] bg-[#A855F7] text-[#F5F0FF]"
                      : "border-[#302442] bg-[#17102B] text-[#A69BBE] hover:border-[#8B5CF6]/50 hover:text-[#F5F0FF]"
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
          <div className="rounded-2xl border border-dashed border-[#302442] bg-[#17102B]/50 p-14 text-center space-y-3">
            <Gamepad2 className="mx-auto h-10 w-10 text-[#A855F7]" />
            <h2 className="text-lg font-bold text-[#F5F0FF]">
              No games published yet
            </h2>
            <p className="text-xs text-[#A69BBE] max-w-md mx-auto">
              The catalogue is currently empty. Add titles from the Publishing Studio.
            </p>
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#302442] bg-[#17102B]/50 p-14 text-center space-y-3">
            <Search className="mx-auto h-10 w-10 text-[#A855F7]" />
            <h2 className="text-lg font-bold text-[#F5F0FF]">
              No matching games found
            </h2>
            <p className="text-xs text-[#A69BBE] max-w-md mx-auto">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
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
    </PageShell>
  );
}
