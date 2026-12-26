import {
  type AdminProduct,
  adminProductListSchema,
  adminProductSchema,
  type Category,
  categoryListSchema,
  type ProductInput,
  uploadSignatureSchema,
} from '@scorns/shared/catalog';

/** The API answered with an error; `code` is its machine-readable reason (for example CONFLICT). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
  }
}

async function call<T>(path: string, schema: { parse: (data: unknown) => T }, init?: RequestInit) {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json' },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
    throw new ApiError(response.status, body?.error?.code ?? 'UNKNOWN');
  }
  return schema.parse(await response.json());
}

/** Everything, for pickers. */
export const fetchAdminProducts = async () =>
  (await call('/admin/products', adminProductListSchema)).items;

export const PRODUCTS_PER_PAGE = 10;

/** One page for the product list, with how many there are in all. */
export const fetchAdminProductPage = (page: number) =>
  call(`/admin/products?page=${page}&pageSize=${PRODUCTS_PER_PAGE}`, adminProductListSchema);

export const fetchCategories = async (): Promise<Category[]> =>
  (await call('/categories', categoryListSchema)).items;

export const createProduct = (input: ProductInput): Promise<AdminProduct> =>
  call('/admin/products', adminProductSchema, { method: 'POST', body: JSON.stringify(input) });

export const updateProduct = (id: string, input: ProductInput): Promise<AdminProduct> =>
  call(`/admin/products/${id}`, adminProductSchema, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Sends one photo straight to Cloudinary with parameters the API signed; returns its https address. */
export async function uploadImage(file: File): Promise<string> {
  const signature = await call('/admin/uploads/sign', uploadSignatureSchema, { method: 'POST' });
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signature.apiKey);
  form.append('timestamp', String(signature.timestamp));
  form.append('folder', signature.folder);
  form.append('signature', signature.signature);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
    { method: 'POST', body: form },
  );
  if (!response.ok) throw new ApiError(response.status, 'UPLOAD_FAILED');
  const { secure_url } = (await response.json()) as { secure_url?: string };
  if (!secure_url?.startsWith('https://')) throw new ApiError(502, 'UPLOAD_FAILED');
  return secure_url;
}
