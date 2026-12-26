'use client';

import { useState } from 'react';

/**
 * One page of a list the browser already holds. A list that shrinks (the lists here update live)
 * never leaves the reader on an empty page.
 */
export function usePaged<T>(items: readonly T[], size: number) {
  const [wanted, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(wanted, pageCount);
  return { shown: items.slice((page - 1) * size, page * size), page, pageCount, setPage };
}
