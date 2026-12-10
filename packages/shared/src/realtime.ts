/** Socket.io event contracts. Clients never emit mutations over the socket. */
export type ClientToServerEvents = {
  ping: (reply: (response: { message: 'pong'; serverTime: string }) => void) => void;
};

export type ServerToClientEvents = Record<string, never>;
