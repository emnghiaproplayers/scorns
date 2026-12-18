/** Socket.io event contracts. Clients never emit mutations over the socket. */
export type ClientToServerEvents = {
  /** Start listening to one order; the token comes with the order from the API. */
  'order:watch': (request: { orderId: string; token: string }) => void;
  ping: (reply: (response: { message: 'pong'; serverTime: string }) => void) => void;
};

export type ServerToClientEvents = {
  /** Sent after the payment is saved; the page then asks the API for the order again. */
  'payment:received': (event: { orderId: string }) => void;
  /** Sent when the hold ran out unpaid; the page then asks the API for the order again. */
  'order:expired': (event: { orderId: string }) => void;
};
