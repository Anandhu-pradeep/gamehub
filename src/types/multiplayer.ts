export interface RoomPlayer {
  id: string;
  name: string;
  isHost: boolean;
  ready?: boolean;
  joinedAt: number;
}

export interface ExitedRoomPlayer {
  id: string;
  name: string;
  exitedAt: number;
}

export type RoomStatus = "waiting" | "playing";

export interface MultiplayerRoomSnapshot {
  roomId: string;
  roomCode: string;
  hostId: string;
  status: RoomStatus;
  selectedGameSlug: string | null;
  maxPlayers: number;
  players: RoomPlayer[];
  exitedPlayers?: ExitedRoomPlayer[];
  createdAt: number;
  lastActivityAt: number;
}

export interface MultiplayerGameEvent {
  event: string;
  payload: unknown;
  fromPlayerId: string;
}

/**
 * Standardized multiplayer integration interface passed to compatible games.
 * Games receive full room identity, host status, connected players, and
 * real-time Socket.IO event hooks for implementing custom synchronization.
 */
export interface MultiplayerGameContextValue {
  isConnected: boolean;
  isRestoring: boolean;
  room: MultiplayerRoomSnapshot | null;
  playerId: string | null;
  playerName: string;
  isHost: boolean;
  otherPlayers: RoomPlayer[];
  error: string | null;
  createRoom: (playerName: string, gameSlug?: string) => Promise<MultiplayerRoomSnapshot>;
  joinRoom: (roomCode: string, playerName: string) => Promise<MultiplayerRoomSnapshot>;
  leaveRoom: () => void;
  selectGame: (gameSlug: string) => void;
  startGame: (gameSlug: string) => void;
  toggleReady: () => void;
  returnToLobby: () => void;
  emitGameEvent: (event: string, payload: unknown) => void;
  subscribeGameEvents: (
    handler: (data: MultiplayerGameEvent) => void,
    options?: { replayHistory?: boolean }
  ) => () => void;
  sendServerAction: <TRes = { ok: boolean; error?: string }>(
    channel: string,
    payload: unknown
  ) => Promise<TRes>;
  subscribeServerChannel: <TData = unknown>(
    channel: string,
    handler: (data: TData) => void,
    requestChannel?: string
  ) => () => void;
}
