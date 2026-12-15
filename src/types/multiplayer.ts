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

export interface PendingJoinRequest {
  requestId: string;
  name: string;
  requestedAt: number;
}

export interface PendingJoinSession {
  requestId: string;
  roomCode: string;
  gameSlug: string | null;
  playerName: string;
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
  pendingJoinRequests?: PendingJoinRequest[];
  isRoundBreak?: boolean;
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
  pendingJoin: PendingJoinSession | null;
  joinRequestNotice: string | null;
  clearJoinRequestNotice: () => void;
  cancelPendingJoin: () => void;
  respondToJoinRequest: (
    requestId: string,
    accept: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  createRoom: (playerName: string, gameSlug?: string) => Promise<MultiplayerRoomSnapshot>;
  joinRoom: (roomCode: string, playerName: string) => Promise<MultiplayerRoomSnapshot | null>;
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
  sendTransientChannel: (channel: string, payload: unknown) => void;
  subscribeServerChannel: <TData = unknown>(
    channel: string,
    handler: (data: TData) => void,
    requestChannel?: string
  ) => () => void;
}
