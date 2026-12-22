'use client';

import { type OrderStatus, STAFF_ORDER_ACTIONS, staffActionAllowed } from '@scorns/domain/order';
import type { StaffOrderAction } from '@scorns/shared/orders';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ApiError } from '@/services/admin-catalog';
import { actOnOrder } from '@/services/admin-orders';

const ACTIONS = Object.keys(STAFF_ORDER_ACTIONS) as StaffOrderAction[];
/** Steps that end an order for good: ask before doing them. */
const CONFIRM: StaffOrderAction[] = ['NO_SHOW', 'CANCEL'];

/** The steps the counter can take from where the order stands now. */
export function OrderActions({
  code,
  status,
  fulfillment,
  size = 'sm',
}: {
  code: string;
  status: string;
  fulfillment: 'PICKUP' | 'DELIVERY';
  size?: 'sm' | 'default';
}) {
  const t = useTranslations('adminOrders');
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState<StaffOrderAction | null>(null);
  const step = useMutation({
    mutationFn: (action: StaffOrderAction) => actOnOrder(code, action),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
    onError: (failure) =>
      setProblem(
        failure instanceof ApiError && failure.status === 409 ? t('stepRefused') : t('stepFailed'),
      ),
  });
  const available = ACTIONS.filter((action) =>
    staffActionAllowed(action, status as OrderStatus, fulfillment),
  );
  const run = (action: StaffOrderAction) => {
    setProblem(null);
    setAsking(null);
    step.mutate(action);
  };
  if (available.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {available.map((action) => (
          <Button
            key={action}
            size={size}
            variant={CONFIRM.includes(action) ? 'outline' : 'default'}
            disabled={step.isPending}
            onClick={() => (CONFIRM.includes(action) ? setAsking(action) : run(action))}
          >
            {t(`action.${action}`)}
          </Button>
        ))}
      </div>
      {asking && (
        <Modal
          title={t(`confirm.${asking}`, { code })}
          closeLabel={t('confirm.close')}
          onClose={() => setAsking(null)}
        >
          <p className="text-muted-foreground">{t('confirm.voucherNote')}</p>
          <Button type="button" variant="destructive" onClick={() => run(asking)}>
            {t(`action.${asking}`)}
          </Button>
        </Modal>
      )}
      {problem && (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
    </div>
  );
}
