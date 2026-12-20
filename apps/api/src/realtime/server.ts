import type { Server as HttpServer } from 'node:http';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { Server } from 'socket.io';
import type { OrderWatch } from './order-watch';

const room = (orderId: string) => `order:${orderId}`;
const STAFF_ROOM = 'staff:orders';
const ovenRoom = (branchId: string) => `branch:${branchId}:oven`;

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
    // The oven board is public: it carries stock numbers only, so no token is needed.
    socket.on('oven:watch', (request) => {
      const { branchId } = request ?? {};
      if (typeof branchId === 'string' && branchId.length <= 64) {
        void socket.join(ovenRoom(branchId));
      }
    });
    socket.on('staff:watch', (request) => {
      const { token } = request ?? {};
      if (typeof token === 'string' && orderWatch.checkStaff(token)) void socket.join(STAFF_ROOM);
    });
    socket.on('order:watch', (request) => {
      const { orderId, token } = request ?? {};
      if (typeof orderId !== 'string' || typeof token !== 'string') return;
      if (orderWatch.check(orderId, token)) void socket.join(room(orderId));
    });
  });

  return {
    close: () => io.close(),
    stockChanged: (
      branchId: string,
      event: { batchId: string; available: number; status: string },
    ) => {
      io.to(ovenRoom(branchId)).emit('oven:batch-updated', event);
    },
    paymentReceived: (orderId: string) => {
      io.to(room(orderId)).emit('payment:received', { orderId });
      // A newly paid order: the counter rings its bell.
      io.to(STAFF_ROOM).emit('staff:orders-changed', { orderId, status: 'PAID', fresh: true });
    },
    staffChanged: (orderId: string, status: string) => {
      io.to(STAFF_ROOM).emit('staff:orders-changed', { orderId, status, fresh: false });
      // The customer's own page follows along (prepared, ready, handed over).
      io.to(room(orderId)).emit('payment:received', { orderId });
    },
    orderExpired: (orderId: string) => {
      io.to(room(orderId)).emit('order:expired', { orderId });
    },
  };
}
