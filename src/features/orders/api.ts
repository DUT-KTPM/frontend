import { apiClient, bearerHeaders } from '../../api/client';
import type { ApiResponse, PaginatedResponse } from '../../types/api';

export const orderStatuses = ['OPEN', 'PAID', 'CANCELLED'] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  tableId: string;
  staffId: string;
  status: OrderStatus;
  version: number;
  isCheckingOut: boolean;
  items: OrderItem[];
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
}

export interface OrderFilters {
  page: number;
  status: OrderStatus | '';
  tableId: string;
}

export interface OrderTable {
  id: string;
  name: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'INACTIVE';
}

export interface MenuChoice {
  id: string;
  name: string;
  sellingPrice: number;
}

export interface CreateOrderInput {
  tableId: string;
  orderId: string;
}

const orderPath = (id: string) => `/orders/${encodeURIComponent(id)}`;
const itemPath = (id: string, itemId: string) =>
  `${orderPath(id)}/items/${encodeURIComponent(itemId)}`;

function requireOrder(order: Order | null | undefined) {
  if (
    typeof order?.id !== 'string' ||
    typeof order.tableId !== 'string' ||
    !orderStatuses.includes(order.status) ||
    !Number.isInteger(order.version) ||
    !Number.isSafeInteger(order.totalAmount) ||
    !Array.isArray(order.items) ||
    !Number.isFinite(Date.parse(order.createdAt))
  ) {
    throw new Error('Invalid order response');
  }
  return order;
}

export async function listOrders(
  token: string,
  filters: OrderFilters,
  signal: AbortSignal,
) {
  const { data } = await apiClient.get<PaginatedResponse<Order>>('/orders', {
    headers: bearerHeaders(token),
    params: {
      page: filters.page,
      limit: 20,
      status: filters.status || undefined,
      tableId: filters.tableId || undefined,
    },
    signal,
  });
  if (
    !Array.isArray(data?.data) ||
    !Number.isSafeInteger(data?.meta?.total) ||
    !(data?.meta?.limit > 0)
  ) {
    throw new Error('Invalid order list response');
  }
  for (const order of data.data) requireOrder(order);
  return data;
}

export async function readOrder(
  token: string,
  id: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<ApiResponse<Order>>(orderPath(id), {
    headers: bearerHeaders(token),
    signal,
  });
  return requireOrder(data?.data);
}

export async function findActiveOrder(
  token: string,
  tableId: string,
  signal: AbortSignal,
) {
  const { data } = await apiClient.get<ApiResponse<Order | null>>(
    '/orders/active',
    {
      headers: bearerHeaders(token),
      params: { tableId },
      signal,
    },
  );
  return data?.data === null ? null : requireOrder(data?.data);
}

export async function listOrderTables(token: string, signal: AbortSignal) {
  const { data } = await apiClient.get<ApiResponse<OrderTable[]>>('/tables', {
    headers: bearerHeaders(token),
    signal,
  });
  if (!Array.isArray(data?.data))
    throw new Error('Invalid table list response');
  return data.data;
}

export async function listSaleProducts(token: string, signal: AbortSignal) {
  const products: MenuChoice[] = [];
  let page = 1;
  while (true) {
    const { data } = await apiClient.get<PaginatedResponse<MenuChoice>>(
      '/products',
      {
        headers: bearerHeaders(token),
        params: { status: 'AVAILABLE', page, limit: 100 },
        signal,
      },
    );
    if (
      !Array.isArray(data?.data) ||
      !Number.isSafeInteger(data?.meta?.total) ||
      !(data?.meta?.limit > 0)
    ) {
      throw new Error('Invalid product list response');
    }
    products.push(...data.data);
    if (!data.data.length || page * data.meta.limit >= data.meta.total)
      return products;
    page += 1;
  }
}

export async function createOrder(token: string, input: CreateOrderInput) {
  const { data } = await apiClient.post<ApiResponse<Order>>('/orders', input, {
    headers: bearerHeaders(token),
  });
  return requireOrder(data?.data);
}

export async function addOrderItem(
  token: string,
  order: Order,
  productId: string,
  quantity: number,
) {
  const { data } = await apiClient.post<ApiResponse<Order>>(
    `${orderPath(order.id)}/items`,
    {
      productId,
      quantity,
      expectedVersion: order.version,
    },
    { headers: bearerHeaders(token) },
  );
  return requireOrder(data?.data);
}

export async function changeOrderItem(
  token: string,
  order: Order,
  itemId: string,
  quantity: number,
) {
  const { data } = await apiClient.patch<ApiResponse<Order>>(
    itemPath(order.id, itemId),
    {
      quantity,
      expectedVersion: order.version,
    },
    { headers: bearerHeaders(token) },
  );
  return requireOrder(data?.data);
}

export async function removeOrderItem(
  token: string,
  order: Order,
  itemId: string,
) {
  const { data } = await apiClient.delete<ApiResponse<Order>>(
    itemPath(order.id, itemId),
    {
      headers: bearerHeaders(token),
      params: { expectedVersion: order.version },
    },
  );
  return requireOrder(data?.data);
}

export async function cancelOrder(token: string, order: Order) {
  const { data } = await apiClient.post<ApiResponse<Order>>(
    `${orderPath(order.id)}/cancel`,
    {
      expectedVersion: order.version,
    },
    { headers: bearerHeaders(token) },
  );
  return requireOrder(data?.data);
}
