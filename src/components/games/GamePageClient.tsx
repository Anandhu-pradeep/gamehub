"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, ExternalLink, Play, User, Users } from "lucide-react";
import { Game } from "@/data/games";
import { getPlayerCountLabel, isGamePlayableInternally } from "@/lib/game-utils";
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
  const playerCount = getPlayerCountLabel(game);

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
      <main className="mx-auto w-full max-w-6xl space-y-7 px-4 py-6 sm:py-7 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
          </Button>

          {game.multiplayerSupport && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/friends" className="gap-2">
                <Users className="h-3.5 w-3.5 text-[#00D6A0]" />
                <span>Join Friends</span>
              </Link>
            </Button>
          )}
        </div>

        {/* Cinematic Glass Game Cover Hero */}
        <div className="overflow-hidden rounded-[24px] border border-white/12 bg-[#101B2B] shadow-2xl shadow-black/60">
          <div className="relative min-h-[320px] sm:min-h-[380px] w-full overflow-hidden bg-[#080D16]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={game.thumbnailUrl}
              alt={game.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101B2B] via-[#101B2B]/65 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080D16]/95 via-[#080D16]/55 to-transparent" />

            <div className="relative z-10 flex min-h-[320px] sm:min-h-[380px] flex-col justify-end p-5 sm:p-9 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet">{game.category}</Badge>
                {game.multiplayerSupport ? (
                  <Badge variant="green" className="gap-1">
                    <Users className="h-3 w-3" />
                    Multiplayer · {playerCount}
                  </Badge>
                ) : (
                  <Badge variant="muted">{playerCount} · Local</Badge>
                )}
                {game.gameType === "external" && (
                  <Badge variant="muted" className="gap-1">
                    <ExternalLink className="h-3 w-3" />
                    External Game
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5">
                <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F4F7FA]">
                  {game.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#A6B3C5]">
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[#00D6A0]" />
                    <span>
                      Developer:{" "}
                      <strong className="text-[#F4F7FA]">{game.authorName}</strong>
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#00C8D7]" />
                    <span>Published {formatRelativeDate(game.publishedAt)}</span>
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#F4F7FA]/85 leading-relaxed max-w-3xl">
                {game.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {game.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[10px] border border-white/10 bg-[#0D1523]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#A6B3C5]"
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

        {/* Info / Placeholder / External Status */}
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
