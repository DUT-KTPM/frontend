import { useCallback, useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AuthContext } from './auth-context';
import { acknowledgeLogout, signIn } from '../features/auth/api';
import type {
  LoginDataDto,
  LoginRequestDto,
  LoginUserDto,
} from '../features/auth/types';

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<
    (LoginDataDto & { expiresAt: number }) | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);

  const endSession = useCallback((message: string) => {
    setSession(null);
    setNotice(message);
  }, []);

  const expiresAt = session?.expiresAt;
  useEffect(() => {
    if (expiresAt === undefined) return;
    const timer = window.setTimeout(
      () => endSession('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'),
      Math.max(0, expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [expiresAt, endSession]);

  async function login(credentials: LoginRequestDto) {
    const data = await signIn(credentials);
    setNotice(null);
    setSession({ ...data, expiresAt: Date.now() + data.expiresIn * 1000 });
  }

  function logout() {
    const token = session?.accessToken;
    endSession('Bạn đã đăng xuất.');
    if (token) {
      void acknowledgeLogout(token).catch(() => {
        // Logout is local even if the server cannot acknowledge it.
      });
    }
  }

  const updateUser = useCallback((user: LoginUserDto) => {
    setSession((current) =>
      current && current.user.id === user.id ? { ...current, user } : current,
    );
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        accessToken: session?.accessToken ?? null,
        notice,
        login,
        logout,
        endSession,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
