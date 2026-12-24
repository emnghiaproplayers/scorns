import { Croissant, Quote } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { CustomerSignIn } from '@/components/auth/customer-sign-in';
import { Reveal } from '@/components/motion/reveal';
import { SitePhoto } from '@/components/shop/site-photo';
import { isDemoMode } from '@/utils/demo-mode';
import { sitePhotos } from '@/utils/site-photos';

// DEMO_MODE decides whether phone sign-in is offered, so it is read per request.
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const t = await getTranslations('auth');

  return (
    <main
      id="content"
      className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-stretch gap-6 px-4 py-6 lg:min-h-[44rem] lg:grid-cols-[minmax(0,7fr)_minmax(22rem,3fr)]"
    >
      {/* The shop's side: its mark and a line from the kitchen, over a photo. */}
      <div className="relative flex min-h-56 items-center justify-center overflow-hidden rounded-3xl shadow-lift">
        <SitePhoto
          photo={sitePhotos.kneadingHands}
          alt={t('photoAlt')}
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="absolute inset-0"
          priority
        />
        <div className="absolute inset-0 bg-espresso/60" aria-hidden="true" />
        <Reveal className="relative flex flex-col items-center gap-5 p-8 text-center text-cream">
          <span className="inline-flex size-20 items-center justify-center rounded-full border-2 border-mustard bg-espresso shadow-lift">
            <Croissant className="size-10 text-mustard" aria-hidden="true" />
          </span>
          <p className="font-heading text-5xl drop-shadow-lg lg:text-7xl">Scorns</p>
          <figure className="flex max-w-lg flex-col items-center gap-3">
            <Quote className="size-7 text-mustard" aria-hidden="true" />
            <blockquote className="font-heading text-xl drop-shadow lg:text-2xl">
              {t('quote')}
            </blockquote>
            <figcaption className="text-sm uppercase tracking-widest">{t('quoteBy')}</figcaption>
          </figure>
        </Reveal>
      </div>

      <div className="flex flex-col justify-center gap-5 rounded-3xl border bg-card p-6 text-center shadow-soft">
        <div>
          <h1 className="text-3xl">{t('welcome')}</h1>
          <p className="text-muted-foreground">{t('welcomeLead')}</p>
        </div>
        <CustomerSignIn phoneEnabled={isDemoMode()} />
      </div>
    </main>
  );
}
