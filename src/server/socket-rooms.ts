import crypto from "crypto";
import type { Server as SocketIOServer, Socket } from "socket.io";
import type {
  ExitedRoomPlayer,
  MultiplayerRoomSnapshot,
  RoomPlayer,
} from "../types/multiplayer";

const DEFAULT_MAX_PLAYERS = 6;
const IMPOSTER_MAX_PLAYERS = 8;

function getMaxPlayersForGame(slug: string | null): number {
  return slug === "imposter" ? IMPOSTER_MAX_PLAYERS : DEFAULT_MAX_PLAYERS;
}
const ROOM_INACTIVITY_TTL_MS = 30 * 60 * 1000; // 30 minutes
const CLEANUP_INTERVAL_MS = 60 * 1000; // 1 minute
const DISCONNECT_GRACE_MS = 15 * 1000; // 15s grace period for browser refreshes

interface RecordedGameEvent {
  event: string;
  payload: unknown;
  fromPlayerId: string;
}

interface InternalPlayer extends RoomPlayer {
  socketId: string;
  clientToken: string;
  disconnectTimer?: ReturnType<typeof setTimeout>;
}

interface InternalRoom {
  roomId: string;
  roomCode: string;
  hostId: string;
  status: "waiting" | "playing";
  selectedGameSlug: string | null;
  players: InternalPlayer[];
  exitedPlayers: ExitedRoomPlayer[];
  eventHistory: RecordedGameEvent[];
  createdAt: number;
  lastActivityAt: number;
}

function toSnapshot(room: InternalRoom): MultiplayerRoomSnapshot {
  return {
    roomId: room.roomId,
    roomCode: room.roomCode,
    hostId: room.hostId,
    status: room.status,
    selectedGameSlug: room.selectedGameSlug,
    maxPlayers: getMaxPlayersForGame(room.selectedGameSlug),
    players: room.players.map(({ id, name, isHost, joinedAt }) => ({
      id,
      name,
      isHost,
      joinedAt,
    })),
    exitedPlayers: room.exitedPlayers,
    createdAt: room.createdAt,
    lastActivityAt: room.lastActivityAt,
  };
}

function generateUniqueRoomCode(roomsByCode: Map<string, InternalRoom>): string {
  for (let i = 0; i < 50; i += 1) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!roomsByCode.has(code)) return code;
  }
  throw new Error("Unable to allocate unique room code");
}

function sanitizeDisplayName(name: unknown): string {
  if (typeof name !== "string") return "";
  return name.trim().replace(/\s+/g, " ").slice(0, 24);
}

export function registerMultiplayerSocketHandlers(io: SocketIOServer): void {
  const roomsByCode = new Map<string, InternalRoom>();
  const socketToRoomCode = new Map<string, string>();

  const removePlayerById = (roomCode: string, targetPlayerId: string) => {
    const room = roomsByCode.get(roomCode);
    if (!room) return;

    const departing = room.players.find((p) => p.id === targetPlayerId);
    if (!departing) return;

    if (departing.disconnectTimer) {
      clearTimeout(departing.disconnectTimer);
      departing.disconnectTimer = undefined;
    }

    if (socketToRoomCode.get(departing.socketId) === roomCode) {
      socketToRoomCode.delete(departing.socketId);
    }

    room.players = room.players.filter((p) => p.id !== targetPlayerId);
    room.exitedPlayers = [
      ...room.exitedPlayers.filter(
        (p) => p.id !== departing.id && p.name !== departing.name
      ),
      { id: departing.id, name: departing.name, exitedAt: Date.now() },
    ].slice(-12);

    if (room.players.length === 0) {
      roomsByCode.delete(roomCode);
      return;
    }

    // Handle host disconnection by promoting the earliest remaining player
    if (departing.id === room.hostId) {
      const nextHost = room.players[0];
      nextHost.isHost = true;
      room.hostId = nextHost.id;
    }

    room.lastActivityAt = Date.now();
    io.to(room.roomId).emit("room:updated", toSnapshot(room));
  };

  const removeSocketFromCurrentRoom = (socket: Socket) => {
    const code = socketToRoomCode.get(socket.id);
    if (!code) return;
    socketToRoomCode.delete(socket.id);

    const room = roomsByCode.get(code);
    if (!room) return;

    const departing = room.players.find((p) => p.socketId === socket.id);
    socket.leave(room.roomId);
    if (departing) {
      removePlayerById(code, departing.id);
    }
  };

  const scheduleDisconnectRemoval = (socket: Socket) => {
    const code = socketToRoomCode.get(socket.id);
    if (!code) return;
    socketToRoomCode.delete(socket.id);

    const room = roomsByCode.get(code);
    if (!room) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
    }
    const disconnectingSocketId = socket.id;
    player.disconnectTimer = setTimeout(() => {
      // Only remove if player hasn't reconnected with a newer socket
      if (player.socketId === disconnectingSocketId) {
        removePlayerById(code, player.id);
      }
    }, DISCONNECT_GRACE_MS);
    player.disconnectTimer.unref?.();
  };

  // Automatic room expiration & cleanup
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of roomsByCode.entries()) {
      if (now - room.lastActivityAt > ROOM_INACTIVITY_TTL_MS) {
        io.to(room.roomId).emit("room:expired", {
          roomCode: code,
          reason: "Room expired due to inactivity.",
        });
        for (const p of room.players) {
          if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
          socketToRoomCode.delete(p.socketId);
        }
        roomsByCode.delete(code);
      }
    }
  }, CLEANUP_INTERVAL_MS);

  cleanupTimer.unref?.();

  io.on("connection", (socket) => {
    socket.on(
      "room:create",
      (
        payload: { playerName?: string; clientToken?: string; gameSlug?: string },
        ack?: (res: { ok: boolean; room?: MultiplayerRoomSnapshot; playerId?: string; error?: string }) => void
      ) => {
        const playerName = sanitizeDisplayName(payload?.playerName);
        if (!playerName) {
          ack?.({ ok: false, error: "Please enter a display name before creating a room." });
          return;
        }

        // Ensure socket leaves any previous room
        removeSocketFromCurrentRoom(socket);

        const roomCode = generateUniqueRoomCode(roomsByCode);
        const roomId = `room-${roomCode}-${crypto.randomBytes(4).toString("hex")}`;
        const playerId = `player-${crypto.randomBytes(6).toString("hex")}`;
        const clientToken =
          typeof payload?.clientToken === "string" && payload.clientToken.trim()
            ? payload.clientToken.trim()
            : socket.id;

        const now = Date.now();
        const hostPlayer: InternalPlayer = {
          id: playerId,
          name: playerName,
          isHost: true,
          joinedAt: now,
          socketId: socket.id,
          clientToken,
        };

        const room: InternalRoom = {
          roomId,
          roomCode,
          hostId: playerId,
          status: "waiting",
          selectedGameSlug:
            typeof payload?.gameSlug === "string" && payload.gameSlug.trim()
              ? payload.gameSlug.trim()
              : "grid-duel-overdrive",
          players: [hostPlayer],
          exitedPlayers: [],
          eventHistory: [],
          createdAt: now,
          lastActivityAt: now,
        };

        roomsByCode.set(roomCode, room);
        socketToRoomCode.set(socket.id, roomCode);
        socket.join(room.roomId);

        const snapshot = toSnapshot(room);
        ack?.({ ok: true, room: snapshot, playerId });
        io.to(room.roomId).emit("room:updated", snapshot);
      }
    );

    socket.on(
      "room:join",
      (
        payload: { roomCode?: string; playerName?: string; clientToken?: string },
        ack?: (res: {
          ok: boolean;
          room?: MultiplayerRoomSnapshot;
          playerId?: string;
          gameEvents?: RecordedGameEvent[];
          error?: string;
        }) => void
      ) => {
        const roomCode = String(payload?.roomCode ?? "").trim();
        if (!/^\d{6}$/.test(roomCode)) {
          ack?.({ ok: false, error: "Enter a valid 6-digit numeric room code." });
          return;
        }

        const playerName = sanitizeDisplayName(payload?.playerName);
        if (!playerName) {
          ack?.({ ok: false, error: "Please enter your display name to join." });
          return;
        }

        const room = roomsByCode.get(roomCode);
        if (!room) {
          ack?.({ ok: false, error: "Room not found or expired. Check the 6-digit code." });
          return;
        }

        const now = Date.now();
        if (now - room.lastActivityAt > ROOM_INACTIVITY_TTL_MS) {
          roomsByCode.delete(roomCode);
          ack?.({ ok: false, error: "This room has expired due to inactivity." });
          return;
        }

        const clientToken =
          typeof payload?.clientToken === "string" && payload.clientToken.trim()
            ? payload.clientToken.trim()
            : socket.id;

        // Prevent duplicate player connections from the same client session
        const existingPlayer = room.players.find(
          (p) => p.clientToken === clientToken || p.socketId === socket.id
        );

        if (existingPlayer) {
          if (existingPlayer.disconnectTimer) {
            clearTimeout(existingPlayer.disconnectTimer);
            existingPlayer.disconnectTimer = undefined;
          }
          if (existingPlayer.socketId !== socket.id) {
            socketToRoomCode.delete(existingPlayer.socketId);
            existingPlayer.socketId = socket.id;
          }
          existingPlayer.name = playerName;
          room.exitedPlayers = room.exitedPlayers.filter(
            (p) => p.id !== existingPlayer.id && p.name !== playerName
          );
          socketToRoomCode.set(socket.id, roomCode);
          socket.join(room.roomId);
          room.lastActivityAt = now;

          const snapshot = toSnapshot(room);
          ack?.({
            ok: true,
            room: snapshot,
            playerId: existingPlayer.id,
            gameEvents: room.eventHistory,
          });
          io.to(room.roomId).emit("room:updated", snapshot);
          return;
        }

        const maxPlayers = getMaxPlayersForGame(room.selectedGameSlug);
        if (room.players.length >= maxPlayers) {
          ack?.({
            ok: false,
            error: `This room is full (maximum ${maxPlayers} players).`,
          });
          return;
        }

        // Leave any prior room before joining new one
        removeSocketFromCurrentRoom(socket);

        const playerId = `player-${crypto.randomBytes(6).toString("hex")}`;
        const newPlayer: InternalPlayer = {
          id: playerId,
          name: playerName,
          isHost: false,
          joinedAt: now,
          socketId: socket.id,
          clientToken,
        };

        room.players.push(newPlayer);
        room.exitedPlayers = room.exitedPlayers.filter(
          (p) => p.name !== playerName
        );
        room.lastActivityAt = now;
        socketToRoomCode.set(socket.id, roomCode);
        socket.join(room.roomId);

        const snapshot = toSnapshot(room);
        ack?.({ ok: true, room: snapshot, playerId });
        io.to(room.roomId).emit("room:updated", snapshot);
      }
    );

    socket.on("room:leave", () => {
      removeSocketFromCurrentRoom(socket);
    });

    socket.on("room:select_game", (payload: { gameSlug?: string }) => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || !sender.isHost) return;

      if (typeof payload?.gameSlug === "string" && payload.gameSlug.trim()) {
        room.selectedGameSlug = payload.gameSlug.trim();
        room.lastActivityAt = Date.now();
        io.to(room.roomId).emit("room:updated", toSnapshot(room));
      }
    });

    socket.on("room:start_game", (payload: { gameSlug?: string }) => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || !sender.isHost) return;

      const gameSlug =
        typeof payload?.gameSlug === "string" && payload.gameSlug.trim()
          ? payload.gameSlug.trim()
          : room.selectedGameSlug;

      if (!gameSlug) return;

      room.selectedGameSlug = gameSlug;
      room.status = "playing";
      room.exitedPlayers = [];
      room.eventHistory = [];
      room.lastActivityAt = Date.now();

      const snapshot = toSnapshot(room);
      io.to(room.roomId).emit("room:updated", snapshot);
      io.to(room.roomId).emit("room:game_started", {
        room: snapshot,
        gameSlug,
      });
    });

    socket.on("room:return_lobby", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || !sender.isHost) return;

      room.status = "waiting";
      room.eventHistory = [];
      room.lastActivityAt = Date.now();
      io.to(room.roomId).emit("room:updated", toSnapshot(room));
    });

    socket.on("game:event", (payload: { event?: string; payload?: unknown }) => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || typeof payload?.event !== "string") return;

      room.lastActivityAt = Date.now();
      const recorded: RecordedGameEvent = {
        event: payload.event,
        payload: payload.payload ?? null,
        fromPlayerId: sender.id,
      };
      if (!payload.event.startsWith("chat:")) {
        if (
          payload.event === "imposter:round" ||
          payload.event === "imposter:back_lobby"
        ) {
          room.eventHistory = room.eventHistory.filter(
            (e) => !e.event.startsWith("imposter:")
          );
        }
        room.eventHistory.push(recorded);
        if (room.eventHistory.length > 500) {
          room.eventHistory = room.eventHistory.slice(-500);
        }
      }
      io.to(room.roomId).emit("game:event", recorded);
    });

    socket.on("disconnect", () => {
      scheduleDisconnectRemoval(socket);
    });
  });
}
