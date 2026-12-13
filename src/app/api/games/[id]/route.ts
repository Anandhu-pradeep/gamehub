import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { GAME_CATEGORIES, GameCategory } from "@/data/games";
import { deleteGameFromDb, updateGameInDb } from "@/lib/db";
import { isStudioRequestAuthenticated } from "@/lib/studio-auth";
import { isValidHttpsUrl, isValidThumbnailUrl } from "@/lib/utils";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authenticated = await isStudioRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Game ID is required." }, { status: 400 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const updates: Parameters<typeof updateGameInDb>[1] = {};

  if (typeof body.title === "string") {
    const title = body.title.trim();
    if (title.length < 2 || title.length > 80) {
      return NextResponse.json(
        { error: "Game title must be between 2 and 80 characters." },
        { status: 400 }
      );
    }
    updates.title = title;
  }

  if (typeof body.authorName === "string") {
    const authorName = body.authorName.trim();
    if (authorName.length < 2 || authorName.length > 60) {
      return NextResponse.json(
        { error: "Author name must be between 2 and 60 characters." },
        { status: 400 }
      );
    }
    updates.authorName = authorName;
  }

  if (typeof body.description === "string") {
    const description = body.description.trim();
    if (description.length < 10 || description.length > 500) {
      return NextResponse.json(
        { error: "Description must be between 10 and 500 characters." },
        { status: 400 }
      );
    }
    updates.description = description;
  }

  if (typeof body.category === "string") {
    if (!GAME_CATEGORIES.includes(body.category as GameCategory)) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }
    updates.category = body.category as GameCategory;
  }

  if (typeof body.gameUrl === "string") {
    const gameUrl = body.gameUrl.trim();
    const isInternal =
      gameUrl.startsWith("/games/") && !gameUrl.includes("..") && gameUrl.length > 7;
    if (!isInternal && !isValidHttpsUrl(gameUrl)) {
      return NextResponse.json(
        { error: "Game URL must be a valid HTTPS URL or /games/[slug] path." },
        { status: 400 }
      );
    }
    updates.gameUrl = gameUrl;
    updates.gameType = isInternal ? "internal" : "external";
    if (!isInternal) {
      updates.multiplayerSupport = false;
    }
  }

  if (typeof body.thumbnailUrl === "string") {
    const thumbnailUrl = body.thumbnailUrl.trim();
    if (!isValidThumbnailUrl(thumbnailUrl)) {
      return NextResponse.json(
        { error: "Thumbnail URL must be a valid HTTPS URL or /games/ path." },
        { status: 400 }
      );
    }
    updates.thumbnailUrl = thumbnailUrl;
  }

  if (body.tags !== undefined) {
    updates.tags = Array.isArray(body.tags)
      ? body.tags
          .map((t) => (typeof t === "string" ? t.trim() : ""))
          .filter(Boolean)
          .slice(0, 8)
      : typeof body.tags === "string"
        ? body.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];
  }

  if (typeof body.multiplayerSupport === "boolean" && updates.gameType !== "external") {
    updates.multiplayerSupport = body.multiplayerSupport;
  }

  if (typeof body.featured === "boolean") {
    updates.featured = body.featured;
  }

  try {
    const updated = await updateGameInDb(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Game not found." }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath(`/games/${updated.slug}`);
    return NextResponse.json({ game: updated });
  } catch (error) {
    console.error("[API /api/games/[id] PATCH]", error);
    return NextResponse.json(
      { error: "Failed to update game in PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authenticated = await isStudioRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const deleted = await deleteGameFromDb(id);
    if (!deleted) {
      return NextResponse.json({ error: "Game not found." }, { status: 404 });
    }
    revalidatePath("/");
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[API /api/games/[id] DELETE]", error);
    return NextResponse.json(
      { error: "Failed to delete game from PostgreSQL." },
      { status: 500 }
    );
  }
}
