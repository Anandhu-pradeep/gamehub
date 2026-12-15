"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import {
  MultiplayerGameContextValue,
  MultiplayerGameEvent,
  MultiplayerRoomSnapshot,
} from "@/types/multiplayer";

const MultiplayerContext = createContext<MultiplayerGameContextValue | null>(null);
const MP_SESSION_KEY = "gamehub_mp_active_session";

function saveActiveSession(roomCode: string, playerName: string) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      MP_SESSION_KEY,
      JSON.stringify({ roomCode, playerName })
    );
  } catch {
    // ignore storage errors
  }
}

function clearActiveSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(MP_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

function getOrCreateClientToken(): string {
  if (typeof window === "undefined") return "";
  const key = "gamehub_mp_client_token";
  let token = window.sessionStorage.getItem(key);
  if (!token) {
    token = `client-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    window.sessionStorage.setItem(key, token);
  }
  return token;
}

export function MultiplayerProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);
  const listenersRef = useRef<Set<(data: MultiplayerGameEvent) => void>>(new Set());
  const replayEventsRef = useRef<MultiplayerGameEvent[]>([]);
  const channelListenersRef = useRef<Map<string, Set<(data: unknown) => void>>>(
    new Map()
  );
  const latestChannelPayloadRef = useRef<Map<string, unknown>>(new Map());

  const [isConnected, setIsConnected] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);
  const [room, setRoom] = useState<MultiplayerRoomSnapshot | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const ensureSocket = useCallback((): Socket => {
    if (socketRef.current) return socketRef.current;

    const socket = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
      autoConnect: true,
    });

    socket.on("connect", () => {
      setIsConnected(true);
      setError(null);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("connect_error", () => {
      setIsConnected(false);
      setError("Realtime multiplayer server is unreachable. Check your connection.");
    });

    socket.on("room:updated", (snapshot: MultiplayerRoomSnapshot) => {
      setRoom(snapshot);
    });

    socket.on(
      "room:game_started",
      (payload: { room: MultiplayerRoomSnapshot; gameSlug: string }) => {
        setRoom(payload.room);
        if (payload.gameSlug) {
          router.push(`/games/${payload.gameSlug}/play?mode=multiplayer`);
        }
      }
    );

    socket.on("ftp:state", (data: unknown) => {
      latestChannelPayloadRef.current.set("ftp:state", data);
      const set = channelListenersRef.current.get("ftp:state");
      if (set) {
        for (const handler of set) {
          handler(data);
        }
      }
    });

    socket.on("donkey:state", (data: unknown) => {
      latestChannelPayloadRef.current.set("donkey:state", data);
      const set = channelListenersRef.current.get("donkey:state");
      if (set) {
        for (const handler of set) {
          handler(data);
        }
      }
    });

    socket.on("par:state", (data: unknown) => {
      latestChannelPayloadRef.current.set("par:state", data);
      const set = channelListenersRef.current.get("par:state");
      if (set) {
        for (const handler of set) {
          handler(data);
        }
      }
    });

    socket.on("bingo:state", (data: unknown) => {
      latestChannelPayloadRef.current.set("bingo:state", data);
      const set = channelListenersRef.current.get("bingo:state");
      if (set) {
        for (const handler of set) {
          handler(data);
        }
      }
    });

    socket.on("room:expired", (payload: { reason?: string }) => {
      clearActiveSession();
      replayEventsRef.current = [];
      latestChannelPayloadRef.current.clear();
      setRoom(null);
      setPlayerId(null);
      setError(payload?.reason || "Room expired due to inactivity.");
    });

    socket.on(
      "game:event",
      (data: { event: string; payload: unknown; fromPlayerId: string }) => {
        for (const handler of listenersRef.current) {
          handler(data);
        }
      }
    );

    socketRef.current = socket;
    return socket;
  }, [router]);

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  const createRoom = useCallback(
    async (name: string, gameSlug?: string): Promise<MultiplayerRoomSnapshot> => {
      setError(null);
      const socket = ensureSocket();
      const clientToken = getOrCreateClientToken();

      return new Promise((resolve, reject) => {
        socket.emit(
          "room:create",
          { playerName: name, clientToken, gameSlug },
          (res: {
            ok: boolean;
            room?: MultiplayerRoomSnapshot;
            playerId?: string;
            error?: string;
          }) => {
            if (!res?.ok || !res.room || !res.playerId) {
              const msg = res?.error || "Could not create room.";
              setError(msg);
              reject(new Error(msg));
              return;
            }
            replayEventsRef.current = [];
            saveActiveSession(res.room.roomCode, name.trim());
            setRoom(res.room);
            setPlayerId(res.playerId);
            setPlayerName(name.trim());
            resolve(res.room);
          }
        );
      });
    },
    [ensureSocket]
  );

  const joinRoom = useCallback(
    async (roomCode: string, name: string): Promise<MultiplayerRoomSnapshot> => {
      setError(null);
      const socket = ensureSocket();
      const clientToken = getOrCreateClientToken();

      return new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          const msg = "Connection timed out while joining the multiplayer room.";
          setError(msg);
          reject(new Error(msg));
        }, 6000);

        socket.emit(
          "room:join",
          { roomCode, playerName: name, clientToken },
          (res: {
            ok: boolean;
            room?: MultiplayerRoomSnapshot;
            playerId?: string;
            gameEvents?: MultiplayerGameEvent[];
            error?: string;
          }) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (!res?.ok || !res.room || !res.playerId) {
              const msg = res?.error || "Could not join room.";
              setError(msg);
              reject(new Error(msg));
              return;
            }
            const history = Array.isArray(res.gameEvents) ? res.gameEvents : [];
            if (history.length > 0) {
              replayEventsRef.current = history;
            } else {
              replayEventsRef.current = [];
            }
            saveActiveSession(res.room.roomCode, name.trim());
            setRoom(res.room);
            setPlayerId(res.playerId);
            setPlayerName(name.trim());
            resolve(res.room);
          }
        );
      });
    },
    [ensureSocket]
  );

  // Restore active multiplayer room session automatically across browser refreshes
  useEffect(() => {
    let cancelled = false;
    const finishRestore = () => {
      if (!cancelled) setIsRestoring(false);
    };

    const raw =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem(MP_SESSION_KEY)
        : null;
    if (!raw) {
      queueMicrotask(finishRestore);
      return () => {
        cancelled = true;
      };
    }

    try {
      const saved = JSON.parse(raw) as { roomCode?: string; playerName?: string };
      if (!saved?.roomCode || !saved?.playerName) {
        clearActiveSession();
        queueMicrotask(finishRestore);
        return () => {
          cancelled = true;
        };
      }

      const { roomCode, playerName: savedName } = saved;
      queueMicrotask(() => {
        if (cancelled) return;
        joinRoom(roomCode, savedName)
          .catch(() => {
            clearActiveSession();
          })
          .finally(finishRestore);
      });
    } catch {
      clearActiveSession();
      queueMicrotask(finishRestore);
    }

    return () => {
      cancelled = true;
    };
  }, [joinRoom]);

  const leaveRoom = useCallback(() => {
    clearActiveSession();
    replayEventsRef.current = [];
    latestChannelPayloadRef.current.clear();
    if (socketRef.current) {
      socketRef.current.emit("room:leave");
    }
    setRoom(null);
    setPlayerId(null);
    setError(null);
  }, []);

  const selectGame = useCallback((gameSlug: string) => {
    socketRef.current?.emit("room:select_game", { gameSlug });
  }, []);

  const startGame = useCallback((gameSlug: string) => {
    replayEventsRef.current = [];
    latestChannelPayloadRef.current.clear();
    socketRef.current?.emit("room:start_game", { gameSlug });
  }, []);

  const toggleReady = useCallback(() => {
    socketRef.current?.emit("room:toggle_ready");
  }, []);

  const returnToLobby = useCallback(() => {
    replayEventsRef.current = [];
    latestChannelPayloadRef.current.clear();
    socketRef.current?.emit("room:return_lobby");
  }, []);

  const emitGameEvent = useCallback((event: string, payload: unknown) => {
    socketRef.current?.emit("game:event", { event, payload });
  }, []);

  const subscribeGameEvents = useCallback(
    (
      handler: (data: MultiplayerGameEvent) => void,
      options?: { replayHistory?: boolean }
    ) => {
      listenersRef.current.add(handler);
      if (options?.replayHistory !== false && replayEventsRef.current.length > 0) {
        const pending = replayEventsRef.current;
        replayEventsRef.current = [];
        for (const ev of pending) {
          handler(ev);
        }
      }
      return () => {
        listenersRef.current.delete(handler);
      };
    },
    []
  );

  const sendServerAction = useCallback(
    <TRes = { ok: boolean; error?: string }>(
      channel: string,
      payload: unknown
    ): Promise<TRes> => {
      const socket = socketRef.current;
      if (!socket) {
        return Promise.resolve({
          ok: false,
          error: "Not connected to multiplayer server.",
        } as TRes);
      }
      return new Promise((resolve) => {
        socket.emit(channel, payload, (res: TRes) => {
          resolve(res);
        });
      });
    },
    []
  );

  const subscribeServerChannel = useCallback(
    <TData = unknown>(
      channel: string,
      handler: (data: TData) => void,
      requestChannel?: string
    ) => {
      let set = channelListenersRef.current.get(channel);
      if (!set) {
        set = new Set();
        channelListenersRef.current.set(channel, set);
      }
      const wrapped = handler as (data: unknown) => void;
      set.add(wrapped);

      if (latestChannelPayloadRef.current.has(channel)) {
        const cached = latestChannelPayloadRef.current.get(channel) as TData;
        queueMicrotask(() => handler(cached));
      }
      if (requestChannel && socketRef.current) {
        socketRef.current.emit(requestChannel);
      }

      return () => {
        set?.delete(wrapped);
      };
    },
    []
  );

  const value = useMemo<MultiplayerGameContextValue>(() => {
    const isHost = Boolean(room && playerId && room.hostId === playerId);
    const otherPlayers = room
      ? room.players.filter((p) => p.id !== playerId)
      : [];

    return {
      isConnected,
      isRestoring,
      room,
      playerId,
      playerName,
      isHost,
      otherPlayers,
      error,
      createRoom,
      joinRoom,
      leaveRoom,
      selectGame,
      startGame,
      toggleReady,
      returnToLobby,
      emitGameEvent,
      subscribeGameEvents,
      sendServerAction,
      subscribeServerChannel,
    };
  }, [
    isConnected,
    isRestoring,
    room,
    playerId,
    playerName,
    error,
    createRoom,
    joinRoom,
    leaveRoom,
    selectGame,
    startGame,
    toggleReady,
    returnToLobby,
    emitGameEvent,
    subscribeGameEvents,
    sendServerAction,
    subscribeServerChannel,
  ]);

  return (
    <MultiplayerContext.Provider value={value}>
      {children}
    </MultiplayerContext.Provider>
  );
}

export function useMultiplayer() {
  const ctx = useContext(MultiplayerContext);
  if (!ctx) {
    throw new Error("useMultiplayer must be used inside MultiplayerProvider");
  }
  return ctx;
}
