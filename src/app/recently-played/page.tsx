import { Suspense } from "react";
import { connection } from "next/server";
import { listGamesFromDb } from "@/lib/db";
import { RecentlyPlayedClient } from "@/components/dashboard/RecentlyPlayedClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

async function RecentlyPlayedLoader() {
  await connection();
  const games = await listGamesFromDb();
  return <RecentlyPlayedClient initialGames={games} />;
}

export default function RecentlyPlayedPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RecentlyPlayedLoader />
    </Suspense>
  );
}
