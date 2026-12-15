import crypto from "crypto";
import type { Server as SocketIOServer, Socket } from "socket.io";
import type {
  ExitedRoomPlayer,
  MultiplayerRoomSnapshot,
  RoomPlayer,
} from "../types/multiplayer";
import {
  createFtpRoomState,
  FtpActionPayload,
  FtpRoomState,
  handleFtpAction,
  syncFtpParticipants,
  toFtpPlayerView,
} from "./find-the-person-engine";
import {
  createDonkeyRoomState,
  DonkeyRoomState,
  handleDonkeyAction,
  MAX_DONKEY_PLAYERS,
  syncDonkeyParticipants,
  toDonkeyPlayerView,
} from "./donkey-master-engine";
import type { DonkeyActionPayload } from "../game/donkey-master/types";
import {
  advanceParAutoRound,
  createParRoomState,
  handleParAction,
  MAX_PAR_PLAYERS,
  ParRoomState,
  syncParParticipants,
  toParPlayerView,
} from "./police-and-robber-engine";
import type { ParActionPayload } from "../game/police-and-robber/types";
import {
  BingoRoomState,
  createBingoRoomState,
  handleBingoAction,
  MAX_BINGO_PLAYERS,
  MIN_BINGO_PLAYERS,
  syncBingoParticipants,
  toBingoPlayerView,
} from "./bingo-engine";
import type { BingoActionPayload } from "../game/bingo/types";

const DEFAULT_MAX_PLAYERS = 8;
const TIC_TAC_MAX_PLAYERS = 6;
const IMPOSTER_MAX_PLAYERS = 8;
const FTP_MAX_PLAYERS = 2;

function getMaxPlayersForGame(slug: string | null): number {
  if (slug === "tic-tac") return TIC_TAC_MAX_PLAYERS;
  if (slug === "imposter") return IMPOSTER_MAX_PLAYERS;
  if (slug === "find-the-person") return FTP_MAX_PLAYERS;
  if (slug === "donkey-master") return MAX_DONKEY_PLAYERS;
  if (slug === "police-and-robber") return MAX_PAR_PLAYERS;
  if (slug === "bingo") return MAX_BINGO_PLAYERS;
  return DEFAULT_MAX_PLAYERS;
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
  ftpState?: FtpRoomState;
  donkeyState?: DonkeyRoomState;
  parState?: ParRoomState;
  parAutoTimer?: ReturnType<typeof setTimeout>;
  bingoState?: BingoRoomState;
  bingoRotation?: {
    gameNumber: number;
    previousGameRosterIds: string[];
    previousStarterId: string | null;
  };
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
    players: room.players.map(({ id, name, isHost, ready, joinedAt }) => ({
      id,
      name,
      isHost,
      ready: Boolean(ready),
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

  const broadcastFtpState = (room: InternalRoom) => {
    if (!room.ftpState) return;
    syncFtpParticipants(room.ftpState, room.players);
    for (const player of room.players) {
      io.to(player.socketId).emit(
        "ftp:state",
        toFtpPlayerView(room.ftpState, player.id)
      );
    }
  };

  const broadcastDonkeyState = (room: InternalRoom) => {
    if (!room.donkeyState) return;
    syncDonkeyParticipants(room.donkeyState, room.players);
    for (const player of room.players) {
      io.to(player.socketId).emit(
        "donkey:state",
        toDonkeyPlayerView(room.donkeyState, player.id)
      );
    }
  };

  const clearParAutoTimer = (room: InternalRoom) => {
    if (room.parAutoTimer) {
      clearTimeout(room.parAutoTimer);
      room.parAutoTimer = undefined;
    }
  };

  const broadcastParState = (room: InternalRoom) => {
    if (!room.parState) return;
    syncParParticipants(room.parState, room.players);
    clearParAutoTimer(room);

    if (room.parState.phase === "round_result" && room.parState.autoAdvanceAt) {
      const delay = Math.max(500, room.parState.autoAdvanceAt - Date.now());
      const roomCode = room.roomCode;
      room.parAutoTimer = setTimeout(() => {
        const liveRoom = roomsByCode.get(roomCode);
        if (!liveRoom?.parState) return;
        if (advanceParAutoRound(liveRoom.parState)) {
          broadcastParState(liveRoom);
        }
      }, delay);
      room.parAutoTimer.unref?.();
    }

    for (const player of room.players) {
      io.to(player.socketId).emit(
        "par:state",
        toParPlayerView(room.parState, player.id)
      );
    }
  };

  const broadcastBingoState = (room: InternalRoom) => {
    if (!room.bingoState) return;
    syncBingoParticipants(room.bingoState, room.players);
    room.bingoRotation = {
      gameNumber: room.bingoState.gameNumber,
      previousGameRosterIds:
        room.bingoState.previousGameRosterIds.length > 0
          ? room.bingoState.previousGameRosterIds
          : room.bingoState.participantIds,
      previousStarterId:
        room.bingoState.previousStarterId ?? room.bingoState.scheduledStarterId,
    };
    for (const player of room.players) {
      io.to(player.socketId).emit(
        "bingo:state",
        toBingoPlayerView(room.bingoState, player.id)
      );
    }
  };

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
      clearParAutoTimer(room);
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
    broadcastFtpState(room);
    broadcastDonkeyState(room);
    broadcastParState(room);
    broadcastBingoState(room);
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
        clearParAutoTimer(room);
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
          ready: true,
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
        broadcastFtpState(room);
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
          broadcastFtpState(room);
          broadcastDonkeyState(room);
          broadcastParState(room);
          broadcastBingoState(room);
          return;
        }

        if (room.status === "playing" && room.selectedGameSlug === "bingo") {
          ack?.({
            ok: false,
            error: "This Bingo match has already started and the player list is locked.",
          });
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
          ready: false,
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
        broadcastFtpState(room);
        broadcastDonkeyState(room);
        broadcastParState(room);
        broadcastBingoState(room);
      }
    );

    socket.on("room:leave", () => {
      removeSocketFromCurrentRoom(socket);
    });

    socket.on("room:toggle_ready", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender) return;

      sender.ready = !sender.ready;
      room.lastActivityAt = Date.now();
      io.to(room.roomId).emit("room:updated", toSnapshot(room));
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

      if (gameSlug === "bingo") {
        if (room.players.length < MIN_BINGO_PLAYERS) return;
        if (!room.players.every((p) => Boolean(p.ready))) return;
      }

      room.selectedGameSlug = gameSlug;
      room.status = "playing";
      room.exitedPlayers = [];
      room.eventHistory = [];
      clearParAutoTimer(room);
      room.ftpState =
        gameSlug === "find-the-person"
          ? createFtpRoomState(room.players)
          : undefined;
      room.donkeyState =
        gameSlug === "donkey-master"
          ? createDonkeyRoomState(room.players)
          : undefined;
      room.parState =
        gameSlug === "police-and-robber"
          ? createParRoomState(room.players)
          : undefined;
      room.bingoState =
        gameSlug === "bingo"
          ? createBingoRoomState(room.players, room.bingoRotation)
          : undefined;
      room.lastActivityAt = Date.now();

      const snapshot = toSnapshot(room);
      io.to(room.roomId).emit("room:updated", snapshot);
      io.to(room.roomId).emit("room:game_started", {
        room: snapshot,
        gameSlug,
      });
      broadcastFtpState(room);
      broadcastDonkeyState(room);
      broadcastParState(room);
      broadcastBingoState(room);
    });

    socket.on("room:return_lobby", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || !sender.isHost) return;

      clearParAutoTimer(room);
      room.status = "waiting";
      room.eventHistory = [];
      room.ftpState = undefined;
      room.donkeyState = undefined;
      room.parState = undefined;
      room.bingoState = undefined;
      room.lastActivityAt = Date.now();
      io.to(room.roomId).emit("room:updated", toSnapshot(room));
    });

    socket.on("bingo:request_state", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender) return;

      if (!room.bingoState && room.selectedGameSlug === "bingo") {
        room.bingoState = createBingoRoomState(room.players, room.bingoRotation);
      }
      if (!room.bingoState) return;
      syncBingoParticipants(room.bingoState, room.players);
      socket.emit("bingo:state", toBingoPlayerView(room.bingoState, sender.id));
    });

    socket.on(
      "bingo:action",
      (
        payload: BingoActionPayload,
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = socketToRoomCode.get(socket.id);
        if (!code) {
          ack?.({ ok: false, error: "Not connected to an active room." });
          return;
        }
        const room = roomsByCode.get(code);
        if (!room) {
          ack?.({ ok: false, error: "Multiplayer room not found." });
          return;
        }
        const sender = room.players.find((p) => p.socketId === socket.id);
        if (!sender) {
          ack?.({ ok: false, error: "Player session not found in room." });
          return;
        }
        if (!room.bingoState) {
          if (room.selectedGameSlug === "bingo") {
            room.bingoState = createBingoRoomState(room.players, room.bingoRotation);
          } else {
            ack?.({ ok: false, error: "Bingo match is not active." });
            return;
          }
        }
        const res = handleBingoAction(
          room.bingoState,
          sender.id,
          room.players,
          payload
        );
        room.lastActivityAt = Date.now();
        ack?.(res);
        if (res.ok) {
          broadcastBingoState(room);
        }
      }
    );

    socket.on("par:request_state", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender) return;

      if (!room.parState && room.selectedGameSlug === "police-and-robber") {
        room.parState = createParRoomState(room.players);
      }
      if (!room.parState) return;
      syncParParticipants(room.parState, room.players);
      socket.emit("par:state", toParPlayerView(room.parState, sender.id));
    });

    socket.on(
      "par:action",
      (
        payload: ParActionPayload,
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = socketToRoomCode.get(socket.id);
        if (!code) {
          ack?.({ ok: false, error: "Not connected to an active room." });
          return;
        }
        const room = roomsByCode.get(code);
        if (!room) {
          ack?.({ ok: false, error: "Multiplayer room not found." });
          return;
        }
        const sender = room.players.find((p) => p.socketId === socket.id);
        if (!sender) {
          ack?.({ ok: false, error: "Player session not found in room." });
          return;
        }
        if (!room.parState) {
          if (room.selectedGameSlug === "police-and-robber") {
            room.parState = createParRoomState(room.players);
          } else {
            ack?.({ ok: false, error: "Police and Robber match is not active." });
            return;
          }
        }
        const res = handleParAction(
          room.parState,
          sender.id,
          room.players,
          payload
        );
        room.lastActivityAt = Date.now();
        ack?.(res);
        if (res.ok) {
          broadcastParState(room);
        }
      }
    );

    socket.on("donkey:request_state", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender) return;

      if (!room.donkeyState && room.selectedGameSlug === "donkey-master") {
        room.donkeyState = createDonkeyRoomState(room.players);
      }
      if (!room.donkeyState) return;
      syncDonkeyParticipants(room.donkeyState, room.players);
      socket.emit("donkey:state", toDonkeyPlayerView(room.donkeyState, sender.id));
    });

    socket.on(
      "donkey:action",
      (
        payload: DonkeyActionPayload,
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = socketToRoomCode.get(socket.id);
        if (!code) {
          ack?.({ ok: false, error: "Not connected to an active room." });
          return;
        }
        const room = roomsByCode.get(code);
        if (!room) {
          ack?.({ ok: false, error: "Multiplayer room not found." });
          return;
        }
        const sender = room.players.find((p) => p.socketId === socket.id);
        if (!sender) {
          ack?.({ ok: false, error: "Player session not found in room." });
          return;
        }
        if (!room.donkeyState) {
          if (room.selectedGameSlug === "donkey-master") {
            room.donkeyState = createDonkeyRoomState(room.players);
          } else {
            ack?.({ ok: false, error: "Donkey Master match is not active." });
            return;
          }
        }
        const res = handleDonkeyAction(
          room.donkeyState,
          sender.id,
          room.players,
          payload
        );
        room.lastActivityAt = Date.now();
        ack?.(res);
        if (res.ok) {
          broadcastDonkeyState(room);
        }
      }
    );

    socket.on("ftp:request_state", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender) return;

      if (!room.ftpState && room.selectedGameSlug === "find-the-person") {
        room.ftpState = createFtpRoomState(room.players);
      }
      if (!room.ftpState) return;
      syncFtpParticipants(room.ftpState, room.players);
      socket.emit("ftp:state", toFtpPlayerView(room.ftpState, sender.id));
    });

    socket.on(
      "ftp:action",
      (
        payload: FtpActionPayload,
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = socketToRoomCode.get(socket.id);
        if (!code) {
          ack?.({ ok: false, error: "Not connected to an active room." });
          return;
        }
        const room = roomsByCode.get(code);
        if (!room) {
          ack?.({ ok: false, error: "Multiplayer room not found." });
          return;
        }
        const sender = room.players.find((p) => p.socketId === socket.id);
        if (!sender) {
          ack?.({ ok: false, error: "Player session not found in room." });
          return;
        }
        if (!room.ftpState) {
          if (room.selectedGameSlug === "find-the-person") {
            room.ftpState = createFtpRoomState(room.players);
          } else {
            ack?.({ ok: false, error: "Find the Person match is not active." });
            return;
          }
        }
        const res = handleFtpAction(
          room.ftpState,
          sender.id,
          room.players,
          payload
        );
        room.lastActivityAt = Date.now();
        ack?.(res);
        if (res.ok) {
          broadcastFtpState(room);
        }
      }
    );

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
