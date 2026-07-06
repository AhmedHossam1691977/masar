import express from "express";
import { createServer } from "node:http";
import dotenv from "dotenv";
import cors from "cors";
import hpp from "hpp";
import helmet from "helmet";
import { xss } from "express-xss-sanitizer";
import { Server as SocketIOServer } from "socket.io";
import { connectDB } from "./database/database.connection.js";
import bootstrap from "./src/module/bootstrap.js";
import { registerChatSocket } from "./src/sockets/chat.socket.js";
import { registerTrackingSocket } from "./src/sockets/tracking.socket.js";
import listEndpoints from "express-list-endpoints";

dotenv.config({ quiet: true });

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error.message);
  console.error(error.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
  process.exit(1);
});

const app = express();
const port = process.env.PORT || 5000;
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: true,
    credentials: true,
  },
});

const httpDebug = process.env.HTTP_DEBUG !== "false";

const joinEndpointPath = (prefix, path) => {
  if (!path || path === "/") {
    return prefix;
  }

  return `${prefix}${path}`.replace(/\/{2,}/g, "/");
};

const listRegisteredEndpoints = (app) => {
  const appEndpoints = listEndpoints(app);

  if (appEndpoints.length > 0) {
    return appEndpoints;
  }

  const mountedRouters = app.get("mountedRouters") || [];
  const routerEndpoints = mountedRouters.flatMap(({ path, router }) =>
    listEndpoints(router).map((endpoint) => ({
      ...endpoint,
      path: joinEndpointPath(path, endpoint.path),
    }))
  );

  return [
    { path: "/", methods: ["GET"], middlewares: [] },
    { path: "/api/v1/", methods: ["GET"], middlewares: [] },
    ...routerEndpoints,
  ];
};

if (httpDebug) {
  app.use((req, res, next) => {
    console.log(
      `[http] incoming ${req.method} ${req.originalUrl} host=${req.headers.host} content-type=${req.headers["content-type"] || "-"}`
    );
    next();
  });
}

app.use(
  express.json({
    verify: (req, res, buffer) => {
      req.rawBody = buffer.toString("utf8");
    },
  })
);
app.use(cors());
app.use(hpp());
app.use(helmet());
app.use(xss());
app.set("io", io);
registerChatSocket(io);
registerTrackingSocket(io);

app.get("/", (req, res) => res.send("Hello World!"));
bootstrap(app);

console.log("[routes] Registered Express endpoints:");
console.table(listRegisteredEndpoints(app));

httpServer.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `[startup] Port ${port} is already in use. Stop the other process or set PORT to a free port.`
    );
  }

  throw error;
});

connectDB().then(() => {
  httpServer.listen(port, () => {
    const address = httpServer.address();
    const boundPort = typeof address === "object" && address ? address.port : port;
    console.log(`[startup] Express + Socket.IO server is listening on http://localhost:${boundPort}`);
  });
});
