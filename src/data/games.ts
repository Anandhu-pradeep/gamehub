export const GAME_CATEGORIES = [
  "Action",
  "Adventure",
  "Arcade",
  "Racing",
  "Puzzle",
  "Horror",
  "Strategy",
  "Casual",
] as const;

export type GameCategory = (typeof GAME_CATEGORIES)[number];

export type GameType = "internal" | "external";

export interface Game {
  id: string;
  slug: string;
  title: string;
  description: string;
  authorName: string;
  gameUrl: string;
  thumbnailUrl: string;
  category: GameCategory;
  tags: string[];
  gameType: GameType;
  multiplayerSupport: boolean;
  publishedAt: string;
  featured: boolean;
}

export const INITIAL_GAMES: Game[] = [
  {
    id: "game-imposter",
    slug: "imposter",
    title: "Imposter",
    description:
      "Social deduction party game with 560+ secret words. Crewmates receive the secret word while the Imposter blends in—play pass-and-play (3–15) or online rooms (up to 8).",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/imposter",
    thumbnailUrl: "/games/imposter.jpg",
    category: "Strategy",
    tags: ["Party", "Social Deduction", "Word Game", "Multiplayer"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-12T12:45:00.000Z",
    featured: false,
  },
  {
    id: "game-reverse-game",
    slug: "reverse-game",
    title: "Reverse Game",
    description:
      "Record any voice line or sound, listen back to the original audio, and hear it flipped backwards instantaneously in your browser.",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/reverse-game",
    thumbnailUrl: "/games/reverse-game.jpg",
    category: "Casual",
    tags: ["Audio", "Voice", "Challenge", "Singleplayer"],
    gameType: "internal",
    multiplayerSupport: false,
    publishedAt: "2026-12-12T12:00:00.000Z",
    featured: false,
  },
  {
    id: "game-tic-tac-toe",
    slug: "tic-tac",
    title: "Tic Tac Toe",
    description:
      "Classic 3x3 tactical showdown. Play 2-player locally on one device or challenge friends in a live Socket.IO multiplayer room.",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/tic-tac",
    thumbnailUrl: "/games/tic-tac-toe.jpg",
    category: "Casual",
    tags: ["Classic", "2-Player", "Board", "Multiplayer"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-12T10:00:00.000Z",
    featured: false,
  },
  {
    id: "game-grid-duel-overdrive",
    slug: "grid-duel-overdrive",
    title: "Grid Duel: Overdrive",
    description:
      "Claim tactical dominance across a 6x5 cybernetic grid. Outmaneuver your rival in real-time Connect-4 tactical rounds or battle solo against the overdrive AI.",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/grid-duel-overdrive",
    thumbnailUrl: "/games/grid-duel-overdrive.jpg",
    category: "Strategy",
    tags: ["Tactical", "PvP", "Turn-Based", "Cyber"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-01T10:00:00.000Z",
    featured: true,
  },
  {
    id: "game-pulse-reflex-arena",
    slug: "pulse-reflex-arena",
    title: "Pulse Reflex Arena",
    description:
      "High-precision reaction combat inside a dark metallic target chamber. Lock onto synchronized crimson targets faster than your friends in live multiplayer rounds.",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/pulse-reflex-arena",
    thumbnailUrl: "/games/pulse-reflex-arena.jpg",
    category: "Arcade",
    tags: ["Reflex", "Precision", "Arena", "Co-op & Versus"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-02T12:00:00.000Z",
    featured: false,
  },
];
