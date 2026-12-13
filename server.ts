import http from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { registerMultiplayerSocketHandlers } from "./src/server/socket-rooms";

const dev =
  !process.argv.includes("--prod") && process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number.parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const httpServer = http.createServer((req, res) => {
      handle(req, res);
    });

    const io = new SocketIOServer(httpServer, {
      path: "/socket.io",
      cors: {
        origin: process.env.NEXT_PUBLIC_SITE_URL || "*",
        methods: ["GET", "POST"],
      },
      pingTimeout: 20_000,
      pingInterval: 10_000,
    });

    registerMultiplayerSocketHandlers(io);

    httpServer.listen(port, hostname, () => {
      console.log(
        `[GameHub] Ready on http://${hostname}:${port} (${dev ? "development" : "production"})`
      );
    });
  })
  .catch((err) => {
    console.error("[GameHub] Failed to start server:", err);
    process.exit(1);
  });
