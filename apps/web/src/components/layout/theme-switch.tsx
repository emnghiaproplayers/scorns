'use client';

import { Moon, Sun } from 'lucide-react';
import { useLayoutEffect } from 'react';
import { Button } from '@/components/ui/button';
import { applyTheme, preferredTheme, saveTheme } from '@/utils/theme';

export function ThemeSwitch({ label }: { label: string }) {
  // A language change remounts the layout and may rebuild <html>, so put the theme back.
  useLayoutEffect(() => applyTheme(preferredTheme()), []);

  return (
    <Button
      variant="outline"
      size="icon"
      className="sm:w-16"
      aria-label={label}
      title={label}
      onClick={() =>
        saveTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
      }
    >
      {/* Both icons are in the page and CSS picks one, so server and browser render the same. */}
      <Moon className="dark:hidden" aria-hidden="true" />
      <Sun className="hidden dark:block" aria-hidden="true" />
    </Button>
  );
}
