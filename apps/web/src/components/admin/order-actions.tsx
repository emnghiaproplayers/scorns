'use client';

import { STAFF_ORDER_ACTIONS } from '@scorns/domain/order';
import type { StaffOrderAction } from '@scorns/shared/orders';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/admin-catalog';
import { actOnOrder } from '@/services/admin-orders';

const ACTIONS = Object.keys(STAFF_ORDER_ACTIONS) as StaffOrderAction[];

/** The steps the counter can take from where the order stands now. */
export function OrderActions({
  code,
  status,
  size = 'sm',
}: {
  code: string;
  status: string;
  size?: 'sm' | 'default';
}) {
  const t = useTranslations('adminOrders');
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const step = useMutation({
    mutationFn: (action: StaffOrderAction) => actOnOrder(code, action),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
    onError: (failure) =>
      setProblem(
        failure instanceof ApiError && failure.status === 409 ? t('stepRefused') : t('stepFailed'),
      ),
  });
  const available = ACTIONS.filter((action) => STAFF_ORDER_ACTIONS[action].from === status);
  if (available.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {available.map((action) => (
          <Button
            key={action}
            size={size}
            variant={action === 'NO_SHOW' ? 'outline' : 'default'}
            disabled={step.isPending}
            onClick={() => {
              setProblem(null);
              step.mutate(action);
            }}
          >
            {t(`action.${action}`)}
          </Button>
        ))}
      </div>
      {problem && (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
    </div>
  );
}
