import { Suspense } from "react";
import { connection } from "next/server";
import { listGamesFromDb } from "@/lib/db";
import { AllGamesClient } from "@/components/games/AllGamesClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

async function AllGamesLoader({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; multiplayer?: string }>;
}) {
  await connection();
  const [games, params] = await Promise.all([listGamesFromDb(), searchParams]);
  return (
    <AllGamesClient
      initialGames={games}
      initialCategory={params.category || "All"}
      initialQuery={params.q || ""}
      initialMultiplayerOnly={params.multiplayer === "1"}
    />
  );
}

export default function AllGamesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; multiplayer?: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AllGamesLoader searchParams={searchParams} />
    </Suspense>
  );
}
