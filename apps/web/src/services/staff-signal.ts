'use client';

import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';

/** Reloads the queries under `queryKey` whenever an order changes. Polling stays as the fallback. */
export function useStaffSignal(apiOrigin: string, token: string | null, queryKey: string) {
  const queryClient = useQueryClient();
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const listening = token !== null;

  useEffect(() => {
    if (!listening) return;
    // Socket.io connects to the API directly; rewrites cannot proxy WebSockets.
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(apiOrigin);
    // Again after every reconnect: the server forgets rooms when the connection drops.
    socket.on('connect', () => {
      if (tokenRef.current) socket.emit('staff:watch', { token: tokenRef.current });
    });
    socket.on('staff:orders-changed', () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    });
    return () => {
      socket.close();
    };
  }, [apiOrigin, listening, queryKey, queryClient]);
}
