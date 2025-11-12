import { Server as SocketIOServer } from "socket.io";

let globalIO: SocketIOServer | null = null;

export function setGlobalIO(io: SocketIOServer) {
  globalIO = io;
}

export function getGlobalIO(): SocketIOServer | null {
  return globalIO;
}
