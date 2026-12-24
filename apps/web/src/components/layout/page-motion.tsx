'use client';

import { MotionConfig } from 'motion/react';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Fades each new page in. Motion's animations follow the device's "reduce motion" setting. */
export function PageMotion({ children }: { children: ReactNode }) {
  // A new key restarts the animation on every move to another page.
  const path = usePathname();
  return (
    <MotionConfig reducedMotion="user">
      <div key={path} className="animate-rise">
        {children}
      </div>
    </MotionConfig>
  );
}
