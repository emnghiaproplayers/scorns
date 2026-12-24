// No 'use client': server pages pass `hrefFor`, a function that could not cross to the browser.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from './button';

type Labels = { nav: string; previous: string; next: string };

/** How a page is chosen: a button that calls back, or a link with its own address. */
type Target = { onChange: (page: number) => void } | { hrefFor: (page: number) => string };

/** Page numbers with arrows; draws nothing when there is only one page. */
export function Pagination({
  page,
  pageCount,
  labels,
  ...target
}: { page: number; pageCount: number; labels: Labels } & Target) {
  if (pageCount < 2) return null;
  // The first, the last and the neighbours of the current page; gaps in between.
  const shown = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1,
  );

  const item = (n: number, content: ReactNode, label?: string) => {
    const disabled = n < 1 || n > pageCount;
    const variant = n === page ? 'default' : 'outline';
    const current = n === page ? 'page' : undefined;
    if ('hrefFor' in target && !disabled) {
      return (
        <Button asChild size="icon-sm" variant={variant}>
          <Link href={target.hrefFor(n)} aria-label={label} aria-current={current}>
            {content}
          </Link>
        </Button>
      );
    }
    return (
      <Button
        type="button"
        size="icon-sm"
        variant={variant}
        aria-label={label}
        aria-current={current}
        disabled={disabled}
        onClick={'onChange' in target ? () => target.onChange(n) : undefined}
      >
        {content}
      </Button>
    );
  };

  return (
    <nav aria-label={labels.nav} className="flex flex-wrap items-center justify-center gap-2">
      {item(page - 1, <ChevronLeft aria-hidden="true" />, labels.previous)}
      {shown.map((n, index) => (
        <span key={n} className="flex items-center gap-2">
          {index > 0 && n - (shown[index - 1] ?? n) > 1 && <span aria-hidden="true">…</span>}
          {item(n, n)}
        </span>
      ))}
      {item(page + 1, <ChevronRight aria-hidden="true" />, labels.next)}
    </nav>
  );
}
