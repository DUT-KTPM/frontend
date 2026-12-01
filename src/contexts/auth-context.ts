import { createContext } from 'react';
import type { LoginRequestDto, LoginUserDto } from '../features/auth/types';

export interface AuthContextValue {
  user: LoginUserDto | null;
  accessToken: string | null;
  notice: string | null;
  login: (credentials: LoginRequestDto) => Promise<void>;
  logout: () => void;
  endSession: (notice: string) => void;
  updateUser: (user: LoginUserDto) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
