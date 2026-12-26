import { PUBLIC_RESERVE_LEAD_MINUTES } from '@scorns/domain/bake-batch';
import { REFUND_VOUCHER_DAYS } from '@scorns/domain/voucher';
import { ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SectionHeading } from '@/components/home/section-heading';
import { Reveal } from '@/components/motion/reveal';
import { fetchStore } from '@/services/store';

export async function Faq() {
  const t = await getTranslations('shop.home.faq');
  const { holdMinutes } = await fetchStore();
  // The numbers come from the shop's settings and business rules, so the page cannot drift from what the shop does.
  const items = [
    ['hold', t('hold.a', { minutes: holdMinutes })],
    ['early', t('early.a', { minutes: PUBLIC_RESERVE_LEAD_MINUTES })],
    ['miss', t('miss.a', { days: REFUND_VOUCHER_DAYS })],
    ['deliver', t('deliver.a')],
  ] as const;

  return (
    <section aria-labelledby="faq" className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <SectionHeading id="faq" title={t('title')} lead={t('lead')} />
      <Reveal className="flex flex-col gap-3">
        {items.map(([key, answer]) => (
          <details key={key} className="group rounded-xl border bg-card px-5 py-4 shadow-soft">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
              {t(`${key}.q`)}
              <ChevronDown
                className="size-5 shrink-0 text-ring transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="pt-3 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </Reveal>
    </section>
  );
}
