/** Current time source. Business rules receive a clock so that expiry tests never sleep. */
export type Clock = () => Date;

export const now: Clock = () => new Date();
