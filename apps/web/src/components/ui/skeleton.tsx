import { cn } from 'cn';

/** A placeholder with light running across it. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-shimmer rounded-lg bg-[length:200%_100%] bg-[linear-gradient(100deg,var(--muted)_40%,var(--card)_50%,var(--muted)_60%)] opacity-70',
        className,
      )}
    />
  );
}

/** What a list or page shows while it loads; `label` is read out to screen readers. */
export function LoadingBlock({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="flex w-full flex-col gap-3">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-8 w-1/3" />
      {Array.from({ length: rows }, (_, row) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders that never move.
        <Skeleton key={row} className="h-20 w-full" />
      ))}
    </div>
  );
}
