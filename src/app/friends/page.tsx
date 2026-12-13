import { Suspense } from "react";
import { connection } from "next/server";
import { listGamesFromDb } from "@/lib/db";
import { FriendsClient } from "@/components/multiplayer/FriendsClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

async function FriendsLoader() {
  await connection();
  const games = await listGamesFromDb();
  return <FriendsClient initialGames={games} />;
}

export default function FriendsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <FriendsLoader />
    </Suspense>
  );
}
