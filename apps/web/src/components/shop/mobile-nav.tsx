'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

/** The phone menu: one button that drops the page links down under the header. */
export function MobileNav({
  openLabel,
  closeLabel,
  children,
  className = 'md:hidden',
}: {
  openLabel: string;
  closeLabel: string;
  children: ReactNode;
  /** Says from which screen width the menu button goes away. */
  className?: string;
}) {
  const pathname = usePathname();
  // Remembers where it was opened, so arriving on another page closes it by itself.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;
  const label = open ? closeLabel : openLabel;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenedOn(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className={className}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpenedOn(open ? null : pathname)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </Button>
      {open && (
        // Tapping the link of the current page changes no address, so close on any tap too.
        // biome-ignore lint/a11y/useKeyWithClickEvents: the links inside handle the keyboard
        // biome-ignore lint/a11y/noStaticElementInteractions: only listens to its own links
        <div
          id="mobile-menu"
          onClick={() => setOpenedOn(null)}
          className="absolute inset-x-0 top-full animate-rise border-b bg-card shadow-lift"
        >
          {children}
        </div>
      )}
    </div>
  );
}
