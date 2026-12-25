/** A day as people write it ("25 December 2026"), always in the shop's time zone. */
export const formatDay = (date: Date | string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(date));
