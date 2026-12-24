import { getTranslations } from 'next-intl/server';
import { SectionHeading } from '@/components/home/section-heading';
import { Reveal } from '@/components/motion/reveal';
import { SitePhoto } from '@/components/shop/site-photo';
import { sitePhotos } from '@/utils/site-photos';

const STEPS = [
  ['fold', sitePhotos.foldedDough],
  ['bake', sitePhotos.cinnamonBuns],
  ['yours', sitePhotos.almondCroissants],
] as const;

/** How a pastry gets from the dough to the customer, in three pictures. */
export async function Story() {
  const t = await getTranslations('shop.home.story');
  return (
    <section aria-labelledby="story" className="flex flex-col gap-8">
      <SectionHeading id="story" title={t('title')} lead={t('lead')} />
      <ol className="grid gap-6 md:grid-cols-3">
        {STEPS.map(([key, photo], index) => (
          <li key={key} className="flex">
            <Reveal delay={index * 0.15} className="flex w-full">
              <article className="flex w-full flex-col overflow-hidden rounded-2xl border bg-card shadow-soft">
                <div className="relative aspect-4/3">
                  <SitePhoto
                    photo={photo}
                    alt={t(`${key}.alt`)}
                    sizes="(min-width: 768px) 360px, 100vw"
                  />
                  <span className="absolute bottom-3 left-3 inline-flex size-10 items-center justify-center rounded-full bg-card font-heading text-xl shadow-lift">
                    {index + 1}
                  </span>
                </div>
                <div className="flex flex-col gap-1 p-4">
                  <h3 className="text-xl">{t(`${key}.title`)}</h3>
                  <p className="text-muted-foreground text-sm">{t(`${key}.text`)}</p>
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
