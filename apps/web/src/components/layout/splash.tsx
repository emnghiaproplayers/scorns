'use client';

import { Croissant } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

// Forgetting the flag keeps the opening from replaying when a language change rebuilds the page.
const dismiss = () => {
  delete document.documentElement.dataset.splash;
};

/**
 * The opening of a first visit: the croissant draws itself, the name rises, the curtain lifts. CSS
 * alone runs it, so it also ends when scripts are slow; a click or Escape skips it.
 */
export function Splash() {
  const t = useTranslations();

  useEffect(() => {
    const skip = (event: KeyboardEvent) => event.key === 'Escape' && dismiss();
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="splash"
      data-testid="splash"
      onClick={dismiss}
      onAnimationEnd={(event) => event.animationName === 'splash-leave' && dismiss()}
    >
      <Croissant className="splash-mark size-24 text-ring" strokeWidth={1.2} />
      <p className="flex font-heading text-6xl">
        {[...'Scorns'].map((letter, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the letters of a fixed word.
            key={index}
            className="splash-letter"
            style={{ animationDelay: `${0.35 + index * 0.07}s` }}
          >
            {letter}
          </span>
        ))}
      </p>
      <p className="splash-tagline text-muted-foreground">{t('home.tagline')}</p>
      <p className="absolute bottom-8 text-muted-foreground text-sm">{t('common.skipIntro')}</p>
    </div>
  );
}
