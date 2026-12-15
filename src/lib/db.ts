import { Pool } from "pg";
import { Game, GameCategory, GameType, INITIAL_GAMES } from "@/data/games";

declare global {
  var __gamehubPool: Pool | undefined;
  var __gamehubDbInitPromise: Promise<void> | undefined;
  var __gamehubDbWarned: boolean | undefined;
  var __gamehubDbFailedUntil: number | undefined;
}

export function getPool(): Pool {
  if (!global.__gamehubPool) {
    const connectionString =
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/gamehub";

    global.__gamehubPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return global.__gamehubPool;
}

interface GameRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  author_name: string;
  game_url: string;
  thumbnail_url: string;
  category: string;
  tags: string[] | null;
  game_type: string;
  multiplayer_support: boolean;
  published_at: Date | string;
  featured: boolean;
}

function mapRowToGame(row: GameRow): Game {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    authorName: row.author_name,
    gameUrl: row.game_url,
    thumbnailUrl: row.thumbnail_url,
    category: row.category as GameCategory,
    tags: Array.isArray(row.tags) ? row.tags : [],
    gameType: (row.game_type === "external" ? "external" : "internal") as GameType,
    multiplayerSupport: Boolean(row.multiplayer_support),
    publishedAt:
      row.published_at instanceof Date
        ? row.published_at.toISOString()
        : String(row.published_at),
    featured: Boolean(row.featured),
  };
}

export async function ensureDatabaseInitialized(): Promise<void> {
  if (global.__gamehubDbInitPromise) {
    return global.__gamehubDbInitPromise;
  }

  global.__gamehubDbInitPromise = (async () => {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        author_name TEXT NOT NULL,
        game_url TEXT NOT NULL,
        thumbnail_url TEXT NOT NULL,
        category TEXT NOT NULL,
        tags TEXT[] NOT NULL DEFAULT '{}',
        game_type TEXT NOT NULL CHECK (game_type IN ('internal', 'external')),
        multiplayer_support BOOLEAN NOT NULL DEFAULT FALSE,
        published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        featured BOOLEAN NOT NULL DEFAULT FALSE
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS seeded_defaults (
        slug TEXT PRIMARY KEY,
        seeded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const countResult = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM games"
    );
    const existingCount = Number.parseInt(countResult.rows[0]?.count ?? "0", 10);

    const seededRes = await pool.query<{ slug: string }>(
      "SELECT slug FROM seeded_defaults"
    );
    const alreadySeeded = new Set(seededRes.rows.map((r) => r.slug));

    // Mark pre-existing default games as already seeded if table was populated prior to seeded_defaults
    if (existingCount > 0 && alreadySeeded.size === 0) {
      const existingGamesRes = await pool.query<{ slug: string }>(
        "SELECT slug FROM games"
      );
      for (const row of existingGamesRes.rows) {
        await pool.query(
          "INSERT INTO seeded_defaults (slug) VALUES ($1) ON CONFLICT (slug) DO NOTHING",
          [row.slug]
        );
        alreadySeeded.add(row.slug);
      }
    }

    for (const game of INITIAL_GAMES) {
      if (alreadySeeded.has(game.slug)) continue;
      await pool.query(
        `
        INSERT INTO games (
          id, slug, title, description, author_name, game_url, thumbnail_url,
          category, tags, game_type, multiplayer_support, published_at, featured
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (slug) DO NOTHING
        `,
        [
          game.id,
          game.slug,
          game.title,
          game.description,
          game.authorName,
          game.gameUrl,
          game.thumbnailUrl,
          game.category,
          game.tags,
          game.gameType,
          game.multiplayerSupport,
          game.publishedAt,
          game.featured,
        ]
      );
      await pool.query(
        "INSERT INTO seeded_defaults (slug) VALUES ($1) ON CONFLICT (slug) DO NOTHING",
        [game.slug]
      );
    }
  })().catch((err) => {
    global.__gamehubDbInitPromise = undefined;
    throw err;
  });

  return global.__gamehubDbInitPromise;
}

export async function listGamesFromDb(): Promise<Game[]> {
  if (
    global.__gamehubDbFailedUntil &&
    Date.now() < global.__gamehubDbFailedUntil
  ) {
    return INITIAL_GAMES;
  }
  try {
    await ensureDatabaseInitialized();
    const pool = getPool();
    const res = await pool.query<GameRow>(
      "SELECT * FROM games ORDER BY featured DESC, published_at DESC"
    );
    global.__gamehubDbFailedUntil = undefined;
    return res.rows.map(mapRowToGame);
  } catch (error) {
    global.__gamehubDbFailedUntil = Date.now() + 30_000;
    if (!global.__gamehubDbWarned) {
      global.__gamehubDbWarned = true;
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(
        `[GameHub DB] Using seeded fallback catalogue (PostgreSQL unavailable: ${msg})`
      );
    }
    return INITIAL_GAMES;
  }
}

export async function listGamesStrict(): Promise<Game[]> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query<GameRow>(
    "SELECT * FROM games ORDER BY featured DESC, published_at DESC"
  );
  return res.rows.map(mapRowToGame);
}

export async function getGameBySlugFromDb(slug: string): Promise<Game | null> {
  if (
    global.__gamehubDbFailedUntil &&
    Date.now() < global.__gamehubDbFailedUntil
  ) {
    return INITIAL_GAMES.find((g) => g.slug === slug) ?? null;
  }
  try {
    await ensureDatabaseInitialized();
    const pool = getPool();
    const res = await pool.query<GameRow>(
      "SELECT * FROM games WHERE slug = $1 LIMIT 1",
      [slug]
    );
    global.__gamehubDbFailedUntil = undefined;
    return res.rows[0] ? mapRowToGame(res.rows[0]) : null;
  } catch (error) {
    global.__gamehubDbFailedUntil = Date.now() + 30_000;
    if (!global.__gamehubDbWarned) {
      global.__gamehubDbWarned = true;
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(
        `[GameHub DB] Using seeded fallback game lookup (PostgreSQL unavailable: ${msg})`
      );
    }
    return INITIAL_GAMES.find((g) => g.slug === slug) ?? null;
  }
}

export async function createGameInDb(
  input: Omit<Game, "publishedAt"> & { publishedAt?: string }
): Promise<Game> {
  await ensureDatabaseInitialized();
  const pool = getPool();

  if (input.featured) {
    await pool.query("UPDATE games SET featured = FALSE WHERE featured = TRUE");
  }

  const res = await pool.query<GameRow>(
    `
    INSERT INTO games (
      id, slug, title, description, author_name, game_url, thumbnail_url,
      category, tags, game_type, multiplayer_support, published_at, featured
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *
    `,
    [
      input.id,
      input.slug,
      input.title,
      input.description,
      input.authorName,
      input.gameUrl,
      input.thumbnailUrl,
      input.category,
      input.tags,
      input.gameType,
      input.multiplayerSupport,
      input.publishedAt ?? new Date().toISOString(),
      input.featured,
    ]
  );

  return mapRowToGame(res.rows[0]);
}

export async function updateGameInDb(
  id: string,
  updates: Partial<Omit<Game, "id" | "publishedAt">>
): Promise<Game | null> {
  await ensureDatabaseInitialized();
  const pool = getPool();

  if (updates.featured) {
    await pool.query(
      "UPDATE games SET featured = FALSE WHERE featured = TRUE AND id <> $1",
      [id]
    );
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  const map: Array<[keyof typeof updates, string]> = [
    ["slug", "slug"],
    ["title", "title"],
    ["description", "description"],
    ["authorName", "author_name"],
    ["gameUrl", "game_url"],
    ["thumbnailUrl", "thumbnail_url"],
    ["category", "category"],
    ["tags", "tags"],
    ["gameType", "game_type"],
    ["multiplayerSupport", "multiplayer_support"],
    ["featured", "featured"],
  ];

  for (const [key, column] of map) {
    if (updates[key] !== undefined) {
      fields.push(`${column} = $${idx}`);
      values.push(updates[key]);
      idx += 1;
    }
  }

  if (fields.length === 0) {
    const existing = await pool.query<GameRow>(
      "SELECT * FROM games WHERE id = $1 LIMIT 1",
      [id]
    );
    return existing.rows[0] ? mapRowToGame(existing.rows[0]) : null;
  }

  values.push(id);
  const res = await pool.query<GameRow>(
    `UPDATE games SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
    values
  );

  return res.rows[0] ? mapRowToGame(res.rows[0]) : null;
}

export async function deleteGameFromDb(id: string): Promise<boolean> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const res = await pool.query("DELETE FROM games WHERE id = $1", [id]);
  return (res.rowCount ?? 0) > 0;
}
