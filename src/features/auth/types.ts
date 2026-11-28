// Public login request/response only; no internal API DTOs or backend imports.
// Source: user.openapi.yaml, POST /api/auth/login (contract version 1.0.0).
export type UserRole = 'MANAGER' | 'STAFF';

export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface LoginUserDto {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
}

export interface LoginDataDto {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: 1800;
  user: LoginUserDto;
}
