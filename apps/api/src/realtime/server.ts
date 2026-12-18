import type { Server as HttpServer } from 'node:http';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { Server } from 'socket.io';
import type { OrderWatch } from './order-watch';

const room = (orderId: string) => `order:${orderId}`;

/** Attaches Socket.io to the HTTP server. Clients only listen; they never change anything. */
export function createRealtimeServer(
  httpServer: HttpServer,
  webOrigins: string[],
  orderWatch: OrderWatch,
) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: { origin: webOrigins },
  });

  io.on('connection', (socket) => {
    socket.on('ping', (reply) => {
      if (typeof reply === 'function') {
        reply({ message: 'pong', serverTime: new Date().toISOString() });
      }
    });
    socket.on('order:watch', (request) => {
      const { orderId, token } = request ?? {};
      if (typeof orderId !== 'string' || typeof token !== 'string') return;
      if (orderWatch.check(orderId, token)) void socket.join(room(orderId));
    });
  });

  return {
    close: () => io.close(),
    paymentReceived: (orderId: string) => {
      io.to(room(orderId)).emit('payment:received', { orderId });
    },
    orderExpired: (orderId: string) => {
      io.to(room(orderId)).emit('order:expired', { orderId });
    },
  };
}
