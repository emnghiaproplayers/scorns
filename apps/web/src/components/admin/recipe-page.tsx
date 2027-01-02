'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Scale } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { RecipeEditor } from '@/components/admin/recipe-editor';
import { RECIPES_KEY } from '@/components/admin/recipe-list';
import { RecipeView } from '@/components/admin/recipe-view';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { fetchAllIngredients, fetchRecipe } from '@/services/back-office';

/** One product's recipe: a form for the admin, a plain list for bakers. */
export function RecipePage({ productId, canEdit }: { productId: string; canEdit: boolean }) {
  const t = useTranslations('recipes');
  const scaler = useTranslations('scaler');
  const locale = useLocale() as 'vi' | 'en';
  const recipe = useQuery({
    queryKey: [...RECIPES_KEY, 'one', productId],
    queryFn: () => fetchRecipe(productId),
    retry: false,
    // A refetch must not wipe what is being typed.
    refetchOnWindowFocus: false,
  });
  // Unit prices and the list to pick from are the admin's only.
  const ingredients = useQuery({
    queryKey: ['admin', 'ingredients', 'all', locale],
    queryFn: () => fetchAllIngredients(locale),
    enabled: canEdit,
    retry: false,
  });
  const failed = recipe.isError || ingredients.isError;

  return (
    <>
      <div className="flex flex-col gap-2">
        <Link
          href="/admin/recipes"
          className="flex w-fit items-center gap-1 text-muted-foreground text-sm hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t('title')}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl">{recipe.data?.name[locale] ?? t('title')}</h1>
          {recipe.data?.recipe && (
            <Button variant="outline" asChild>
              <Link href={`/admin/recipes/${productId}/scale`}>
                <Scale aria-hidden="true" />
                {scaler('open')}
              </Link>
            </Button>
          )}
        </div>
      </div>
      {failed ? (
        <p className="text-destructive">{t('problem.other')}</p>
      ) : !recipe.data || (canEdit && !ingredients.data) ? (
        <LoadingBlock label={t('loading')} />
      ) : canEdit ? (
        <RecipeEditor recipe={recipe.data} ingredients={ingredients.data?.items ?? []} />
      ) : (
        <RecipeView recipe={recipe.data} />
      )}
    </>
  );
}
