'use client';

import type { LocalizedText } from '@scorns/shared/catalog';
import { useSyncExternalStore } from 'react';

/** One batch in the cart. The price is only for showing: the server prices the order itself. */
export type CartLine = {
  bakeBatchId: string;
  productSlug: string;
  productName: LocalizedText;
  unitPriceVnd: number;
  scheduledOutAt: string;
  /** Missing on carts saved before photos were shown. */
  imageUrl?: string | null;
  quantity: number;
};

const KEY = 'scorns-cart';
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null;
let lines: CartLine[] = EMPTY;

const isLine = (value: unknown): value is CartLine => {
  const line = value as Partial<CartLine> | null;
  return (
    typeof line?.bakeBatchId === 'string' &&
    typeof line.productSlug === 'string' &&
    typeof line.unitPriceVnd === 'number' &&
    typeof line.scheduledOutAt === 'string' &&
    typeof line.quantity === 'number' &&
    typeof line.productName?.vi === 'string' &&
    typeof line.productName?.en === 'string'
  );
};

// The snapshot must keep its identity until the stored text changes, or React re-renders forever.
function read(): CartLine[] {
  const next = localStorage.getItem(KEY);
  if (next !== raw) {
    raw = next;
    try {
      const parsed: unknown = next ? JSON.parse(next) : [];
      lines = Array.isArray(parsed) ? parsed.filter(isLine) : EMPTY;
    } catch {
      lines = EMPTY;
    }
  }
  return lines;
}

function write(next: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(next));
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  // Another tab changed the cart.
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** The cart, kept in this browser. Nothing reloads when it changes. */
export const useCart = (): CartLine[] => useSyncExternalStore(subscribe, read, () => EMPTY);

/** Adds one portion, never going over `max` for the batch. Returns false when it is already at max. */
export function addToCart(line: Omit<CartLine, 'quantity'>, max: number): boolean {
  const current = read();
  const existing = current.find((item) => item.bakeBatchId === line.bakeBatchId);
  if (existing && existing.quantity >= max) return false;
  write(
    existing
      ? current.map((item) =>
          item.bakeBatchId === line.bakeBatchId ? { ...item, quantity: item.quantity + 1 } : item,
        )
      : [...current, { ...line, quantity: 1 }],
  );
  return true;
}

export function setCartQuantity(bakeBatchId: string, quantity: number) {
  write(
    quantity < 1
      ? read().filter((item) => item.bakeBatchId !== bakeBatchId)
      : read().map((item) => (item.bakeBatchId === bakeBatchId ? { ...item, quantity } : item)),
  );
}

export const clearCart = () => write([]);
