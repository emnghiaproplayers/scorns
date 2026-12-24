'use client';

import { motion } from 'motion/react';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { type ReactNode, useId, useState } from 'react';

export type TabItem = { value: string; label: ReactNode; content: ReactNode };

/**
 * Tabs with a pill that slides to the chosen one (after "Vercel tabs" of Joly UI, MIT, see
 * ./joly-ui.LICENSE). Arrow keys and screen reader support come from Radix.
 */
export function Tabs({
  items,
  label,
  fill = false,
}: {
  items: TabItem[];
  label: string;
  /** Stretches the choices over the whole width. */
  fill?: boolean;
}) {
  const [value, setValue] = useState(items[0]?.value ?? '');
  const pill = useId();

  return (
    <TabsPrimitive.Root value={value} onValueChange={setValue} className="flex flex-col gap-4">
      <TabsPrimitive.List
        aria-label={label}
        className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border bg-muted/40 p-1 ${
          fill ? 'w-full' : 'w-fit'
        }`}
      >
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            className={`relative min-h-11 cursor-pointer whitespace-nowrap rounded-lg px-4 font-semibold text-muted-foreground text-sm data-[state=active]:text-primary-foreground ${
              fill ? 'flex-1' : ''
            }`}
          >
            {value === item.value && (
              <motion.span
                layoutId={pill}
                className="absolute inset-0 rounded-lg bg-primary shadow-soft"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              />
            )}
            <span className="relative inline-flex items-center justify-center gap-2">
              {item.label}
            </span>
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {items.map((item) => (
        <TabsPrimitive.Content key={item.value} value={item.value} className="animate-rise">
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
