import { apiClient, bearerHeaders } from '../../api/client';
import type { ApiResponse, PaginatedResponse } from '../../types/api';
import { isProductCategory, isProductStatus } from './product-form';
import type {
  ChangeProductStatusRequest,
  CreateProductRequest,
  Product,
  ProductFilters,
  UpdateProductRequest,
} from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireProduct(value: unknown): Product {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    [...value.name].length > 150 ||
    (value.description !== null && typeof value.description !== 'string') ||
    typeof value.sellingPrice !== 'number' ||
    !Number.isSafeInteger(value.sellingPrice) ||
    value.sellingPrice < 1 ||
    !isProductCategory(value.category) ||
    !isProductStatus(value.status) ||
    (value.imageUrl !== null && typeof value.imageUrl !== 'string') ||
    typeof value.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    typeof value.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(value.updatedAt))
  )
    throw new Error('Invalid product response');
  return {
    id: value.id,
    name: value.name,
    description: value.description,
    sellingPrice: value.sellingPrice,
    category: value.category,
    imageUrl: value.imageUrl,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function productResponse(value: unknown): ApiResponse<Product> {
  if (!isRecord(value)) throw new Error('Invalid product envelope');
  return { data: requireProduct(value.data) };
}

const productPath = (id: string) => `/products/${encodeURIComponent(id)}`;

export async function listProducts(
  token: string,
  filters: ProductFilters,
  page: number,
  signal: AbortSignal,
): Promise<PaginatedResponse<Product>> {
  const { data } = await apiClient.get<unknown>('/products', {
    headers: bearerHeaders(token),
    signal,
    params: {
      search: filters.search || undefined,
      category: filters.category || undefined,
      status: filters.status || undefined,
      page,
      limit: 20,
    },
  });
  if (!isRecord(data) || !Array.isArray(data.data) || !isRecord(data.meta))
    throw new Error('Invalid product list envelope');
  const { page: currentPage, limit, total } = data.meta;
  if (
    typeof currentPage !== 'number' ||
    !Number.isInteger(currentPage) ||
    currentPage < 1 ||
    currentPage > 2147483647 ||
    typeof limit !== 'number' ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    typeof total !== 'number' ||
    !Number.isSafeInteger(total) ||
    total < 0
  )
    throw new Error('Invalid product pagination');
  return {
    data: data.data.map(requireProduct),
    meta: { page: currentPage, limit, total },
  };
}

export async function readProduct(
  token: string,
  id: string,
  signal: AbortSignal,
) {
  const { data } = await apiClient.get<unknown>(productPath(id), {
    headers: bearerHeaders(token),
    signal,
  });
  return productResponse(data).data;
}

export async function createProduct(token: string, body: CreateProductRequest) {
  const { data } = await apiClient.post<unknown>('/products', body, {
    headers: bearerHeaders(token),
  });
  return productResponse(data).data;
}

export async function updateProduct(
  token: string,
  id: string,
  body: UpdateProductRequest,
) {
  if (!Object.values(body).some((value) => value !== undefined))
    throw new Error('Product patch must not be empty');
  const { data } = await apiClient.patch<unknown>(productPath(id), body, {
    headers: bearerHeaders(token),
  });
  return productResponse(data).data;
}

export async function changeProductStatus(
  token: string,
  id: string,
  body: ChangeProductStatusRequest,
) {
  const { data } = await apiClient.patch<unknown>(
    `${productPath(id)}/status`,
    body,
    { headers: bearerHeaders(token) },
  );
  return productResponse(data).data;
}
