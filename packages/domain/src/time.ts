// Times are stored in UTC and shown in Vietnam time (Asia/Ho_Chi_Minh, UTC+7, no daylight saving).
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The Vietnam calendar day that contains `instant`, as the two UTC instants that bound it. */
export function vnDayRange(instant: Date): { start: Date; end: Date } {
  const shifted = instant.getTime() + VN_OFFSET_MS;
  const start = Math.floor(shifted / DAY_MS) * DAY_MS - VN_OFFSET_MS;
  return { start: new Date(start), end: new Date(start + DAY_MS) };
}

/** `HH:mm` on the Vietnam clock. */
export function formatVnTime(instant: Date): string {
  const shifted = new Date(instant.getTime() + VN_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}

/** `YYYY-MM-DD` of the Vietnam day that contains `instant`. */
export function vnDateKey(instant: Date): string {
  return new Date(instant.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * A customer may name a later time to collect or receive an order: not in the past, not before the
 * last batch is out, and on the same Vietnam day as that batch.
 */
export function isRequestedTimeAllowed(requested: Date, lastOut: Date, now: Date): boolean {
  return (
    requested.getTime() >= Math.max(lastOut.getTime(), now.getTime()) &&
    vnDateKey(requested) === vnDateKey(lastOut)
  );
}

/** The instant for a Vietnam wall-clock date (`YYYY-MM-DD`) and time (`HH:mm`), or null if malformed. */
export function fromVnLocal(date: string, time: string): Date | null {
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!day || !clock) return null;
  const [year, month, dayOfMonth] = [Number(day[1]), Number(day[2]), Number(day[3])];
  const [hour, minute] = [Number(clock[1]), Number(clock[2])];
  if (month < 1 || month > 12 || dayOfMonth < 1 || dayOfMonth > 31 || hour > 23 || minute > 59) {
    return null;
  }
  return new Date(Date.UTC(year, month - 1, dayOfMonth, hour, minute) - VN_OFFSET_MS);
}
