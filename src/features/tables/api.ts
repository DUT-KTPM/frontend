import { apiClient, bearerHeaders } from '../../api/client';
import type { ApiResponse } from '../../types/api';

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'INACTIVE';
export interface Table {
  id: string;
  name: string;
  capacity: number;
  status: TableStatus;
  currentOrderId: string | null;
  createdAt: string;
  updatedAt: string;
}
export type TableFields = Pick<Table, 'name' | 'capacity'>;

export async function listTables(token: string, signal: AbortSignal) {
  return (
    await apiClient.get<ApiResponse<Table[]>>('/tables', {
      headers: bearerHeaders(token),
      signal,
    })
  ).data.data;
}

export async function saveTable(
  token: string,
  fields: Partial<TableFields>,
  id?: string,
) {
  const options = { headers: bearerHeaders(token) };
  const response = id
    ? await apiClient.patch<ApiResponse<Table>>(
        `/tables/${id}`,
        fields,
        options,
      )
    : await apiClient.post<ApiResponse<Table>>('/tables', fields, options);
  return response.data.data;
}

export async function changeTableStatus(
  token: string,
  id: string,
  action: 'activate' | 'deactivate',
) {
  return (
    await apiClient.post<ApiResponse<Table>>(
      `/tables/${id}/${action}`,
      undefined,
      { headers: bearerHeaders(token) },
    )
  ).data.data;
}
