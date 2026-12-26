'use client';

import { cn } from 'cn';
import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';

/** A modal built on the browser's own <dialog>: focus stays inside and Escape closes it. */
export function Modal({
  title,
  closeLabel,
  onClose,
  className,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  /** For example a wider dialog for a table. */
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onClose={onClose}
      className={cn(
        'm-auto w-[min(24rem,calc(100vw-2rem))] animate-pop rounded-2xl border bg-background p-6 text-foreground shadow-lift backdrop:bg-black/55 backdrop:backdrop-blur-sm',
        className,
      )}
    >
      <div className="flex flex-col gap-4 text-left">
        <div className="flex items-center justify-between gap-3">
          <h2 id={heading} className="text-2xl">
            {title}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={() => ref.current?.close()}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
