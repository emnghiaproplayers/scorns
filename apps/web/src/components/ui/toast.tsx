'use client';

import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from 'react';

type Tone = 'success' | 'error' | 'info';
type Toast = { id: number; message: ReactNode; tone: Tone };

const ToastContext = createContext<((message: ReactNode, tone?: Tone) => void) | null>(null);

const look = {
  success: { icon: CircleCheck, color: 'text-success' },
  error: { icon: CircleAlert, color: 'text-destructive' },
  info: { icon: Info, color: 'text-info' },
} as const;

/**
 * Short notes that slide in at the bottom and leave by themselves (after "Animated toast" of Joly UI,
 * MIT, see ./joly-ui.LICENSE).
 */
export function ToastProvider({
  children,
  closeLabel,
}: {
  children: ReactNode;
  closeLabel: string;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const remove = useCallback(
    (id: number) => setToasts((all) => all.filter((toast) => toast.id !== id)),
    [],
  );
  const add = useCallback(
    (message: ReactNode, tone: Tone = 'success') => {
      next.current += 1;
      const id = next.current;
      setToasts((all) => [...all.slice(-2), { id, message, tone }]);
      setTimeout(() => remove(id), 4000);
    },
    [remove],
  );

  return (
    <ToastContext.Provider value={add}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-3 bottom-3 z-50 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2 print:hidden"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const { icon: Icon, color } = look[toast.tone];
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 80, transition: { duration: 0.2 } }}
                className="pointer-events-auto flex items-center gap-3 rounded-xl border bg-card p-3 text-sm shadow-lift"
              >
                <Icon className={`size-5 shrink-0 ${color}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">{toast.message}</div>
                <button
                  type="button"
                  aria-label={closeLabel}
                  onClick={() => remove(toast.id)}
                  className="grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const add = useContext(ToastContext);
  if (!add) throw new Error('useToast needs a ToastProvider above it');
  return add;
}
