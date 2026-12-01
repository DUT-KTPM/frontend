import axios, { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '../types/api';

// Base URL identifies the PUBLIC Gateway. Call relative public paths, e.g. /users.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || '/api',
  timeout: 10_000,
  headers: { Accept: 'application/json' },
});

export function bearerHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export function apiErrorCode(error: unknown) {
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.error?.code;
  }
}

export function describeApiError(error: unknown) {
  switch (apiErrorCode(error)) {
    case 'INVALID_CREDENTIALS':
      return 'Tên đăng nhập hoặc mật khẩu không đúng.';
    case 'ACCOUNT_LOCKED':
      return 'Tài khoản đã bị khóa. Hãy liên hệ quản lý.';
    case 'UNAUTHORIZED':
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    case 'FORBIDDEN':
      return 'Tài khoản của bạn không có quyền quản lý nhân viên.';
    case 'USERNAME_ALREADY_EXISTS':
      return 'Tên đăng nhập đã được sử dụng.';
    case 'USER_NOT_FOUND':
      return 'Không tìm thấy tài khoản nhân viên.';
    case 'VALIDATION_ERROR':
      return 'Thông tin chưa hợp lệ. Hãy kiểm tra các trường đã nhập.';
    default:
      return 'Không thể xử lý yêu cầu. Hãy kiểm tra kết nối với User Service và thử lại.';
  }
}
