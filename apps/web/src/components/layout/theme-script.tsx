'use client';

import { themeScript } from '@/utils/theme';

// The pattern of the Next.js guide "preventing flash before hydration": the browser runs the script
// from the server's HTML, and React does not warn when it meets the tag again on the client.
export function ThemeScript() {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string of our own.
      dangerouslySetInnerHTML={{ __html: themeScript }}
    />
  );
}
