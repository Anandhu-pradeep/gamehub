import React from "react";
import Link from "next/link";
import { Hammer, ArrowLeft, Sparkles } from "lucide-react";
import { Game } from "@/data/games";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function PlaceholderGameView({ game }: { game: Game }) {
  return (
    <div className="rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-6 sm:p-10 text-center space-y-5 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] border border-[#00C8D7]/35 bg-[#00C8D7]/10 text-[#00C8D7]">
        <Hammer className="h-7 w-7" />
      </div>

      <div className="space-y-2 max-w-lg mx-auto">
        <Badge variant="violet" className="gap-1.5">
          <Sparkles className="h-3 w-3" />
          Coming Soon to GameHub
        </Badge>
        <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#F4F7FA]">
          {game.title} is in active development
        </h2>
        <p className="text-sm text-[#A6B3C5] leading-relaxed">
          This title is registered in the GameHub catalogue by{" "}
          <span className="text-[#F4F7FA] font-semibold">{game.authorName}</span>{" "}
          and will launch directly on this route once its playable build ships.
        </p>
      </div>

      <div className="pt-2">
        <Button variant="secondary" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
