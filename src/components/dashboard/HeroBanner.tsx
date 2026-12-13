"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, ExternalLink, Info, Users } from "lucide-react";
import { Game } from "@/data/games";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useVisitor } from "@/components/providers/VisitorProvider";

interface HeroBannerProps {
  featuredGame: Game | null;
  onPlayGame: (game: Game) => void;
}

export function HeroBanner({ featuredGame, onPlayGame }: HeroBannerProps) {
  const { visitorName, previousSavedName, isReturningVisitor } = useVisitor();
  const activeName = visitorName || previousSavedName || "Player";

  if (!featuredGame) return null;

  return (
    <section className="space-y-4">
      {/* Subtle Greeting Row */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F5F0FF]">
          {isReturningVisitor
            ? `Welcome back, ${activeName}`
            : `Welcome, ${activeName}`}
        </h1>
        <p className="text-xs sm:text-sm text-[#A69BBE]">
          PLAY YOUR WAY. Instant browser games and private 6-player rooms.
        </p>
      </div>

      {/* Large Cinematic Featured Game Hero */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="group relative overflow-hidden rounded-2xl border border-[#302442] bg-[#17102B] shadow-2xl shadow-black/60"
      >
        <div className="relative min-h-[380px] sm:min-h-[440px] lg:min-h-[480px] w-full overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={featuredGame.thumbnailUrl}
            alt={featuredGame.title}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />

          {/* Cinematic Dark Purple Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0718] via-[#0B0718]/55 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0718]/95 via-[#0B0718]/65 to-transparent" />

          <div className="relative z-10 flex h-full min-h-[380px] sm:min-h-[440px] lg:min-h-[480px] flex-col justify-end p-6 sm:p-10 lg:p-12">
            <div className="max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet">Featured Game</Badge>
                <Badge variant="default">{featuredGame.category}</Badge>
                {featuredGame.multiplayerSupport && (
                  <Badge variant="green" className="gap-1">
                    <Users className="h-3 w-3" />
                    Multiplayer
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5">
                <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-[#F5F0FF]">
                  {featuredGame.title}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#A69BBE]">
                  By{" "}
                  <span className="text-[#C4A7FF] font-semibold">
                    {featuredGame.authorName}
                  </span>
                </p>
              </div>

              <p className="line-clamp-2 sm:line-clamp-3 text-sm sm:text-base text-[#F5F0FF]/85 max-w-xl leading-relaxed">
                {featuredGame.description}
              </p>

              {featuredGame.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {featuredGame.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[#302442] bg-[#110D20]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#A69BBE] backdrop-blur-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  size="lg"
                  onClick={() => onPlayGame(featuredGame)}
                  className="gap-2 px-7"
                >
                  {featuredGame.gameType === "external" ? (
                    <ExternalLink className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  <span>Play Now</span>
                </Button>

                <Button variant="secondary" size="lg" asChild>
                  <Link href={`/games/${featuredGame.slug}`}>
                    <Info className="h-4 w-4" />
                    <span>View Details</span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
