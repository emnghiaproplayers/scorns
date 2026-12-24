import { Croissant, Layers, ListChecks, Quote, Wheat } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/motion/reveal';
import { PhotoCredit, SitePhoto } from '@/components/shop/site-photo';
import { Button } from '@/components/ui/button';
import { sitePhotos } from '@/utils/site-photos';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.about');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/about' },
  };
}

const VALUES = [
  ['real', Wheat],
  ['small', Layers],
  ['open', ListChecks],
] as const;

export default async function AboutPage() {
  const t = await getTranslations('shop.about');
  const rows = [
    {
      title: t('handTitle'),
      text: t('handText'),
      alt: t('handsAlt'),
      photo: sitePhotos.kneadingHands,
    },
    { title: t('timeTitle'), text: t('timeText'), alt: t('breadAlt'), photo: sitePhotos.sourdough },
  ];

  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-20 px-4 py-10">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-4">
          <p className="rounded-full border border-dashed px-4 py-1 text-muted-foreground text-xs uppercase tracking-widest">
            {t('eyebrow')}
          </p>
          <h1 className="text-5xl">{t('title')}</h1>
          <p className="text-xl">{t('lead')}</p>
          <p className="text-muted-foreground">{t('p1')}</p>
        </div>
        <div>
          <div className="aspect-4/3 overflow-hidden rounded-3xl border-4 border-card shadow-lift">
            <SitePhoto
              photo={sitePhotos.shopCounter}
              alt={t('counterAlt')}
              sizes="(min-width: 1024px) 560px, 100vw"
              priority
            />
          </div>
          <PhotoCredit photo={sitePhotos.shopCounter} label={t('photo')} />
        </div>
      </section>

      <Reveal>
        <figure className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed bg-card p-10 text-center">
          <Quote className="size-10 text-ring" aria-hidden="true" />
          <blockquote className="max-w-2xl font-heading text-3xl">{t('quote')}</blockquote>
          <figcaption className="text-muted-foreground text-sm uppercase tracking-widest">
            {t('quoteBy')}
          </figcaption>
        </figure>
      </Reveal>

      <div className="flex flex-col gap-12">
        {rows.map((row, index) => (
          <Reveal key={row.title}>
            <section className="grid items-center gap-8 md:grid-cols-2">
              <div
                className={`aspect-3/2 overflow-hidden rounded-3xl shadow-lift ${index % 2 ? 'md:order-last' : ''}`}
              >
                <SitePhoto photo={row.photo} alt={row.alt} sizes="(min-width: 768px) 50vw, 100vw" />
              </div>
              <div className="flex flex-col gap-3">
                <h2 className="text-3xl">{row.title}</h2>
                <span className="h-1 w-16 rounded-full bg-ring" aria-hidden="true" />
                <p className="text-lg text-muted-foreground">{row.text}</p>
              </div>
            </section>
          </Reveal>
        ))}
      </div>

      <ul className="grid gap-5 md:grid-cols-3">
        {VALUES.map(([key, Icon], index) => (
          <li key={key} className="flex">
            <Reveal delay={index * 0.12} className="flex w-full">
              <div className="flex w-full flex-col items-center gap-3 rounded-2xl border bg-card p-6 text-center shadow-soft">
                <span className="inline-flex size-14 items-center justify-center rounded-full bg-muted text-ring">
                  <Icon className="size-7" aria-hidden="true" />
                </span>
                <h3 className="text-xl">{t(`values.${key}.title`)}</h3>
                <p className="text-muted-foreground">{t(`values.${key}.text`)}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>

      <div className="flex flex-col items-center gap-3">
        <Button asChild size="lg">
          <Link href="/menu">
            <Croissant aria-hidden="true" />
            {t('cta')}
          </Link>
        </Button>
        <p className="text-muted-foreground text-sm">{t('p2')}</p>
      </div>
    </main>
  );
}
