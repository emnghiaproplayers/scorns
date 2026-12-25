import { cn } from 'cn';
import type * as React from 'react';

// A compact table: many rows on one screen, scrolls sideways on a phone.

export function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border bg-card shadow-soft">
      <table className={cn('w-full border-collapse text-left text-sm', className)} {...props} />
    </div>
  );
}

export function TableHead({ className, ...props }: React.ComponentProps<'thead'>) {
  return (
    <thead
      className={cn('bg-muted/40 text-muted-foreground text-xs uppercase', className)}
      {...props}
    />
  );
}

export function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      className={cn('border-b last:border-0 [tbody_&]:hover:bg-muted/30', className)}
      {...props}
    />
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<'th'>) {
  return <th className={cn('px-3 py-2 font-semibold', className)} {...props} />;
}

export function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td className={cn('px-3 py-2 align-middle', className)} {...props} />;
}
