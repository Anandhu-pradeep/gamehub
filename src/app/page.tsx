import { Suspense } from "react";
import { connection } from "next/server";
import { listGamesFromDb } from "@/lib/db";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

async function DashboardLoader() {
  await connection();
  const games = await listGamesFromDb();
  return <DashboardClient initialGames={games} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardLoader />
    </Suspense>
  );
}
