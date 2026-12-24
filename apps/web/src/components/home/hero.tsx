import { formatVnTime } from '@scorns/domain/time';
import type { OvenBatch } from '@scorns/shared/bakes';
import type { Locale } from '@scorns/shared/locales';
import { Flame, HandPlatter, Recycle, Store } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/motion/reveal';
import { SitePhoto } from '@/components/shop/site-photo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { sitePhotos } from '@/utils/site-photos';

const PERKS = [
  ['hold', HandPlatter],
  ['collect', Store],
  ['waste', Recycle],
] as const;

export async function Hero({ coming, locale }: { coming: OvenBatch[]; locale: Locale }) {
  const t = await getTranslations('shop.home');
  const oven = await getTranslations('oven');

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-col items-start gap-5">
        <p className="rounded-full border border-dashed px-4 py-1 text-muted-foreground text-xs uppercase tracking-widest">
          {t('eyebrow')}
        </p>
        <h1 className="text-5xl leading-[1.05] sm:text-6xl">{t('heroTitle')}</h1>
        <p className="max-w-xl text-lg text-muted-foreground">{t('heroLead')}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/oven">
              <Flame aria-hidden="true" />
              {t('seeOven')}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/menu">{t('browse')}</Link>
          </Button>
        </div>
        <p className="text-muted-foreground text-sm">{t('heroNote')}</p>
        <ul className="grid w-full gap-3 sm:grid-cols-3">
          {PERKS.map(([key, Icon], index) => (
            <li key={key} className="flex">
              <Reveal delay={index * 0.1} className="flex w-full">
                <div className="flex w-full flex-col gap-1 rounded-xl border bg-card p-4 shadow-soft">
                  <span className="mb-1 inline-flex size-9 items-center justify-center rounded-full bg-muted text-ring">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <strong className="text-sm">{t(`perks.${key}.title`)}</strong>
                  <span className="text-muted-foreground text-sm">{t(`perks.${key}.text`)}</span>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex flex-col">
        <div className="aspect-4/5 overflow-hidden rounded-3xl border-4 border-card shadow-lift">
          <SitePhoto
            photo={sitePhotos.pastryTable}
            alt={t('heroAlt')}
            sizes="(min-width: 1024px) 520px, 100vw"
            priority
          />
        </div>
        {/* What is really on the board right now, resting on the photo. */}
        <section
          aria-labelledby="coming-out"
          className="relative z-10 -mt-24 mx-4 rounded-2xl border border-dashed bg-card/95 p-4 shadow-lift backdrop-blur sm:mx-8"
        >
          <h2 id="coming-out" className="flex items-center gap-2 text-xl">
            <Flame className="size-5 text-ring" aria-hidden="true" />
            {t('ovenSoon')}
          </h2>
          {coming.length > 0 ? (
            <ul className="mt-2 flex flex-col divide-y divide-dashed">
              {coming.map((batch) => (
                <li key={batch.id} className="flex items-center gap-3 py-2">
                  <span className="rounded-md bg-muted px-2 py-1 font-semibold text-sm tabular-nums">
                    {formatVnTime(new Date(batch.scheduledOutAt))}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {batch.productName[locale]}
                  </span>
                  <Badge variant="soft">{oven('left', { count: batch.available })}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted-foreground text-sm">{t('ovenNone')}</p>
          )}
          <Link
            href="/oven"
            className="mt-2 inline-block font-semibold text-sm underline underline-offset-4"
          >
            {t('ovenOpen')}
          </Link>
        </section>
      </div>
    </section>
  );
}
