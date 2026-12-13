import { NextResponse } from "next/server";
import { connection } from "next/server";
import { listGamesStrict } from "@/lib/db";

export async function GET() {
  await connection();
  try {
    const games = await listGamesStrict();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      gamesCount: games.length,
    });
  } catch (error) {
    console.error("[Health] Database check failed:", error);
    return NextResponse.json(
      { status: "degraded", database: "disconnected" },
      { status: 503 }
    );
  }
}
