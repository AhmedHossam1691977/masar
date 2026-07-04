import express from 'express'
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

const app = express()
const port =process.env.PORT ||5050
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: true,
    credentials: true,
  },
});

app.use(express.json());
app.use(cors()); 
app.use(hpp());
app.use(helmet());
app.use(xss());
app.set("io", io);
registerChatSocket(io);
registerTrackingSocket(io);

app.get('/', (req, res) => res.send('Hello World!'))
bootstrap(app)

connectDB().then(() => {
  httpServer.listen(port, () => console.log(`Server is running on port ${port}`));
});
