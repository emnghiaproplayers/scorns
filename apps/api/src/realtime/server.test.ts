import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { io, type Socket } from 'socket.io-client';
import { describe, expect, it } from 'vitest';
import { createRealtimeServer } from './server';

describe('realtime server', () => {
  it('answers ping with pong', async () => {
    const httpServer = createServer();
    const server = createRealtimeServer(httpServer, ['http://localhost:3000']);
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
});
