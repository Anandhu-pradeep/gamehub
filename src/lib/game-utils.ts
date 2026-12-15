import { Game } from "@/data/games";

/**
 * Registry of internal games that currently have live playable implementations.
 * Any internal game not listed here gracefully renders the Coming Soon placeholder page.
 */
export const PLAYABLE_INTERNAL_SLUGS = new Set<string>([
  "imposter-drawing",
  "bingo",
  "police-and-robber",
  "donkey-master",
  "find-the-person",
  "imposter",
  "reverse-game",
  "tic-tac",
  "grid-duel-overdrive",
  "pulse-reflex-arena",
]);

export function isGamePlayableInternally(game: Pick<Game, "slug" | "gameType">): boolean {
  return game.gameType === "internal" && PLAYABLE_INTERNAL_SLUGS.has(game.slug);
}

export function getFeaturedGame(games: Game[]): Game | null {
  if (games.length === 0) return null;
  return games.find((g) => g.featured) ?? games[0];
}

export function filterGames(
  games: Game[],
  searchQuery: string,
  selectedCategory: string
): Game[] {
  const query = searchQuery.trim().toLowerCase();

  return games.filter((game) => {
    const matchesCategory =
      selectedCategory === "All" ||
      game.category.toLowerCase() === selectedCategory.toLowerCase();

    if (!matchesCategory) return false;
    if (!query) return true;

    return (
      game.title.toLowerCase().includes(query) ||
      game.authorName.toLowerCase().includes(query) ||
      game.category.toLowerCase().includes(query) ||
      game.description.toLowerCase().includes(query) ||
      game.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });
}

export function getAuthorCreditLabel(game: Pick<Game, "slug" | "authorName">): string {
  if (game.slug === "bingo") return "Angel Renoy";
  if (game.slug === "find-the-person") return "Daril Tom";
  if (game.slug === "police-and-robber") return "Lamees Jaleel";
  return game.authorName;
}

export function getPlayerCountLabel(
  game: Pick<Game, "slug" | "multiplayerSupport">
): string {
  switch (game.slug) {
    case "imposter-drawing":
      return "3-8 players";
    case "bingo":
      return "2-8 players";
    case "police-and-robber":
      return "3-8 players";
    case "donkey-master":
      return "3-7 players";
    case "find-the-person":
      return "1-2 players";
    case "imposter":
      return "3-15 players";
    case "tic-tac":
      return "2 players";
    case "reverse-game":
      return "1 player";
    case "grid-duel-overdrive":
      return "1-2 players";
    case "pulse-reflex-arena":
      return "1-6 players";
    default:
      return game.multiplayerSupport ? "2-6 players" : "1 player";
  }
}
