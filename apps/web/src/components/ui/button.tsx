import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';
import type * as React from 'react';

// Letterpress buttons: a solid edge underneath that goes down when pressed, and a light sweeping
// across on hover (after the shimmer button of Joly UI, MIT, see ./joly-ui.LICENSE).
const raised =
  'btn-shine hover:-translate-y-px active:translate-y-[3px] active:shadow-none motion-reduce:hover:translate-y-0';

const buttonVariants = cva(
  "relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-150 ease-out outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-default disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: `${raised} bg-primary text-primary-foreground shadow-[0_3px_0_color-mix(in_srgb,var(--primary)_55%,var(--color-espresso))]`,
        destructive: `${raised} bg-destructive text-destructive-foreground shadow-[0_3px_0_color-mix(in_srgb,var(--destructive)_55%,var(--color-espresso))]`,
        secondary: `${raised} bg-secondary text-secondary-foreground shadow-[0_3px_0_color-mix(in_srgb,var(--secondary)_60%,var(--color-crust))]`,
        outline: `${raised} border-[1.5px] bg-card text-foreground shadow-[0_3px_0_var(--border)] hover:border-ring`,
        ghost: 'hover:bg-accent hover:text-accent-foreground active:scale-95',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-5 py-2 has-[>svg]:px-4',
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-9 gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-12 px-7 text-base has-[>svg]:px-5',
        icon: 'size-11',
        'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-9',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
