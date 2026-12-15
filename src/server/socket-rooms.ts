import crypto from "crypto";
import type { Server as SocketIOServer, Socket } from "socket.io";
import type {
  ExitedRoomPlayer,
  MultiplayerRoomSnapshot,
  PendingJoinRequest,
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
  AUTO_NEXT_ROUND_DELAY_MS,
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
import {
  advanceImposterDrawingTimer,
  createImposterDrawingState,
  handleImposterDrawingAction,
  ImposterDrawingRoomState,
  MAX_IMP_DRAW_PLAYERS,
  syncImposterDrawingParticipants,
  toImposterDrawingView,
} from "./imposter-drawing-engine";
import type { ImposterDrawingActionPayload } from "../game/imposter-drawing/types";
import {
  persistDrawingSession,
  persistDrawingSubmission,
  persistDrawingVote,
} from "../lib/imposter-drawing-db";

const DEFAULT_MAX_PLAYERS = 8;
const TIC_TAC_MAX_PLAYERS = 6;
const IMPOSTER_MAX_PLAYERS = 8;
const FTP_MAX_PLAYERS = 2;

function getMaxPlayersForGame(slug: string | null): number {
  if (slug === "tic-tac") return TIC_TAC_MAX_PLAYERS;
  if (slug === "imposter") return IMPOSTER_MAX_PLAYERS;
  if (slug === "imposter-drawing") return MAX_IMP_DRAW_PLAYERS;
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

interface DepartedSeat {
  playerId: string;
  clientToken: string;
  name: string;
  normalizedName: string;
  joinedAt: number;
  exitedAt: number;
}

interface InternalPendingJoinRequest extends PendingJoinRequest {
  socketId: string;
  clientToken: string;
  normalizedName: string;
}

interface InternalRoom {
  roomId: string;
  roomCode: string;
  hostId: string;
  status: "waiting" | "playing";
  selectedGameSlug: string | null;
  players: InternalPlayer[];
  exitedPlayers: ExitedRoomPlayer[];
  departedSeats: DepartedSeat[];
  pendingJoinRequests: InternalPendingJoinRequest[];
  clientRoundBreak: boolean | null;
  lastRoundBreak?: boolean;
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
  impDrawState?: ImposterDrawingRoomState;
  impDrawAutoTimer?: ReturnType<typeof setTimeout>;
  createdAt: number;
  lastActivityAt: number;
}

function computeIsRoundBreak(room: InternalRoom): boolean {
  if (room.status === "waiting") return true;
  if (room.selectedGameSlug === "police-and-robber" && room.parState) {
    return (
      room.parState.phase === "round_result" ||
      room.parState.phase === "game_over" ||
      room.parState.phase === "waiting_players"
    );
  }
  if (room.selectedGameSlug === "bingo" && room.bingoState) {
    return (
      room.bingoState.phase === "finished" ||
      room.bingoState.phase === "setup"
    );
  }
  if (room.selectedGameSlug === "donkey-master" && room.donkeyState) {
    return (
      room.donkeyState.phase === "finished" ||
      room.donkeyState.phase === "waiting_players"
    );
  }
  if (room.selectedGameSlug === "find-the-person" && room.ftpState) {
    return (
      room.ftpState.phase === "finished" ||
      room.ftpState.phase === "waiting_players"
    );
  }
  if (room.selectedGameSlug === "imposter-drawing" && room.impDrawState) {
    return (
      room.impDrawState.phase === "WAITING_FOR_PLAYERS" ||
      room.impDrawState.phase === "RESULTS" ||
      room.impDrawState.phase === "FINISHED"
    );
  }
  if (room.clientRoundBreak !== null) {
    return room.clientRoundBreak;
  }
  return false;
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
    pendingJoinRequests: room.pendingJoinRequests.map(
      ({ requestId, name, requestedAt }) => ({
        requestId,
        name,
        requestedAt,
      })
    ),
    isRoundBreak: computeIsRoundBreak(room),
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
  const socketToPendingCode = new Map<string, string>();

  const emitRoomSnapshot = (room: InternalRoom) => {
    room.lastRoundBreak = computeIsRoundBreak(room);
    io.to(room.roomId).emit("room:updated", toSnapshot(room));
  };

  const emitRoomIfBreakChanged = (room: InternalRoom) => {
    const brk = computeIsRoundBreak(room);
    if (room.lastRoundBreak !== brk) {
      room.lastRoundBreak = brk;
      io.to(room.roomId).emit("room:updated", toSnapshot(room));
    }
  };

  const broadcastFtpState = (room: InternalRoom) => {
    if (!room.ftpState) return;
    syncFtpParticipants(room.ftpState, room.players);
    for (const player of room.players) {
      io.to(player.socketId).emit(
        "ftp:state",
        toFtpPlayerView(room.ftpState, player.id)
      );
    }
    emitRoomIfBreakChanged(room);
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
    emitRoomIfBreakChanged(room);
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

    if (room.parState.phase === "round_result") {
      if (room.pendingJoinRequests.length > 0) {
        // Pause next-round auto-advance while Host decides pending join requests
        room.parState.autoAdvanceAt = null;
      } else if (room.parState.autoAdvanceAt) {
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
    }

    for (const player of room.players) {
      io.to(player.socketId).emit(
        "par:state",
        toParPlayerView(room.parState, player.id)
      );
    }
    emitRoomIfBreakChanged(room);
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
    emitRoomIfBreakChanged(room);
  };

  const clearImpDrawAutoTimer = (room: InternalRoom) => {
    if (room.impDrawAutoTimer) {
      clearTimeout(room.impDrawAutoTimer);
      room.impDrawAutoTimer = undefined;
    }
  };

  const persistImpDrawSessionSnapshot = (state: ImposterDrawingRoomState) => {
    void persistDrawingSession({
      gameId: state.gameId,
      roomId: state.roomId,
      secretWord: state.secretWord,
      imposterPlayerId: state.imposterPlayerId,
      currentRound: state.currentRound,
      currentDrawingPlayerId: state.currentDrawingPlayerId,
      status: state.phase,
      turnOrder: state.turnOrder,
    });
  };

  const broadcastImpDrawState = (room: InternalRoom) => {
    if (!room.impDrawState) return;
    syncImposterDrawingParticipants(room.impDrawState, room.players);
    clearImpDrawAutoTimer(room);

    if (room.impDrawState.phaseEndsAt !== null) {
      const delay = Math.max(250, room.impDrawState.phaseEndsAt - Date.now());
      const roomCode = room.roomCode;
      room.impDrawAutoTimer = setTimeout(() => {
        const liveRoom = roomsByCode.get(roomCode);
        if (!liveRoom?.impDrawState) return;
        const prevCount = liveRoom.impDrawState.drawings.length;
        if (advanceImposterDrawingTimer(liveRoom.impDrawState)) {
          if (liveRoom.impDrawState.drawings.length > prevCount) {
            const latest =
              liveRoom.impDrawState.drawings[
                liveRoom.impDrawState.drawings.length - 1
              ];
            void persistDrawingSubmission(liveRoom.impDrawState.gameId, latest);
          }
          persistImpDrawSessionSnapshot(liveRoom.impDrawState);
          broadcastImpDrawState(liveRoom);
        }
      }, delay);
      room.impDrawAutoTimer.unref?.();
    }

    for (const player of room.players) {
      io.to(player.socketId).emit(
        "impdraw:state",
        toImposterDrawingView(room.impDrawState, player.id)
      );
    }
    emitRoomIfBreakChanged(room);
  };

  const removePendingRequestBySocket = (socket: Socket) => {
    const pendingCode = socketToPendingCode.get(socket.id);
    if (!pendingCode) return;
    socketToPendingCode.delete(socket.id);

    const room = roomsByCode.get(pendingCode);
    if (!room) return;
    const before = room.pendingJoinRequests.length;
    room.pendingJoinRequests = room.pendingJoinRequests.filter(
      (r) => r.socketId !== socket.id
    );
    if (room.pendingJoinRequests.length !== before) {
      if (
        room.parState?.phase === "round_result" &&
        room.pendingJoinRequests.length === 0 &&
        room.parState.autoAdvanceAt === null
      ) {
        room.parState.autoAdvanceAt = Date.now() + AUTO_NEXT_ROUND_DELAY_MS;
        broadcastParState(room);
      }
      emitRoomSnapshot(room);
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

    if (room.status === "playing") {
      room.departedSeats = [
        ...room.departedSeats.filter(
          (s) =>
            s.playerId !== departing.id &&
            s.clientToken !== departing.clientToken &&
            s.normalizedName !== departing.name.toLowerCase()
        ),
        {
          playerId: departing.id,
          clientToken: departing.clientToken,
          name: departing.name,
          normalizedName: departing.name.toLowerCase(),
          joinedAt: departing.joinedAt,
          exitedAt: Date.now(),
        },
      ].slice(-16);
    }

    if (room.players.length === 0) {
      clearParAutoTimer(room);
      clearImpDrawAutoTimer(room);
      for (const req of room.pendingJoinRequests) {
        socketToPendingCode.delete(req.socketId);
        io.to(req.socketId).emit("room:join_declined", {
          roomCode,
          message: "Room closed because all players left.",
        });
      }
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
    emitRoomSnapshot(room);
    broadcastFtpState(room);
    broadcastDonkeyState(room);
    broadcastParState(room);
    broadcastBingoState(room);
    broadcastImpDrawState(room);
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
        clearImpDrawAutoTimer(room);
        io.to(room.roomId).emit("room:expired", {
          roomCode: code,
          reason: "Room expired due to inactivity.",
        });
        for (const p of room.players) {
          if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
          socketToRoomCode.delete(p.socketId);
        }
        for (const req of room.pendingJoinRequests) {
          socketToPendingCode.delete(req.socketId);
          io.to(req.socketId).emit("room:join_declined", {
            roomCode: code,
            message: "Room expired due to inactivity.",
          });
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

        // Ensure socket leaves any previous room or pending request
        removePendingRequestBySocket(socket);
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
          departedSeats: [],
          pendingJoinRequests: [],
          clientRoundBreak: null,
          eventHistory: [],
          createdAt: now,
          lastActivityAt: now,
        };

        roomsByCode.set(roomCode, room);
        socketToRoomCode.set(socket.id, roomCode);
        socket.join(room.roomId);

        const snapshot = toSnapshot(room);
        room.lastRoundBreak = snapshot.isRoundBreak;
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
          pendingApproval?: boolean;
          request?: {
            requestId: string;
            roomCode: string;
            gameSlug: string | null;
            playerName: string;
          };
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

        removePendingRequestBySocket(socket);

        // 1. Active session reconnect (same browser tab / within grace period)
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
          emitRoomSnapshot(room);
          broadcastFtpState(room);
          broadcastDonkeyState(room);
          broadcastParState(room);
          broadcastBingoState(room);
          broadcastImpDrawState(room);
          if (room.status === "playing" && room.selectedGameSlug) {
            socket.emit("room:game_started", {
              room: snapshot,
              gameSlug: room.selectedGameSlug,
            });
          }
          return;
        }

        const maxPlayers = getMaxPlayersForGame(room.selectedGameSlug);
        const normalizedJoinName = playerName.toLowerCase();

        // 2. Existing player who exited/disconnected earlier reclaiming their seat mid-match
        const departedSeat =
          room.status === "playing"
            ? room.departedSeats.find(
                (s) =>
                  s.clientToken === clientToken ||
                  s.normalizedName === normalizedJoinName
              )
            : undefined;

        if (departedSeat) {
          if (room.players.length >= maxPlayers) {
            ack?.({
              ok: false,
              error: `This room is full (maximum ${maxPlayers} players).`,
            });
            return;
          }

          removeSocketFromCurrentRoom(socket);

          const restoredPlayer: InternalPlayer = {
            id: departedSeat.playerId,
            name: playerName,
            isHost: false,
            ready: true,
            joinedAt: departedSeat.joinedAt,
            socketId: socket.id,
            clientToken,
          };

          room.players.push(restoredPlayer);
          room.departedSeats = room.departedSeats.filter(
            (s) => s.playerId !== departedSeat.playerId
          );
          room.exitedPlayers = room.exitedPlayers.filter(
            (p) =>
              p.id !== departedSeat.playerId &&
              p.name.toLowerCase() !== normalizedJoinName
          );
          room.lastActivityAt = now;
          socketToRoomCode.set(socket.id, roomCode);
          socket.join(room.roomId);

          const snapshot = toSnapshot(room);
          ack?.({
            ok: true,
            room: snapshot,
            playerId: restoredPlayer.id,
            gameEvents: room.eventHistory,
          });
          emitRoomSnapshot(room);
          broadcastFtpState(room);
          broadcastDonkeyState(room);
          broadcastParState(room);
          broadcastBingoState(room);
          broadcastImpDrawState(room);
          if (room.selectedGameSlug) {
            socket.emit("room:game_started", {
              room: snapshot,
              gameSlug: room.selectedGameSlug,
            });
          }
          return;
        }

        if (room.players.length >= maxPlayers) {
          ack?.({
            ok: false,
            error: `This room is full (maximum ${maxPlayers} players).`,
          });
          return;
        }

        // 3. Brand new player attempting to join while a match is already in progress -> request Host approval
        if (room.status === "playing") {
          removeSocketFromCurrentRoom(socket);

          const existingReq = room.pendingJoinRequests.find(
            (r) =>
              r.clientToken === clientToken ||
              r.normalizedName === normalizedJoinName
          );
          let requestRecord: InternalPendingJoinRequest;
          if (existingReq) {
            socketToPendingCode.delete(existingReq.socketId);
            existingReq.socketId = socket.id;
            existingReq.clientToken = clientToken;
            existingReq.name = playerName;
            existingReq.normalizedName = normalizedJoinName;
            existingReq.requestedAt = now;
            requestRecord = existingReq;
          } else {
            requestRecord = {
              requestId: `req-${crypto.randomBytes(6).toString("hex")}`,
              name: playerName,
              normalizedName: normalizedJoinName,
              requestedAt: now,
              socketId: socket.id,
              clientToken,
            };
            room.pendingJoinRequests.push(requestRecord);
          }

          socketToPendingCode.set(socket.id, roomCode);
          room.lastActivityAt = now;

          ack?.({
            ok: true,
            pendingApproval: true,
            request: {
              requestId: requestRecord.requestId,
              roomCode,
              gameSlug: room.selectedGameSlug,
              playerName,
            },
          });

          if (room.parState?.phase === "round_result") {
            broadcastParState(room);
          }
          emitRoomSnapshot(room);
          return;
        }

        // 4. Waiting lobby join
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
        emitRoomSnapshot(room);
        broadcastFtpState(room);
        broadcastDonkeyState(room);
        broadcastParState(room);
        broadcastBingoState(room);
        broadcastImpDrawState(room);
      }
    );

    socket.on("room:cancel_join_request", () => {
      removePendingRequestBySocket(socket);
    });

    socket.on(
      "room:respond_join_request",
      (
        payload: { requestId?: string; accept?: boolean },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = socketToRoomCode.get(socket.id);
        if (!code) {
          ack?.({ ok: false, error: "Not in an active room." });
          return;
        }
        const room = roomsByCode.get(code);
        if (!room) {
          ack?.({ ok: false, error: "Room not found." });
          return;
        }
        const sender = room.players.find((p) => p.socketId === socket.id);
        if (!sender || !sender.isHost) {
          ack?.({ ok: false, error: "Only the host can respond to join requests." });
          return;
        }

        const reqId = String(payload?.requestId ?? "");
        const idx = room.pendingJoinRequests.findIndex(
          (r) => r.requestId === reqId
        );
        if (idx === -1) {
          ack?.({ ok: false, error: "Join request is no longer pending." });
          return;
        }

        const [req] = room.pendingJoinRequests.splice(idx, 1);
        socketToPendingCode.delete(req.socketId);
        room.lastActivityAt = Date.now();

        const resumeParTimerIfReady = () => {
          if (
            room.parState?.phase === "round_result" &&
            room.pendingJoinRequests.length === 0
          ) {
            room.parState.autoAdvanceAt =
              Date.now() + AUTO_NEXT_ROUND_DELAY_MS;
          }
        };

        if (!payload?.accept) {
          io.to(req.socketId).emit("room:join_declined", {
            roomCode: room.roomCode,
            message: "The host declined your request to join the game.",
          });
          resumeParTimerIfReady();
          emitRoomSnapshot(room);
          broadcastParState(room);
          ack?.({ ok: true });
          return;
        }

        const maxPlayers = getMaxPlayersForGame(room.selectedGameSlug);
        if (room.players.length >= maxPlayers) {
          io.to(req.socketId).emit("room:join_declined", {
            roomCode: room.roomCode,
            message: `Room ${room.roomCode} is already full.`,
          });
          resumeParTimerIfReady();
          emitRoomSnapshot(room);
          broadcastParState(room);
          ack?.({ ok: false, error: `Room is full (maximum ${maxPlayers} players).` });
          return;
        }

        const targetSocket = io.sockets.sockets.get(req.socketId);
        if (!targetSocket) {
          resumeParTimerIfReady();
          emitRoomSnapshot(room);
          broadcastParState(room);
          ack?.({ ok: false, error: "That player disconnected before entering." });
          return;
        }

        const newPlayerId = `player-${crypto.randomBytes(6).toString("hex")}`;
        const joinedAt = Date.now();
        const admittedPlayer: InternalPlayer = {
          id: newPlayerId,
          name: req.name,
          isHost: false,
          ready: true,
          joinedAt,
          socketId: req.socketId,
          clientToken: req.clientToken,
        };

        room.players.push(admittedPlayer);
        room.exitedPlayers = room.exitedPlayers.filter(
          (p) => p.name.toLowerCase() !== req.normalizedName
        );
        socketToRoomCode.set(req.socketId, room.roomCode);
        targetSocket.join(room.roomId);

        resumeParTimerIfReady();

        const snapshot = toSnapshot(room);
        room.lastRoundBreak = snapshot.isRoundBreak;
        io.to(req.socketId).emit("room:join_approved", {
          room: snapshot,
          playerId: admittedPlayer.id,
          playerName: admittedPlayer.name,
          gameSlug: room.selectedGameSlug,
          gameEvents: room.eventHistory,
        });
        io.to(room.roomId).emit("room:updated", snapshot);
        broadcastFtpState(room);
        broadcastDonkeyState(room);
        broadcastParState(room);
        broadcastBingoState(room);
        broadcastImpDrawState(room);
        ack?.({ ok: true });
      }
    );

    socket.on("room:round_break", (payload: { isBreak?: boolean }) => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || !sender.isHost) return;

      room.clientRoundBreak = Boolean(payload?.isBreak);
      emitRoomIfBreakChanged(room);
    });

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
      room.departedSeats = [];
      room.clientRoundBreak = false;
      room.eventHistory = [];
      clearParAutoTimer(room);
      clearImpDrawAutoTimer(room);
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
      room.impDrawState =
        gameSlug === "imposter-drawing"
          ? createImposterDrawingState(room.players, room.roomId)
          : undefined;
      if (room.impDrawState) {
        persistImpDrawSessionSnapshot(room.impDrawState);
      }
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
      broadcastImpDrawState(room);
    });

    socket.on("room:return_lobby", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender || !sender.isHost) return;

      clearParAutoTimer(room);
      clearImpDrawAutoTimer(room);
      room.status = "waiting";
      room.departedSeats = [];
      room.clientRoundBreak = null;
      room.eventHistory = [];
      room.ftpState = undefined;
      room.donkeyState = undefined;
      room.parState = undefined;
      room.bingoState = undefined;
      room.impDrawState = undefined;
      room.lastActivityAt = Date.now();
      io.to(room.roomId).emit("room:updated", toSnapshot(room));
    });

    socket.on("impdraw:request_state", () => {
      const code = socketToRoomCode.get(socket.id);
      if (!code) return;
      const room = roomsByCode.get(code);
      if (!room) return;
      const sender = room.players.find((p) => p.socketId === socket.id);
      if (!sender) return;

      if (!room.impDrawState && room.selectedGameSlug === "imposter-drawing") {
        room.impDrawState = createImposterDrawingState(room.players, room.roomId);
        persistImpDrawSessionSnapshot(room.impDrawState);
      }
      if (!room.impDrawState) return;
      syncImposterDrawingParticipants(room.impDrawState, room.players);
      socket.emit(
        "impdraw:state",
        toImposterDrawingView(room.impDrawState, sender.id)
      );
    });

    socket.on(
      "impdraw:live_strokes",
      (payload: { strokes?: unknown }) => {
        const code = socketToRoomCode.get(socket.id);
        if (!code) return;
        const room = roomsByCode.get(code);
        if (!room?.impDrawState) return;
        const sender = room.players.find((p) => p.socketId === socket.id);
        if (!sender) return;

        const st = room.impDrawState;
        if (st.phase !== "ROUND_1" && st.phase !== "ROUND_2") return;
        if (st.currentDrawingPlayerId !== sender.id) return;
        if (!Array.isArray(payload?.strokes) || payload.strokes.length > 250) {
          return;
        }

        socket.to(room.roomId).emit("impdraw:live_strokes", {
          gameId: st.gameId,
          roundNumber: st.currentRound,
          playerId: sender.id,
          strokes: payload.strokes,
        });
      }
    );

    socket.on(
      "impdraw:action",
      (
        payload: ImposterDrawingActionPayload,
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
        if (!room.impDrawState) {
          if (room.selectedGameSlug === "imposter-drawing") {
            room.impDrawState = createImposterDrawingState(
              room.players,
              room.roomId
            );
          } else {
            ack?.({
              ok: false,
              error: "Imposter: Drawing Edition match is not active.",
            });
            return;
          }
        }
        const res = handleImposterDrawingAction(
          room.impDrawState,
          sender.id,
          room.players,
          payload
        );
        room.lastActivityAt = Date.now();
        ack?.({ ok: res.ok, error: res.error });
        if (res.ok) {
          if (res.persistedSubmission) {
            void persistDrawingSubmission(
              room.impDrawState.gameId,
              res.persistedSubmission
            );
          }
          if (res.persistedVote) {
            void persistDrawingVote(res.persistedVote);
          }
          if (res.sessionUpdated) {
            persistImpDrawSessionSnapshot(room.impDrawState);
          }
          broadcastImpDrawState(room);
        }
      }
    );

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
      if (
        payload.event === "imposter:round" ||
        payload.event === "tictac:reset"
      ) {
        room.clientRoundBreak = false;
        emitRoomIfBreakChanged(room);
      } else if (
        payload.event === "imposter:back_lobby" ||
        payload.event === "imposter:round_break" ||
        payload.event === "tictac:round_break"
      ) {
        room.clientRoundBreak = true;
        emitRoomIfBreakChanged(room);
      }

      if (
        payload.event === "imposter:round_break" ||
        payload.event === "tictac:round_break"
      ) {
        return;
      }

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
      removePendingRequestBySocket(socket);
      scheduleDisconnectRemoval(socket);
    });
  });
}
