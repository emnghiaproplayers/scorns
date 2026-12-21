'use client';

import { type Edit, toggleBullets, upperSelection, wrapSelection } from '@scorns/domain/markdown';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { RichText } from '@/components/shop/rich-text';
import { Button } from '@/components/ui/button';

/** A text box with buttons for bold, italics, bullets and capitals, and a preview of the result. */
export function RichTextField({
  label,
  value,
  onChange,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
}) {
  const t = useTranslations('adminProducts.rich');
  const box = useRef<HTMLTextAreaElement>(null);

  function apply(edit: (text: string, start: number, end: number) => Edit) {
    const element = box.current;
    if (!element) return;
    const result = edit(value, element.selectionStart, element.selectionEnd);
    onChange(result.text.slice(0, maxLength));
    // Put the selection back once React has drawn the new text.
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(result.start, result.end);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        {label}
        <div className="flex flex-wrap gap-1" role="toolbar" aria-label={t('toolbar')}>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={t('bold')}
            onClick={() => apply((x, s, e) => wrapSelection(x, s, e, '**'))}
          >
            <strong>B</strong>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={t('italic')}
            onClick={() => apply((x, s, e) => wrapSelection(x, s, e, '*'))}
          >
            <em>I</em>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={t('bullets')}
            onClick={() => apply(toggleBullets)}
          >
            • {t('bulletsShort')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={t('upper')}
            onClick={() => apply(upperSelection)}
          >
            AA
          </Button>
        </div>
        <textarea
          ref={box}
          className="min-h-32 w-full rounded-md border bg-card p-3"
          value={value}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="rounded-md border border-dashed p-3">
        <p className="mb-1 text-muted-foreground text-sm">{t('preview')}</p>
        {value.trim() ? (
          <RichText>{value}</RichText>
        ) : (
          <p className="text-muted-foreground text-sm">{t('previewEmpty')}</p>
        )}
      </div>
    </div>
  );
}
