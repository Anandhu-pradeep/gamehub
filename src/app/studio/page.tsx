import { Suspense } from "react";
import { connection } from "next/server";
import { listGamesFromDb } from "@/lib/db";
import { StudioClient } from "@/components/studio/StudioClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

async function StudioLoader() {
  await connection();
  const games = await listGamesFromDb();
  return <StudioClient initialGames={games} />;
}

export default function StudioPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <StudioLoader />
    </Suspense>
  );
}
