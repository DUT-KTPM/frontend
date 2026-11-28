import { createContext } from 'react';
import type { LoginUserDto } from '../features/auth/types';

export interface AuthContextValue {
  user: LoginUserDto | null;
  accessToken: string | null;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
