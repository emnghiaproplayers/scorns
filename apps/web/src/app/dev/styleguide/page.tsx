import { formatVnd } from '@scorns/domain/money';
import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { colors } from '@scorns/ui-tokens';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { KitDemo } from './kit-demo';

const t = messages[DEFAULT_LOCALE].styleguide;
const common = messages[DEFAULT_LOCALE].common;

export default function StyleguidePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
      <h1 className="text-4xl">{t.title}</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">{t.colors}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(colors).map(([name, hex]) => (
            <li key={name} className="overflow-hidden rounded-md border bg-card">
              <div className="h-16 border-b" style={{ backgroundColor: hex }} />
              <p className="px-3 py-2 text-sm">
                <span className="block font-semibold">{name}</span>
                <span className="text-muted-foreground tabular-nums">{hex}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">{t.typography}</h2>
        <p className="font-heading text-[2.75rem] leading-tight">{t.sample}</p>
        <p className="text-base">{t.sample}</p>
        <p className="text-muted-foreground text-sm">{t.sample}</p>
        <a className="text-crust underline underline-offset-4" href="/dev/styleguide">
          {t.link}
        </a>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">{t.components}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{t.primary}</Button>
          <Button variant="secondary">{t.secondary}</Button>
          <Button variant="outline">{t.outline}</Button>
          <Button variant="destructive">{t.destructive}</Button>
          <Button variant="ghost">{t.outline}</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="fresh">{t.fresh}</Badge>
          <Badge variant="success">{t.inStock}</Badge>
          <Badge variant="destructive">{t.soldOut}</Badge>
          <Badge variant="info">{t.preparing}</Badge>
          <Badge variant="soft">{t.preparing}</Badge>
        </div>
        <Card className="max-w-xs">
          <CardHeader>
            <CardTitle className="font-heading text-xl">{t.productName}</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-lg tabular-nums">{formatVnd(45000)}</span>
            <Badge variant="fresh">{t.fresh}</Badge>
          </CardContent>
        </Card>
        <KitDemo t={t} common={common} />
      </section>
    </main>
  );
}
