"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight, Layers, Play, ExternalLink } from "lucide-react";
import { GAME_CATEGORIES, Game } from "@/data/games";
import { filterGames, getAuthorCreditLabel } from "@/lib/game-utils";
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
  "Police and Robber",
  "Donkey Master",
  "Find the Person",
  "Imposter",
  "Tic Tac Toe",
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
      <DialogContent className="max-w-2xl border-white/12 bg-[#0D1523]/95 p-0 overflow-hidden flex flex-col max-h-[85vh]">
        <DialogTitle className="sr-only">Search GameHub</DialogTitle>
        <div className="flex items-center gap-3 border-b border-white/10 bg-[#101B2B] px-4 py-3 pr-12">
          <Search className="h-4 w-4 text-[#00D6A0] shrink-0" />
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
              className="rounded p-1 text-[#A6B3C5] hover:text-[#F4F7FA] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          {/* Quick Suggestions */}
          {!query.trim() && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                Suggestions
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="rounded-[12px] border border-white/10 bg-[#101B2B] px-3 py-1.5 text-xs font-medium text-[#70F0C4] transition-colors hover:border-[#00D6A0]/45 hover:bg-[#142638] cursor-pointer"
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
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {matchingCategories.map((cat) => (
                  <Link
                    key={cat}
                    href={`/games?category=${encodeURIComponent(cat)}`}
                    onClick={() => onOpenChange(false)}
                    className="inline-flex items-center gap-1.5 rounded-[12px] border border-white/10 bg-[#101B2B] px-3 py-1.5 text-xs font-semibold text-[#F4F7FA] transition-colors hover:border-[#00C8D7]/50 hover:bg-[#142638]"
                  >
                    <Layers className="h-3.5 w-3.5 text-[#00C8D7]" />
                    <span>{cat}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Matching Games */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                {query.trim() ? "Matching Games" : "Quick Launch"}
              </p>
              <Link
                href={
                  query.trim()
                    ? `/games?q=${encodeURIComponent(query.trim())}`
                    : "/games"
                }
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D6A0] hover:text-[#70F0C4]"
              >
                <span>Open All Games</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {matchingGames.length === 0 ? (
              <div className="rounded-[16px] border border-dashed border-white/12 bg-[#101B2B]/50 p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-[#F4F7FA]">
                  No games matched &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-[#A6B3C5]">
                  Try another title, developer name, or browse all categories.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {matchingGames.map((game) => (
                  <div
                    key={game.id}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-white/10 bg-[#101B2B] p-2.5 transition-colors hover:border-[#00D6A0]/45 hover:bg-[#142638]"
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
                        className="h-12 w-20 rounded-[10px] object-cover bg-[#080D16] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold text-[#F4F7FA]">
                          {game.title}
                        </p>
                        <p className="truncate text-xs text-[#A6B3C5]">
                          by {getAuthorCreditLabel(game)} · {game.category}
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
                        className="flex h-8 items-center gap-1.5 rounded-[12px] bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3 text-xs font-bold text-[#080D16] hover:brightness-110 cursor-pointer"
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
