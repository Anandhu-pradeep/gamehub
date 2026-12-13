import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getGameBySlugFromDb } from "@/lib/db";
import { PlayStageClient } from "@/components/games/PlayStageClient";

async function PlayLoader({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string; p1?: string; p2?: string }>;
}) {
  await connection();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const game = await getGameBySlugFromDb(slug);

  if (!game) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0718] text-[#F5F0FF] px-4">
        <div className="text-center space-y-3">
          <h1 className="text-xl font-bold">Game not found</h1>
          <Link
            href="/games"
            className="inline-block rounded-lg bg-[#A855F7] px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Catalogue
          </Link>
        </div>
      </div>
    );
  }

  const mode = query.mode === "multiplayer" ? "multiplayer" : "local";

  return (
    <PlayStageClient
      game={game}
      mode={mode}
      p1Name={query.p1?.trim() || "Player 1"}
      p2Name={query.p2?.trim() || "Player 2"}
    />
  );
}

export default function PlayGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string; p1?: string; p2?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0B0718] text-[#A69BBE] text-sm">
          Loading game...
        </div>
      }
    >
      <PlayLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
