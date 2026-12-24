import { cn } from 'cn';
import type * as React from 'react';

/** The look of every text box and list; also usable on elements that are not the three below. */
export const fieldClass =
  'h-11 w-full rounded-lg border-[1.5px] bg-card px-3 text-foreground shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--color-espresso)_8%,transparent)] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50 aria-invalid:border-destructive';

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(fieldClass, className)} {...props} />;
}

export function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return <select data-slot="select" className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClass, 'h-auto py-2', className)}
      {...props}
    />
  );
}
