import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { io, type Socket } from 'socket.io-client';
import { describe, expect, it } from 'vitest';
import { createOrderWatch } from './order-watch';
import { createRealtimeServer } from './server';

describe('realtime server', () => {
  it('answers ping with pong', async () => {
    const httpServer = createServer();
    const server = createRealtimeServer(
      httpServer,
      ['http://localhost:3000'],
      createOrderWatch('test-secret'),
    );
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const { port } = httpServer.address() as AddressInfo;
    const client: Socket<ServerToClientEvents, ClientToServerEvents> = io(
      `http://localhost:${port}`,
    );

    const response = await new Promise<{ message: string }>((resolve) =>
      client.emit('ping', resolve),
    );

    expect(response.message).toBe('pong');
    client.close();
    await server.close();
  });

  it('tells only the holder of the token that an order was paid', async () => {
    const httpServer = createServer();
    const watch = createOrderWatch('test-secret');
    const server = createRealtimeServer(httpServer, ['http://localhost:3000'], watch);
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const { port } = httpServer.address() as AddressInfo;
    const connect = (): Socket<ServerToClientEvents, ClientToServerEvents> =>
      io(`http://localhost:${port}`);
    const owner = connect();
    const stranger = connect();
    const heard: string[] = [];
    stranger.on('payment:received', () => heard.push('stranger'));
    stranger.emit('order:watch', { orderId: 'o1', token: watch.sign('o2') });
    owner.emit('order:watch', { orderId: 'o1', token: watch.sign('o1') });
    // A ping answered after the watch request means the server has handled it.
    await new Promise((resolve) => owner.emit('ping', resolve));
    await new Promise((resolve) => stranger.emit('ping', resolve));

    const paid = new Promise<{ orderId: string }>((resolve) =>
      owner.on('payment:received', resolve),
    );
    server.paymentReceived('o1');

    expect(await paid).toEqual({ orderId: 'o1' });
    await new Promise((resolve) => stranger.emit('ping', resolve));
    expect(heard).toEqual([]);
    owner.close();
    stranger.close();
    await server.close();
  });
});
