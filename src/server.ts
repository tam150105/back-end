import http from "http";
import dotenv from "dotenv";
import app from "./app";
import { connectDB } from "./config/db";
import { initSocket } from "./socket";

dotenv.config();
const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  const server = http.createServer(app);
  initSocket(server);
  server.listen(PORT, () => {
    console.log(`🚀 Server + Socket listening on http://localhost:${PORT}`);
  });
});