import type { PropsWithChildren } from 'react';
import { AuthContext } from './auth-context';
import type { AuthContextValue } from './auth-context';

// Wiring only. No login, token persistence, refresh, role guards or auth API calls yet.
const anonymousSession: AuthContextValue = { user: null, accessToken: null };

export function AuthProvider({ children }: PropsWithChildren) {
  return (
    <AuthContext.Provider value={anonymousSession}>
      {children}
    </AuthContext.Provider>
  );
}
