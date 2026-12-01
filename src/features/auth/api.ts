import { apiClient, bearerHeaders } from '../../api/client';
import type { ApiResponse } from '../../types/api';
import type { LoginDataDto, LoginRequestDto } from './types';

export async function signIn(credentials: LoginRequestDto) {
  const response = await apiClient.post<ApiResponse<LoginDataDto>>(
    '/auth/login',
    credentials,
  );
  const data = response.data?.data;
  if (
    !data ||
    typeof data.accessToken !== 'string' ||
    !data.accessToken ||
    data.tokenType !== 'Bearer' ||
    data.expiresIn !== 1800 ||
    typeof data.user?.id !== 'string' ||
    typeof data.user.fullName !== 'string' ||
    typeof data.user.username !== 'string' ||
    !['MANAGER', 'STAFF'].includes(data.user.role)
  ) {
    throw new Error('Invalid login response');
  }
  return data;
}

export async function acknowledgeLogout(token: string) {
  await apiClient.post('/auth/logout', undefined, {
    headers: bearerHeaders(token),
  });
}
