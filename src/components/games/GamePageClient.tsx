"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, ExternalLink, Play, User, Users } from "lucide-react";
import { Game } from "@/data/games";
import { isGamePlayableInternally } from "@/lib/game-utils";
import { formatRelativeDate } from "@/lib/utils";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { PlayModeDialog } from "@/components/games/PlayModeDialog";
import { PlaceholderGameView } from "@/components/games/PlaceholderGameView";
import { ExternalGameView } from "@/components/games/ExternalGameView";

interface GamePageClientProps {
  game: Game;
  allGames: Game[];
}

export function GamePageClient({ game, allGames }: GamePageClientProps) {
  const { trackGameLaunch } = useVisitor();
  const [playDialogOpen, setPlayDialogOpen] = useState(false);

  useEffect(() => {
    trackGameLaunch(game);
  }, [game, trackGameLaunch]);

  const playableInternally = isGamePlayableInternally(game);

  const handlePrimaryPlay = () => {
    trackGameLaunch(game);
    if (game.gameType === "external") {
      window.open(game.gameUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (playableInternally) {
      setPlayDialogOpen(true);
    }
  };

  return (
    <PageShell games={allGames}>
      <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" asChild>
            <Link href="/games">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Catalogue</span>
            </Link>
          </Button>

          {game.multiplayerSupport && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/friends" className="gap-2">
                <Users className="h-3.5 w-3.5 text-[#35C98A]" />
                <span>Multiplayer Rooms</span>
              </Link>
            </Button>
          )}
        </div>

        {/* Cinematic Cover Hero */}
        <div className="overflow-hidden rounded-2xl border border-[#302442] bg-[#17102B] shadow-2xl shadow-black/60">
          <div className="relative min-h-[320px] sm:min-h-[380px] w-full overflow-hidden bg-[#0B0718]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={game.thumbnailUrl}
              alt={game.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#17102B] via-[#17102B]/65 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0718]/90 via-[#0B0718]/50 to-transparent" />

            <div className="relative z-10 flex min-h-[320px] sm:min-h-[380px] flex-col justify-end p-6 sm:p-9 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet">{game.category}</Badge>
                {game.multiplayerSupport ? (
                  <Badge variant="green" className="gap-1">
                    <Users className="h-3 w-3" />
                    Multiplayer Compatible
                  </Badge>
                ) : (
                  <Badge variant="muted">Single Player / Local</Badge>
                )}
                {game.gameType === "external" && (
                  <Badge variant="muted" className="gap-1">
                    <ExternalLink className="h-3 w-3" />
                    External Game
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5">
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#F5F0FF]">
                  {game.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#A69BBE]">
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[#A855F7]" />
                    <span>
                      Developer:{" "}
                      <strong className="text-[#F5F0FF]">{game.authorName}</strong>
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Published {formatRelativeDate(game.publishedAt)}</span>
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#F5F0FF]/85 leading-relaxed max-w-3xl">
                {game.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {game.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[#302442] bg-[#110D20]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#A69BBE]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {(game.gameType === "external" || playableInternally) && (
                  <Button size="lg" onClick={handlePrimaryPlay} className="gap-2 px-7">
                    {game.gameType === "external" ? (
                      <ExternalLink className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                    <span>Play Now</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Info / Placeholder / External Status (only when external or unbuilt) */}
        {game.gameType === "external" ? (
          <ExternalGameView game={game} />
        ) : !playableInternally ? (
          <PlaceholderGameView game={game} />
        ) : null}
      </main>

      <PlayModeDialog
        open={playDialogOpen}
        onOpenChange={setPlayDialogOpen}
        game={game}
      />
    </PageShell>
  );
}
