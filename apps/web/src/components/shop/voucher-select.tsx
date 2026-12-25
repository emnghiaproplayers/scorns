'use client';

import { formatVnd } from '@scorns/domain/money';
import type { OrderVoucher } from '@scorns/shared/orders';
import { TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useId } from 'react';
import { Select } from '@/components/ui/field';
import { formatDay } from '@/utils/format-date';

/** The customer's usable vouchers. `vouchers` is null when nobody is signed in. */
export function VoucherSelect({
  vouchers,
  value,
  onChange,
}: {
  vouchers: OrderVoucher[] | null;
  value: string;
  onChange: (code: string) => void;
}) {
  const t = useTranslations('cart.voucher');
  const locale = useLocale();
  const id = useId();
  const label = (
    <span className="flex items-center gap-2 font-medium">
      <TicketPercent className="size-4" aria-hidden="true" />
      {t('label')}
    </span>
  );

  if (!vouchers || vouchers.length === 0) {
    return (
      <div className="flex flex-col gap-1">
        {label}
        <p className="text-muted-foreground text-sm">
          {vouchers ? (
            t('none')
          ) : (
            <Link href="/login" className="underline underline-offset-4">
              {t('signIn')}
            </Link>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id}>{label}</label>
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('choose')}</option>
        {vouchers.map((voucher) => (
          <option key={voucher.code} value={voucher.code}>
            {t('option', {
              value: formatVnd(voucher.valueVnd),
              date: formatDay(voucher.expiresAt, locale),
            })}
          </option>
        ))}
      </Select>
    </div>
  );
}
