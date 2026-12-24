'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';

type Labels = { nav: string; previous: string; next: string };

/** Page numbers with arrows; draws nothing when there is only one page. */
export function Pagination({
  page,
  pageCount,
  onChange,
  labels,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  labels: Labels;
}) {
  if (pageCount < 2) return null;
  // The first, the last and the neighbours of the current page; gaps in between.
  const shown = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1,
  );

  return (
    <nav aria-label={labels.nav} className="flex flex-wrap items-center justify-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={labels.previous}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      {shown.map((n, index) => (
        <span key={n} className="flex items-center gap-2">
          {index > 0 && n - (shown[index - 1] ?? n) > 1 && <span aria-hidden="true">…</span>}
          <Button
            type="button"
            size="icon-sm"
            variant={n === page ? 'default' : 'outline'}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onChange(n)}
          >
            {n}
          </Button>
        </span>
      ))}
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={labels.next}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}
