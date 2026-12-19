'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';

/** A modal built on the browser's own <dialog>: focus stays inside and Escape closes it. */
export function Modal({
  title,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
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
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-lg border bg-background p-5 text-foreground backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-4 text-left">
        <div className="flex items-center justify-between gap-3">
          <h2 id={heading} className="text-2xl">
            {title}
          </h2>
          <Button type="button" variant="ghost" size="sm" onClick={() => ref.current?.close()}>
            {closeLabel}
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
