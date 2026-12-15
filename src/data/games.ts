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
    id: "game-imposter-drawing",
    slug: "imposter-drawing",
    title: "Imposter: Drawing Edition",
    description:
      "Multiplayer whiteboard deduction for 3–8 players. Normal players receive a secret word and sketch clues across two drawing rounds while the hidden Imposter bluffs on canvas before the final vote!",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/imposter-drawing",
    thumbnailUrl: "/games/imposter-drawing.jpg",
    category: "Strategy",
    tags: ["Drawing", "Whiteboard", "Social Deduction", "3-8 Players", "Multiplayer Only"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-15T14:40:00.000Z",
    featured: false,
  },
  {
    id: "game-bingo",
    slug: "bingo",
    title: "Bingo",
    description:
      "Traditional Indian 5×5 number-crossing Bingo (idea by Angel Renoy) for 2–8 players. Arrange 1–25 in your grid, take turns calling numbers, unlock and manually cut B-I-N-G-O across 12 line patterns!",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/bingo",
    thumbnailUrl: "/games/bingo.jpg",
    category: "Strategy",
    tags: ["5x5 Bingo", "Numbers 1-25", "2-8 Players", "Multiplayer Only"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-15T10:40:00.000Z",
    featured: false,
  },
  {
    id: "game-police-and-robber",
    slug: "police-and-robber",
    title: "Police and Robber",
    description:
      "Multi-round royal court deduction game (idea by Lamees Jaleel) for 3–8 players. Flip your secret role card—King, Queen, Minister, Soldier, Worker, Beggar, Police, or Robber—and track cumulative scores as Police hunts the hidden Robber!",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/police-and-robber",
    thumbnailUrl: "/games/police-and-robber.jpg",
    category: "Strategy",
    tags: ["Social Deduction", "Roleplay", "3-8 Players", "Multiplayer Only"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-14T11:18:00.000Z",
    featured: false,
  },
  {
    id: "game-donkey-master",
    slug: "donkey-master",
    title: "Donkey Master",
    description:
      "Traditional Indian Kazhutha / Bhabhi multiplayer card showdown for 3–7 players. Ace of Spades leads, follow suit or cut (Vettu) to force the highest card to pick up the pile—last player holding cards becomes the Donkey!",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/donkey-master",
    thumbnailUrl: "/games/donkey-master.jpg",
    category: "Strategy",
    tags: ["Card Game", "Kazhutha", "3-7 Players", "Multiplayer Only"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-14T11:05:00.000Z",
    featured: false,
  },
  {
    id: "game-find-the-person",
    slug: "find-the-person",
    title: "Find the Person",
    description:
      "Classic 24-character deduction duel. Ask predefined Yes/No attribute questions, flip suspects off your board, and identify your opponent's secret character before they find yours—solo vs AI Bot or 2-player online!",
    authorName: "Anandhu Pradeep",
    gameUrl: "/games/find-the-person",
    thumbnailUrl: "/games/find-the-person.jpg",
    category: "Strategy",
    tags: ["Deduction", "2-Player", "AI Bot", "Multiplayer"],
    gameType: "internal",
    multiplayerSupport: true,
    publishedAt: "2026-12-14T10:00:00.000Z",
    featured: false,
  },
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
