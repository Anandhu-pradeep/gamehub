import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { getGameBySlugFromDb, listGamesFromDb } from "@/lib/db";
import { GamePageClient } from "@/components/games/GamePageClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { Button } from "@/components/ui/button";

async function GameLoader({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const [game, allGames] = await Promise.all([
    getGameBySlugFromDb(slug),
    listGamesFromDb(),
  ]);

  if (!game) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0718] px-4">
        <div className="max-w-md w-full rounded-2xl border border-[#302442] bg-[#17102B] p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#A855F7]/15 text-[#C4A7FF]">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#F5F0FF]">Game Unavailable</h1>
          <p className="text-sm text-[#A69BBE]">
            This title is unavailable or may have been removed from the catalogue.
          </p>
          <Button asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to GameHub</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return <GamePageClient game={game} allGames={allGames} />;
}

export default function GamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <GameLoader params={params} />
    </Suspense>
  );
}
