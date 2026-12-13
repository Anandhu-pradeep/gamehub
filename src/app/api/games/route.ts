import crypto from "crypto";
import { NextRequest, NextResponse, connection } from "next/server";
import { revalidatePath } from "next/cache";
import { GAME_CATEGORIES, GameCategory } from "@/data/games";
import { createGameInDb, listGamesStrict } from "@/lib/db";
import { isStudioRequestAuthenticated } from "@/lib/studio-auth";
import { isValidHttpsUrl, isValidThumbnailUrl, slugify } from "@/lib/utils";

export const STUDIO_TERMS_TEXT =
  "I confirm that I have the right to submit this game to GameHub. I take responsibility for the game's content, functionality, intellectual property rights, third-party assets and external services. I understand that GameHub may remove the game if it violates platform policies or applicable laws.";

export async function GET() {
  await connection();
  try {
    const games = await listGamesStrict();
    return NextResponse.json({ games });
  } catch (error) {
    console.error("[API /api/games GET]", error);
    return NextResponse.json(
      { error: "Unable to load game catalogue from PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const authenticated = await isStudioRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { error: "Unauthorized. Sign in to the Game Publishing Studio first." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const gameUrl = typeof body.gameUrl === "string" ? body.gameUrl.trim() : "";
  const thumbnailUrl =
    typeof body.thumbnailUrl === "string" ? body.thumbnailUrl.trim() : "";
  const authorName =
    typeof body.authorName === "string" ? body.authorName.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const tagsRaw = body.tags;
  const multiplayerRequested = Boolean(body.multiplayerSupport);
  const featured = Boolean(body.featured);
  const acceptedTerms = Boolean(body.acceptedTerms);

  if (!title || title.length < 2 || title.length > 80) {
    return NextResponse.json(
      { error: "Game title must be between 2 and 80 characters." },
      { status: 400 }
    );
  }
  if (!authorName || authorName.length < 2 || authorName.length > 60) {
    return NextResponse.json(
      { error: "Author / Developer name is required (2-60 characters)." },
      { status: 400 }
    );
  }
  if (!description || description.length < 10 || description.length > 500) {
    return NextResponse.json(
      { error: "Description must be between 10 and 500 characters." },
      { status: 400 }
    );
  }
  if (!GAME_CATEGORIES.includes(category as GameCategory)) {
    return NextResponse.json(
      { error: "Please select a valid game category." },
      { status: 400 }
    );
  }

  const isInternalRoute =
    gameUrl.startsWith("/games/") && !gameUrl.includes("..") && gameUrl.length > 7;
  if (!isInternalRoute && !isValidHttpsUrl(gameUrl)) {
    return NextResponse.json(
      {
        error:
          "Game URL must be a valid HTTPS URL (https://...) or internal /games/[slug] route.",
      },
      { status: 400 }
    );
  }

  if (!isValidThumbnailUrl(thumbnailUrl)) {
    return NextResponse.json(
      {
        error:
          "Thumbnail image URL must be a valid HTTPS URL (https://...) or /games/ asset path.",
      },
      { status: 400 }
    );
  }

  if (!acceptedTerms) {
    return NextResponse.json(
      { error: "You must accept the publishing Terms and Conditions before submitting." },
      { status: 400 }
    );
  }

  const tags: string[] = Array.isArray(tagsRaw)
    ? tagsRaw
        .map((t) => (typeof t === "string" ? t.trim() : ""))
        .filter(Boolean)
        .slice(0, 8)
    : typeof tagsRaw === "string"
      ? tagsRaw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 8)
      : [];

  const gameType = isInternalRoute ? "internal" : "external";
  // External games are not claimed as multiplayer-compatible unless verified
  const multiplayerSupport = gameType === "internal" ? multiplayerRequested : false;

  const baseSlug = slugify(title) || `game-${Date.now()}`;
  const existingGames = await listGamesStrict();
  const slugExists = existingGames.some((g) => g.slug === baseSlug);
  const slug = slugExists
    ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
    : baseSlug;

  const id = `game-${slug}-${crypto.randomBytes(3).toString("hex")}`;

  try {
    const created = await createGameInDb({
      id,
      slug,
      title,
      description,
      authorName,
      gameUrl,
      thumbnailUrl,
      category: category as GameCategory,
      tags,
      gameType,
      multiplayerSupport,
      featured,
    });

    revalidatePath("/");
    revalidatePath(`/games/${created.slug}`);

    return NextResponse.json({ game: created }, { status: 201 });
  } catch (error) {
    console.error("[API /api/games POST]", error);
    return NextResponse.json(
      { error: "Failed to save game to PostgreSQL." },
      { status: 500 }
    );
  }
}
