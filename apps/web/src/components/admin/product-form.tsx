'use client';

import {
  type AdminProduct,
  ALLERGENS,
  type Allergen,
  type ProductInput,
  productInputSchema,
  REHEAT_DEVICES,
} from '@scorns/shared/catalog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { RichTextField } from '@/components/admin/rich-text-field';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import {
  ApiError,
  createProduct,
  fetchCategories,
  MAX_IMAGE_BYTES,
  updateProduct,
  uploadImage,
} from '@/services/admin-catalog';

const area = 'min-h-20 w-full rounded-md border bg-card px-3 py-2';

type Device = (typeof REHEAT_DEVICES)[number];
type Lang = 'vi' | 'en';
type Reheat = {
  on: boolean;
  temperatureC: string;
  minutes: string;
  stepsVi: string;
  stepsEn: string;
};
type State = {
  slug: string;
  categorySlug: string;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
  storageNotes: Record<Lang, string>;
  price: string;
  allergens: Allergen[];
  imageUrls: string[];
  isActive: boolean;
  reservable: boolean;
  bakeMinutes: string;
  shelfLifeHours: string;
  reheat: Record<Device, Reheat>;
};

const emptyReheat = (): Reheat => ({
  on: false,
  temperatureC: '160',
  minutes: '4',
  stepsVi: '',
  stepsEn: '',
});
const empty = (): State => ({
  slug: '',
  categorySlug: '',
  name: { vi: '', en: '' },
  description: { vi: '', en: '' },
  storageNotes: { vi: '', en: '' },
  price: '',
  allergens: [],
  imageUrls: [],
  isActive: true,
  reservable: false,
  bakeMinutes: '',
  shelfLifeHours: '',
  reheat: { AIR_FRYER: emptyReheat(), OVEN: emptyReheat() },
});

function fromProduct(product: AdminProduct): State {
  const state = empty();
  state.slug = product.slug;
  state.categorySlug = product.categorySlug;
  state.name = product.name;
  state.description = product.description;
  state.storageNotes = product.storageNotes;
  state.price = String(product.priceVnd);
  state.allergens = product.allergens;
  state.imageUrls = product.imageUrls;
  state.isActive = product.isActive;
  state.reservable = product.reservable;
  state.bakeMinutes = product.bakeMinutes ? String(product.bakeMinutes) : '';
  state.shelfLifeHours = product.shelfLifeHours ? String(product.shelfLifeHours) : '';
  for (const guide of product.reheat) {
    state.reheat[guide.device] = {
      on: true,
      temperatureC: String(guide.temperatureC),
      minutes: String(Math.round(guide.durationSec / 60)),
      stepsVi: guide.steps.map((step) => step.vi).join('\n'),
      stepsEn: guide.steps.map((step) => step.en).join('\n'),
    };
  }
  return state;
}

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

/** Turns the form into the API shape, or returns null when the two languages' steps do not pair up. */
function toInput(state: State): ProductInput | null {
  const reheat: ProductInput['reheat'] = [];
  for (const device of REHEAT_DEVICES) {
    const item = state.reheat[device];
    if (!item.on) continue;
    const vi = lines(item.stepsVi);
    const en = lines(item.stepsEn);
    if (vi.length !== en.length) return null;
    reheat.push({
      device,
      temperatureC: Number(item.temperatureC),
      durationSec: Math.round(Number(item.minutes) * 60),
      steps: vi.map((text, index) => ({ vi: text, en: en[index] ?? '' })),
    });
  }
  return {
    slug: state.slug.trim(),
    categorySlug: state.categorySlug,
    name: state.name,
    description: state.description,
    priceVnd: Number(state.price),
    allergens: state.allergens,
    storageNotes: state.storageNotes,
    imageUrls: state.imageUrls,
    isActive: state.isActive,
    reservable: state.reservable,
    bakeMinutes: state.bakeMinutes ? Number(state.bakeMinutes) : null,
    shelfLifeHours: state.shelfLifeHours ? Number(state.shelfLifeHours) : null,
    reheat,
  } as ProductInput;
}

const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);

/** Add or edit one product, in a native dialog so the list underneath stays where it is. */
export function ProductForm({
  product,
  onClose,
}: {
  product: AdminProduct | null;
  onClose: () => void;
}) {
  const t = useTranslations('adminProducts');
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>(() => (product ? fromProduct(product) : empty()));
  const [lang, setLang] = useState<Lang>('vi');
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const categories = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const save = useMutation({
    mutationFn: (input: ProductInput) =>
      product ? updateProduct(product.id, input) : createProduct(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      onClose();
    },
    onError: (failure) => {
      setError(
        failure instanceof ApiError && failure.code === 'CONFLICT'
          ? t('slugTaken')
          : t('saveFailed'),
      );
    },
  });

  const set = <K extends keyof State>(key: K, value: State[K]) =>
    setState((current) => ({ ...current, [key]: value }));
  const setText = (key: 'name' | 'description' | 'storageNotes', value: string) =>
    setState((current) => {
      const next = { ...current, [key]: { ...current[key], [lang]: value } };
      if (key === 'name' && lang === 'en' && !slugTouched) next.slug = slugify(value);
      return next;
    });
  const setReheat = (device: Device, patch: Partial<Reheat>) =>
    setState((current) => ({
      ...current,
      reheat: { ...current.reheat, [device]: { ...current.reheat[device], ...patch } },
    }));

  async function addImage(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/') || file.size > MAX_IMAGE_BYTES) {
      setError(t('imageRejected'));
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setState((current) => ({ ...current, imageUrls: [...current.imageUrls, url] }));
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 503 ? t('uploadOff') : t('uploadFailed'),
      );
    } finally {
      setUploading(false);
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const input = toInput(state);
    if (!input) {
      setError(t('stepsMismatch'));
      return;
    }
    const parsed = productInputSchema.safeParse(input);
    if (!parsed.success) {
      setError(t('checkFields'));
      return;
    }
    save.mutate(parsed.data);
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto max-h-[92vh] w-[min(42rem,94vw)] overflow-y-auto rounded-lg border bg-background p-5 text-foreground backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <h2 className="text-2xl">{product ? t('editTitle') : t('addTitle')}</h2>

        <div className="flex gap-2" role="tablist" aria-label={t('language')}>
          {(['vi', 'en'] as const).map((code) => (
            <Button
              key={code}
              type="button"
              size="sm"
              variant={lang === code ? 'default' : 'outline'}
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
            >
              {code === 'vi' ? 'Tiếng Việt' : 'English'}
            </Button>
          ))}
        </div>

        <label className="flex flex-col gap-1">
          {t('name')} ({lang})
          <input
            className={fieldClass}
            value={state.name[lang]}
            maxLength={120}
            onChange={(e) => setText('name', e.target.value)}
          />
        </label>
        <RichTextField
          label={`${t('description')} (${lang})`}
          value={state.description[lang]}
          maxLength={2000}
          onChange={(value) => setText('description', value)}
        />
        <label className="flex flex-col gap-1">
          {t('storage')} ({lang})
          <textarea
            className={area}
            value={state.storageNotes[lang]}
            maxLength={500}
            onChange={(e) => setText('storageNotes', e.target.value)}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            {t('slug')}
            <input
              className={fieldClass}
              value={state.slug}
              maxLength={64}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', e.target.value);
              }}
            />
          </label>
          <label className="flex flex-col gap-1">
            {t('category')}
            <select
              className={fieldClass}
              value={state.categorySlug}
              onChange={(e) => set('categorySlug', e.target.value)}
            >
              <option value="">{t('chooseCategory')}</option>
              {categories.data?.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name.vi} / {category.name.en}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            {t('price')}
            <input
              className={fieldClass}
              inputMode="numeric"
              value={state.price}
              onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label className="flex items-center gap-2 self-end pb-3">
            <input
              type="checkbox"
              checked={state.isActive}
              onChange={(e) => set('isActive', e.target.checked)}
            />
            {t('onSale')}
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={state.reservable}
              onChange={(e) => set('reservable', e.target.checked)}
            />
            {t('reservable')}
          </label>
          <label className="flex flex-col gap-1">
            {t('bakeMinutes')}
            <input
              className={fieldClass}
              inputMode="numeric"
              value={state.bakeMinutes}
              onChange={(e) => set('bakeMinutes', e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label className="flex flex-col gap-1">
            {t('shelfLifeHours')}
            <input
              className={fieldClass}
              inputMode="numeric"
              value={state.shelfLifeHours}
              onChange={(e) => set('shelfLifeHours', e.target.value.replace(/\D/g, ''))}
            />
          </label>
        </div>

        <fieldset className="flex flex-wrap gap-4">
          <legend className="mb-1">{t('allergens')}</legend>
          {ALLERGENS.map((allergen) => (
            <label key={allergen} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={state.allergens.includes(allergen)}
                onChange={(e) =>
                  set(
                    'allergens',
                    e.target.checked
                      ? [...state.allergens, allergen]
                      : state.allergens.filter((a) => a !== allergen),
                  )
                }
              />
              {t(`allergen.${allergen}`)}
            </label>
          ))}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1">{t('photos')}</legend>
          <div className="flex flex-wrap gap-2">
            {state.imageUrls.map((url) => (
              <div key={url} className="flex flex-col items-center gap-1">
                {/* biome-ignore lint/performance/noImgElement: preview of a Cloudinary upload */}
                <img src={url} alt="" className="size-20 rounded-md object-cover" />
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    set(
                      'imageUrls',
                      state.imageUrls.filter((u) => u !== url),
                    )
                  }
                >
                  {t('removePhoto')}
                </Button>
              </div>
            ))}
          </div>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => addImage(e.target.files?.[0])}
          />
          {uploading && <p className="text-muted-foreground text-sm">{t('uploading')}</p>}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1">{t('reheat')}</legend>
          {REHEAT_DEVICES.map((device) => {
            const item = state.reheat[device];
            return (
              <div key={device} className="flex flex-col gap-2 rounded-md border p-3">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.on}
                    onChange={(e) => setReheat(device, { on: e.target.checked })}
                  />
                  {t(`device.${device}`)}
                </label>
                {item.on && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1">
                        {t('temperature')}
                        <input
                          className={fieldClass}
                          inputMode="numeric"
                          value={item.temperatureC}
                          onChange={(e) =>
                            setReheat(device, { temperatureC: e.target.value.replace(/\D/g, '') })
                          }
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        {t('minutes')}
                        <input
                          className={fieldClass}
                          inputMode="decimal"
                          value={item.minutes}
                          onChange={(e) =>
                            setReheat(device, { minutes: e.target.value.replace(/[^\d.]/g, '') })
                          }
                        />
                      </label>
                    </div>
                    <label className="flex flex-col gap-1">
                      {t('steps')} (Tiếng Việt)
                      <textarea
                        className={area}
                        value={item.stepsVi}
                        onChange={(e) => setReheat(device, { stepsVi: e.target.value })}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      {t('steps')} (English)
                      <textarea
                        className={area}
                        value={item.stepsEn}
                        onChange={(e) => setReheat(device, { stepsEn: e.target.value })}
                      />
                    </label>
                    <p className="text-muted-foreground text-sm">{t('stepsHint')}</p>
                  </>
                )}
              </div>
            );
          })}
        </fieldset>

        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
            {t('cancel')}
          </Button>
          <Button type="submit" disabled={save.isPending || uploading}>
            <Check aria-hidden="true" />
            {t('save')}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
