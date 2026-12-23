'use client';

import { hasPlaceholderName } from '@scorns/domain/phone';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PhoneSignIn } from '@/components/auth/phone-sign-in';
import { Modal } from '@/components/ui/modal';
import { authClient } from '@/services/auth-client';
import { fetchMe, rememberWelcomeDone, saveProfile } from '@/services/me';

/**
 * Ordering without signing up first: a name and a phone code, in a dialog over the cart. The phone
 * code creates the account behind the scenes, so nothing else about ordering changes.
 */
export function GuestCheckout({
  initialName = '',
  onClose,
  onSignedIn,
}: {
  /** What the customer already typed as the person to call, so they do not type it twice. */
  initialName?: string;
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const t = useTranslations('guest');
  const [name, setName] = useState(initialName);

  async function finish() {
    try {
      const me = await fetchMe();
      // Someone who already has a name keeps it; a new phone account takes the one just typed.
      if (me && hasPlaceholderName(me.name)) {
        await saveProfile({ name: name.trim() });
        // The header reads the session: ask for it again so it shows the new name at once.
        authClient.$store.notify('$sessionSignal');
      }
      rememberWelcomeDone();
    } catch {
      // The name is a nicety: never lose the order over it.
    }
    onSignedIn();
  }

  return (
    <Modal title={t('title')} closeLabel={t('close')} onClose={onClose}>
      <p className="text-muted-foreground text-sm">{t('intro')}</p>
      <label className="flex flex-col gap-1">
        {t('name')}
        <input
          className="h-11 w-full rounded-md border bg-card px-3"
          name="name"
          autoComplete="name"
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <PhoneSignIn onVerified={finish} canSend={name.trim().length > 0} />
    </Modal>
  );
}
