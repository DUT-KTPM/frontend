import { apiClient, bearerHeaders } from '../../api/client';
import type { ApiResponse, PaginatedResponse } from '../../types/api';
import type { LoginUserDto, UserRole } from '../auth/types';

export type AccountStatus = 'ACTIVE' | 'LOCKED';

export interface Employee extends LoginUserDto {
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeFilters {
  q: string;
  role: UserRole | '';
  status: AccountStatus | '';
}

export type EmployeeProfile = Pick<Employee, 'username' | 'fullName' | 'role'>;
export type NewEmployee = EmployeeProfile & { password: string };

export const roleLabels = { MANAGER: 'Quản lý', STAFF: 'Nhân viên' } as const;
export const statusLabels = {
  ACTIVE: 'Đang hoạt động',
  LOCKED: 'Đã khóa',
} as const;

export async function readOwnProfile(token: string, signal: AbortSignal) {
  const response = await apiClient.get<ApiResponse<Employee>>('/users/me', {
    headers: bearerHeaders(token),
    signal,
  });
  const profile = response.data?.data;
  if (
    !profile ||
    typeof profile.id !== 'string' ||
    typeof profile.username !== 'string' ||
    typeof profile.fullName !== 'string' ||
    (profile.role !== 'MANAGER' && profile.role !== 'STAFF') ||
    (profile.status !== 'ACTIVE' && profile.status !== 'LOCKED') ||
    !Number.isFinite(Date.parse(profile.createdAt)) ||
    !Number.isFinite(Date.parse(profile.updatedAt))
  ) {
    throw new Error('Invalid account profile response');
  }
  return profile;
}

export async function listEmployees(
  token: string,
  filters: EmployeeFilters,
  page: number,
  signal: AbortSignal,
) {
  const response = await apiClient.get<PaginatedResponse<Employee>>('/users', {
    headers: bearerHeaders(token),
    params: {
      page,
      limit: 20,
      q: filters.q || undefined,
      role: filters.role || undefined,
      status: filters.status || undefined,
    },
    signal,
  });
  if (
    !Array.isArray(response.data?.data) ||
    !Number.isSafeInteger(response.data?.meta?.total)
  ) {
    throw new Error('Invalid employee list response');
  }
  return response.data;
}

export async function createEmployee(token: string, fields: NewEmployee) {
  const response = await apiClient.post<ApiResponse<Employee>>(
    '/users',
    fields,
    { headers: bearerHeaders(token) },
  );
  return response.data.data;
}

export async function updateEmployee(
  token: string,
  id: string,
  fields: Partial<NewEmployee>,
) {
  const response = await apiClient.patch<ApiResponse<Employee>>(
    `/users/${encodeURIComponent(id)}`,
    fields,
    { headers: bearerHeaders(token) },
  );
  return response.data.data;
}

export async function setEmployeeStatus(
  token: string,
  id: string,
  status: AccountStatus,
) {
  const response = await apiClient.patch<ApiResponse<Employee>>(
    `/users/${encodeURIComponent(id)}/status`,
    { status },
    { headers: bearerHeaders(token) },
  );
  return response.data.data;
}
