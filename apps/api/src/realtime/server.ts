import type { Server as HttpServer } from 'node:http';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { Server } from 'socket.io';

/** Attaches Socket.io to the HTTP server. Token handshake and rooms arrive with plan step 3.1. */
export function createRealtimeServer(httpServer: HttpServer, webOrigins: string[]) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: { origin: webOrigins },
  });

  io.on('connection', (socket) => {
    socket.on('ping', (reply) => {
      if (typeof reply === 'function') {
        reply({ message: 'pong', serverTime: new Date().toISOString() });
      }
    });
  });

  return io;
}
