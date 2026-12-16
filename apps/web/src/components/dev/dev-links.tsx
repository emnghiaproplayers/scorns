import Link from 'next/link';

// Temporary: lets a reviewer open every screen from the home page until the real storefront has
// its own navigation. Remove this file and its use in the home page then.
const links = [
  ['/menu', 'Menu'],
  ['/about', 'About'],
  ['/policies', 'Policies'],
  ['/contact', 'Contact'],
  ['/does-not-exist', 'Not found page'],
  ['/login', 'Sign in'],
  ['/welcome', 'Welcome (after sign-up)'],
  ['/account', 'Account'],
  ['/admin', 'Back office'],
  ['/dev/otp-inbox', 'Code inbox'],
  ['/dev/catalog', 'Catalog check'],
  ['/dev/styleguide', 'Style guide'],
  ['/dev/realtime', 'Realtime check'],
] as const;

export function DevLinks({ title }: { title: string }) {
  return (
    <nav aria-label={title} className="mt-6 w-full rounded-lg border bg-card p-4 text-left">
      <p className="mb-3 text-muted-foreground text-sm">{title}</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="underline underline-offset-4">
              {label}
            </Link>{' '}
            <code className="text-muted-foreground text-sm">{href}</code>
          </li>
        ))}
      </ul>
    </nav>
  );
}
