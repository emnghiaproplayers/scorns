'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/toast';

/** Toasts for the customer pages; the close button speaks the visitor's language. */
export function ShopToasts({ children }: { children: ReactNode }) {
  const t = useTranslations('common');
  return <ToastProvider closeLabel={t('close')}>{children}</ToastProvider>;
}
