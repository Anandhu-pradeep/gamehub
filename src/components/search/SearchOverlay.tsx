"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight, Layers, Play, ExternalLink } from "lucide-react";
import { GAME_CATEGORIES, Game } from "@/data/games";
import { filterGames } from "@/lib/game-utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useVisitor } from "@/components/providers/VisitorProvider";

interface SearchOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  games: Game[];
}

const SUGGESTIONS = [
  "Tic Tac Toe",
  "Multiplayer",
  "Strategy",
  "Arcade",
  "Anandhu Pradeep",
];

export function SearchOverlay({ open, onOpenChange, games }: SearchOverlayProps) {
  const router = useRouter();
  const { trackGameLaunch } = useVisitor();
  const [query, setQuery] = useState("");

  const matchingGames = useMemo(
    () => (query.trim() ? filterGames(games, query, "All").slice(0, 6) : games.slice(0, 4)),
    [games, query]
  );

  const matchingCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GAME_CATEGORIES.slice(0, 4);
    return GAME_CATEGORIES.filter((c) => c.toLowerCase().includes(q));
  }, [query]);

  const handleLaunch = (game: Game) => {
    trackGameLaunch(game);
    onOpenChange(false);
    if (game.gameType === "external") {
      window.open(game.gameUrl, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(`/games/${game.slug}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl border-[#302442] bg-[#110D20] p-0 overflow-hidden flex flex-col max-h-[85vh]">
        <DialogTitle className="sr-only">Search GameHub</DialogTitle>
        <div className="flex items-center gap-3 border-b border-[#302442] bg-[#17102B] px-4 py-3 pr-12">
          <Search className="h-4 w-4 text-[#A855F7] shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games, developers, categories, or tags..."
            className="border-0 bg-transparent px-0 h-9 focus-visible:ring-0 text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="rounded p-1 text-[#A69BBE] hover:text-[#F5F0FF] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          {/* Quick Suggestions */}
          {!query.trim() && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#716783]">
                Suggestions
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="rounded-lg border border-[#302442] bg-[#17102B] px-3 py-1.5 text-xs font-medium text-[#C4A7FF] transition-colors hover:border-[#A855F7]/60 hover:bg-[#21183A] cursor-pointer"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Category Results */}
          {matchingCategories.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#716783]">
                Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {matchingCategories.map((cat) => (
                  <Link
                    key={cat}
                    href={`/games?category=${encodeURIComponent(cat)}`}
                    onClick={() => onOpenChange(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#302442] bg-[#17102B] px-3 py-1.5 text-xs font-semibold text-[#F5F0FF] transition-colors hover:border-[#A855F7] hover:bg-[#21183A]"
                  >
                    <Layers className="h-3.5 w-3.5 text-[#A855F7]" />
                    <span>{cat}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Matching Games */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#716783]">
                {query.trim() ? "Matching Games" : "Quick Launch"}
              </p>
              <Link
                href={
                  query.trim()
                    ? `/games?q=${encodeURIComponent(query.trim())}`
                    : "/games"
                }
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C4A7FF] hover:text-[#F5F0FF]"
              >
                <span>Open All Games</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {matchingGames.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#302442] bg-[#17102B]/50 p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-[#F5F0FF]">
                  No games matched &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-[#A69BBE]">
                  Try another title, developer name, or browse all categories.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {matchingGames.map((game) => (
                  <div
                    key={game.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#302442] bg-[#17102B] p-2.5 transition-colors hover:border-[#A855F7]/60 hover:bg-[#21183A]"
                  >
                    <Link
                      href={`/games/${game.slug}`}
                      onClick={() => onOpenChange(false)}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={game.thumbnailUrl}
                        alt={game.title}
                        className="h-12 w-20 rounded-lg object-cover bg-[#0B0718] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#F5F0FF]">
                          {game.title}
                        </p>
                        <p className="truncate text-xs text-[#A69BBE]">
                          {game.authorName} · {game.category}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      {game.multiplayerSupport && (
                        <Badge variant="green" className="hidden sm:inline-flex">
                          MP
                        </Badge>
                      )}
                      <button
                        type="button"
                        onClick={() => handleLaunch(game)}
                        className="flex h-8 items-center gap-1.5 rounded-lg bg-[#A855F7] px-3 text-xs font-semibold text-[#F5F0FF] hover:bg-[#8B5CF6] cursor-pointer"
                      >
                        {game.gameType === "external" ? (
                          <ExternalLink className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        )}
                        <span>Play</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
