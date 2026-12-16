import { siteUrl } from './site-url';

// Sample data for the learning project. The same values are seeded into the Branch table; when the
// settings screen exists (plan step 8) the pages will read them from the API instead.
export const shopInfo = {
  name: 'Scorns',
  address: 'Da Nang, Vietnam',
  hours: { open: '06:30', close: '20:00' },
  mapUrl: 'https://www.openstreetmap.org/search?query=Da%20Nang%2C%20Vietnam',
  url: siteUrl,
} as const;
