"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Play, ExternalLink, Trash2, Gamepad2 } from "lucide-react";
import { Game } from "@/data/games";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useVisitor } from "@/components/providers/VisitorProvider";

function formatLastPlayedDetailed(ts: number): string {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function RecentlyPlayedClient({ initialGames }: { initialGames: Game[] }) {
  const router = useRouter();
  const { recentlyPlayed, trackGameLaunch, clearHistory } = useVisitor();

  const recentGames = recentlyPlayed
    .map((entry) => {
      const match = initialGames.find(
        (g) => g.id === entry.id || g.slug === entry.slug
      );
      return match ? { game: match, launchedAt: entry.launchedAt } : null;
    })
    .filter((item): item is { game: Game; launchedAt: number } => item !== null);

  const handlePlayAgain = (game: Game) => {
    trackGameLaunch(game);
    if (game.gameType === "external") {
      window.open(game.gameUrl, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(`/games/${game.slug}`);
  };

  return (
    <PageShell games={initialGames}>
      <main className="mx-auto w-full max-w-[1440px] space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C4A7FF]">
              <Clock className="h-3.5 w-3.5 text-[#A855F7]" />
              <span>Play History</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#F5F0FF] mt-1">
              Recently Played
            </h1>
            <p className="text-sm text-[#A69BBE]">
              Your last {recentGames.length} of 10 tracked browser sessions on this device.
            </p>
          </div>

          {recentGames.length > 0 && (
            <Button variant="destructive" size="sm" onClick={clearHistory}>
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear History</span>
            </Button>
          )}
        </div>

        {recentGames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#302442] bg-[#17102B]/55 p-12 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#302442] bg-[#21183A] text-[#C4A7FF]">
              <Gamepad2 className="h-7 w-7" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-[#F5F0FF]">
                No games played yet
              </h2>
              <p className="text-xs sm:text-sm text-[#A69BBE]">
                Launch any title from Discover or All Games to build your quick-resume shelf.
              </p>
            </div>
            <Button asChild>
              <Link href="/games">Discover Games</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {recentGames.map(({ game, launchedAt }) => (
              <div
                key={game.id}
                className="group overflow-hidden rounded-xl border border-[#302442] bg-[#17102B] transition-all hover:border-[#A855F7]/70 hover:bg-[#21183A]"
              >
                <Link
                  href={`/games/${game.slug}`}
                  className="relative aspect-video w-full block overflow-hidden bg-[#0B0718]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={game.thumbnailUrl}
                    alt={game.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#17102B] via-transparent to-transparent" />
                  <div className="absolute left-3 top-3">
                    <Badge variant="default">{game.category}</Badge>
                  </div>
                </Link>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/games/${game.slug}`}
                      className="block truncate text-base font-bold text-[#F5F0FF] hover:text-[#C4A7FF]"
                    >
                      {game.title}
                    </Link>
                    <p className="truncate text-xs text-[#A69BBE]">
                      {game.authorName} · Last played {formatLastPlayedDetailed(launchedAt)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handlePlayAgain(game)}
                    className="shrink-0 gap-1.5"
                  >
                    {game.gameType === "external" ? (
                      <ExternalLink className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span>Play Again</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </PageShell>
  );
}
