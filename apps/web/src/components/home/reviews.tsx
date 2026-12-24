import { Quote, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SectionHeading } from '@/components/home/section-heading';
import { Reveal } from '@/components/motion/reveal';
import { Badge } from '@/components/ui/badge';

// Made-up reviews until real customers can leave one; the badge under the heading says so.
const REVIEWS = [
  ['one', 5],
  ['two', 5],
  ['three', 4],
] as const;

export async function Reviews() {
  const t = await getTranslations('shop.home.reviews');
  return (
    <section aria-labelledby="reviews" className="flex flex-col items-center gap-8">
      <SectionHeading id="reviews" title={t('title')} lead={t('lead')} />
      <Badge variant="outline">{t('sampleNote')}</Badge>
      <ul className="grid w-full gap-6 md:grid-cols-3">
        {REVIEWS.map(([key, stars], index) => (
          <li key={key} className="flex">
            <Reveal delay={index * 0.15} className="flex w-full">
              <figure className="flex w-full flex-col gap-4 rounded-2xl border bg-card p-6 shadow-soft">
                <Quote className="size-8 text-ring" aria-hidden="true" />
                <div role="img" aria-label={t('stars', { count: stars })} className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`size-4 ${star <= stars ? 'fill-mustard text-mustard' : 'text-border'}`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <blockquote className="flex-1 text-lg">{t(`${key}.quote`)}</blockquote>
                <figcaption className="flex items-center gap-3 border-t border-dashed pt-4">
                  <span
                    className="inline-flex size-10 items-center justify-center rounded-full bg-muted font-heading text-lg"
                    aria-hidden="true"
                  >
                    {t(`${key}.name`).charAt(0)}
                  </span>
                  <span className="flex flex-col">
                    <strong>{t(`${key}.name`)}</strong>
                    <span className="text-muted-foreground text-sm">{t(`${key}.order`)}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
