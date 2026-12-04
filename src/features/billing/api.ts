import { apiClient, bearerHeaders } from '../../api/client';
import type { ApiResponse, PaginatedResponse } from '../../types/api';

export type PaymentMethod = 'CASH' | 'BANK_TRANSFER';
export interface InvoiceItem {
  productName: string;
  unitPrice: number;
  quantity: number;
}
export interface Invoice {
  id: string;
  orderId: string;
  tableId: string;
  staffId: string;
  items: InvoiceItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paidAt: string;
  checkoutId: string;
}
export interface Preview {
  orderId: string;
  orderVersion: number;
  items: (InvoiceItem & { subtotal: number })[];
  totalAmount: number;
}
export interface CheckoutRequest {
  paymentMethod: PaymentMethod;
  expectedOrderVersion: number;
  expectedTotal: number;
}
export interface DailyRevenue {
  date: string;
  timezone: 'Asia/Ho_Chi_Minh';
  totalRevenue: number;
  invoiceCount: number;
  cashRevenue: number;
  bankTransferRevenue: number;
}

export async function previewOrder(
  token: string,
  id: string,
  signal: AbortSignal,
) {
  return (
    await apiClient.get<ApiResponse<Preview>>(
      `/billing/orders/${encodeURIComponent(id)}/preview`,
      {
        headers: bearerHeaders(token),
        signal,
      },
    )
  ).data.data;
}

export async function checkoutOrder(
  token: string,
  id: string,
  checkoutId: string,
  body: CheckoutRequest,
) {
  const response = await apiClient.post<ApiResponse<Invoice>>(
    `/billing/orders/${encodeURIComponent(id)}/checkout`,
    body,
    {
      headers: { ...bearerHeaders(token), 'Idempotency-Key': checkoutId },
    },
  );
  return { invoice: response.data.data, replayed: response.status === 200 };
}

export async function listInvoices(
  token: string,
  page: number,
  date: string,
  signal: AbortSignal,
) {
  return (
    await apiClient.get<PaginatedResponse<Invoice>>('/billing/invoices', {
      headers: bearerHeaders(token),
      params: { page, date: date || undefined },
      signal,
    })
  ).data;
}

export async function readInvoice(
  token: string,
  id: string,
  signal: AbortSignal,
) {
  return (
    await apiClient.get<ApiResponse<Invoice>>(
      `/billing/invoices/${encodeURIComponent(id)}`,
      {
        headers: bearerHeaders(token),
        signal,
      },
    )
  ).data.data;
}

export async function readDailyRevenue(
  token: string,
  date: string,
  signal: AbortSignal,
) {
  return (
    await apiClient.get<ApiResponse<DailyRevenue>>('/billing/revenue/daily', {
      headers: bearerHeaders(token),
      params: { date },
      signal,
    })
  ).data.data;
}
