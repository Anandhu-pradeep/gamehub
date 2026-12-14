import { Game } from "@/data/games";

/**
 * Registry of internal games that currently have live playable implementations.
 * Any internal game not listed here gracefully renders the Coming Soon placeholder page.
 */
export const PLAYABLE_INTERNAL_SLUGS = new Set<string>([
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
