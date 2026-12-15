'use client';

import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

const t = messages[DEFAULT_LOCALE].realtime;

export function PingPanel({ apiOrigin }: { apiOrigin: string }) {
  const [connected, setConnected] = useState(false);
  const [reply, setReply] = useState<string | null>(null);

  useEffect(() => {
    // Socket.io connects to the API directly; rewrites cannot proxy WebSockets.
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(apiOrigin);
    socket.on('connect', () => {
      setConnected(true);
      const startedAt = performance.now();
      socket.emit('ping', ({ message }) => {
        setReply(`${message} (${Math.round(performance.now() - startedAt)} ms)`);
      });
    });
    socket.on('disconnect', () => setConnected(false));
    return () => {
      socket.close();
    };
  }, [apiOrigin]);

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-4" aria-live="polite">
      <p
        data-testid="socket-state"
        className={connected ? 'text-success' : 'text-muted-foreground'}
      >
        {connected ? t.connected : t.connecting}
      </p>
      <p data-testid="socket-reply" className="tabular-nums">
        {reply ?? t.waiting}
      </p>
    </div>
  );
}
