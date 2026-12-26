import { z } from 'zod';

export const MAX_PAGE_SIZE = 50;

/** Numbered pages, for lists that keep growing. */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

/** Where a page starts; nothing when no page size was asked for. */
export const pageWindow = ({ page, pageSize }: PageQuery) =>
  pageSize ? { skip: (page - 1) * pageSize, take: pageSize } : undefined;
